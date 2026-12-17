import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { TIME_OF_DAY_PRESETS } from '../data/timeOfDay';
import { getPixelTexture } from '../render/pixel/loadPixelTexture';
import { PixelRenderer } from '../render/pixel/PixelRenderer';
import { usePixelSettings } from '../render/pixel/usePixelSettings';
import { Snowfall } from './effects/Snowfall';
import { isTouchDevice } from '../utils/responsive';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../utils/audio';
import {
  computeSurfaceAlignmentRotation,
  evaluateDecorationPlacement,
  evaluateSnowballPlacement,
  getRemovalSet,
  getSnowballRadius,
} from './rules';
import { DecorationMesh } from './DecorationMesh';
import type { Decoration, Snowball, Vector3Tuple } from '../types';

interface DragState {
  id: string;
  originalPosition: Vector3Tuple;
  currentPosition: Vector3Tuple;
  targetParentId: string | null;
  valid: boolean;
}

interface ReturnAnimState {
  id: string;
  from: Vector3Tuple;
  to: Vector3Tuple;
  elapsed: number;
  duration: number;
}

const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const TRANSITION_DURATION = 0.8;

function createSnowBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 115 + Math.floor(Math.random() * 45);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function TimeOfDayEnvironment() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const timeProgress = useGameStore((s) => s.timeProgress);
  const preset = TIME_OF_DAY_PRESETS[timeOfDay];

  const ambientRef = useRef<THREE.AmbientLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const { scene } = useThree();

  const targetSky = useMemo(() => new THREE.Color(preset.skyColor), [preset.skyColor]);
  const targetFog = useMemo(() => new THREE.Color(preset.fogColor), [preset.fogColor]);
  const targetAmb = useMemo(() => new THREE.Color(preset.ambientColor), [preset.ambientColor]);
  const targetDir = useMemo(() => new THREE.Color(preset.directionalColor), [preset.directionalColor]);
  const targetDirPos = useMemo(() => {
    // 눈사람 머리 위를 가로지르는 아치형 광원 궤적 (0: 아침 동쪽 -> 0.5: 정오 머리 위 -> 1: 밤 서쪽)
    const angle = timeProgress * Math.PI;
    return new THREE.Vector3(
      Math.cos(angle) * 8,
      2.5 + Math.sin(angle) * 8,
      3.5,
    );
  }, [timeProgress]);

  const shadowMapSize = 1024;

  useFrame((_, delta) => {
    const t = Math.min(1, delta / TRANSITION_DURATION * 2.5);

    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(targetSky, t);
    } else {
      scene.background = targetSky.clone();
    }

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(targetFog, t);
    }

    if (ambientRef.current) {
      ambientRef.current.color.lerp(targetAmb, t);
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        preset.ambientIntensity,
        t,
      );
    }

    if (dirRef.current) {
      dirRef.current.color.lerp(targetDir, t);
      dirRef.current.intensity = THREE.MathUtils.lerp(
        dirRef.current.intensity,
        preset.directionalIntensity,
        t,
      );
      dirRef.current.position.lerp(targetDirPos, t);
    }
  });

  return (
    <>
      <fog attach="fog" args={[preset.fogColor, 10, 32]} />
      <hemisphereLight args={['#bae6fd', '#e2e8f0', 0.7]} />
      <directionalLight position={[-6, 4, -5]} intensity={0.4} color="#93c5fd" />
      <ambientLight ref={ambientRef} intensity={preset.ambientIntensity} color={preset.ambientColor} />
      <directionalLight
        ref={dirRef}
        position={preset.directionalPosition}
        intensity={preset.directionalIntensity}
        color={preset.directionalColor}
        castShadow
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={0.5}
        shadow-camera-far={25}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      {timeOfDay === 'night' && (
        <Stars radius={40} depth={20} count={800} factor={2.5} saturation={0} fade />
      )}
      <Snowfall
        tint={
          timeOfDay === 'night'
            ? '#dbeafe'
            : timeOfDay === 'sunset'
              ? '#fff7ed'
              : '#ffffff'
        }
      />
    </>
  );
}

function WinterBackground() {
  // 눈사람([0, 0, 0])을 중심으로 원형 범위로 소나무, 바위, 울타리, 언덕 배치
  const treeCount = 18;
  const trees = useMemo(
    () =>
      Array.from({ length: treeCount }, (_, i) => {
        const angle = (i / treeCount) * Math.PI * 2;
        const radius = 14 + (i % 4) * 2.5;
        const scale = 1.8 + (i % 3) * 0.35; // 4~6m 높이 소나무
        return {
          pos: [Math.cos(angle) * radius, 0, Math.sin(angle) * radius] as [
            number,
            number,
            number,
          ],
          scale,
        };
      }),
    [],
  );

  const hillCount = 10;
  const hills = useMemo(
    () =>
      Array.from({ length: hillCount }, (_, i) => {
        const angle = (i / hillCount) * Math.PI * 2 + 0.2;
        const radius = 16 + (i % 2) * 2.5;
        return [Math.cos(angle) * radius, 1.4, Math.sin(angle) * radius] as [
          number,
          number,
          number,
        ];
      }),
    [],
  );

  const rockCount = 10;
  const rocks = useMemo(
    () =>
      Array.from({ length: rockCount }, (_, i) => {
        const angle = (i / rockCount) * Math.PI * 2 + 0.4;
        const radius = 6.5 + (i % 3) * 1.2;
        return [Math.cos(angle) * radius, 0.12, Math.sin(angle) * radius] as [
          number,
          number,
          number,
        ];
      }),
    [],
  );

  return (
    <group>
      {/* 원형 눈 덮인 언덕 */}
      {hills.map(([x, y, z], idx) => (
        <mesh key={`hill-${idx}`} position={[x, y, z]} receiveShadow>
          <coneGeometry args={[7, 4.2, 16]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.95} />
        </mesh>
      ))}

      {/* 눈 덮인 바위/눈더미 */}
      {rocks.map(([x, y, z], idx) => (
        <mesh key={`rock-${idx}`} position={[x, y, z]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.25 + (idx % 2) * 0.12, 0]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.9} />
        </mesh>
      ))}

      {/* 겨울 소나무 */}
      {trees.map(({ pos: [x, y, z], scale }, idx) => (
        <group key={idx} position={[x, y, z]} scale={[scale, scale, scale]}>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.16, 0.8, 8]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
          <mesh position={[0, 1.3, 0]} castShadow>
            <coneGeometry args={[0.7, 1.4, 10]} />
            <meshStandardMaterial color="#166534" />
          </mesh>
          <mesh position={[0, 2.0, 0]} castShadow>
            <coneGeometry args={[0.5, 1.1, 10]} />
            <meshStandardMaterial color="#15803d" />
          </mesh>
          <mesh position={[0, 2.55, 0]} castShadow>
            <coneGeometry args={[0.32, 0.7, 10]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

interface SceneContentProps {
  hideHighlights: boolean;
  onRegisterCapture?: (fn: (scale: 1 | 2) => string) => void;
}

const CAMERA_PAN_SPEED = 4.5;
const MOUNTAIN_BOUNDARY_RADIUS = 6.5;

function CameraKeyboardController({
  controlsRef,
}: {
  controlsRef: React.RefObject<React.ComponentRef<typeof OrbitControls> | null>;
}) {
  const keysRef = useRef<Set<string>>(new Set());
  const { camera } = useThree();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    let forwardInput = 0;
    let rightInput = 0;
    if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) forwardInput += 1;
    if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) forwardInput -= 1;
    if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) rightInput += 1;
    if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) rightInput -= 1;

    if (forwardInput === 0 && rightInput === 0) return;

    const dt = Math.min(delta, 0.05);
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) forward.normalize();

    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const move = new THREE.Vector3()
      .addScaledVector(forward, forwardInput)
      .addScaledVector(right, rightInput);
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(CAMERA_PAN_SPEED * dt);
    }

    const prevTarget = controls.target.clone();
    const nextTarget = prevTarget.clone().add(move);

    // 산이 둘러싼 반경 바깥으로 나가지 못하도록 제한
    const distFromCenter = Math.hypot(nextTarget.x, nextTarget.z);
    if (distFromCenter > MOUNTAIN_BOUNDARY_RADIUS) {
      const scale = MOUNTAIN_BOUNDARY_RADIUS / distFromCenter;
      nextTarget.x *= scale;
      nextTarget.z *= scale;
    }

    const appliedDelta = nextTarget.clone().sub(prevTarget);
    controls.target.copy(nextTarget);
    camera.position.add(appliedDelta);
    controls.update();
  });

  return null;
}

function SceneContent({ hideHighlights, onRegisterCapture }: SceneContentProps) {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const placedObjects = useGameStore((s) => s.placedObjects);
  const spawningSnowball = useGameStore((s) => s.spawningSnowball);
  const spawningDecoration = useGameStore((s) => s.spawningDecoration);
  const selection = useGameStore((s) => s.selection);
  const removalPreviewActive = useGameStore((s) => s.removalPreviewActive);
  const setSelection = useGameStore((s) => s.setSelection);
  const updateSnowballPlacement = useGameStore((s) => s.updateSnowballPlacement);
  const updateDecorationPlacement = useGameStore((s) => s.updateDecorationPlacement);
  const removePlacedObject = useGameStore((s) => s.removePlacedObject);
  const addPlacedObject = useGameStore((s) => s.addPlacedObject);
  const addInventoryItem = useGameStore((s) => s.addInventoryItem);
  const clearSpawningSnowball = useGameStore((s) => s.clearSpawningSnowball);
  const clearSpawningDecoration = useGameStore((s) => s.clearSpawningDecoration);

  const snowballs = placedObjects
    .filter((obj): obj is { kind: 'snowball'; data: Snowball } => obj.kind === 'snowball')
    .map((obj) => obj.data);

  const snowBump = useMemo(() => createSnowBumpTexture(), []);
  const snowGroundTex = useMemo(() => getPixelTexture('snow', 40, 40), []);
  const snowBallTex = useMemo(() => getPixelTexture('snow', 2, 2), []);
  const isMobile = useMemo(() => isTouchDevice(), []);
  const pixelEnabled = usePixelSettings((s) => s.enabled);

  const decorations = placedObjects
    .filter((obj): obj is { kind: 'decoration'; data: Decoration } => obj.kind === 'decoration')
    .map((obj) => obj.data);

  const [dragState, setDragState] = useState<DragState | null>(null);
  const [decoDrag, setDecoDrag] = useState<{
    id: string;
    originalPosition: Vector3Tuple;
    originalRotation: Vector3Tuple;
    originalParentId: string;
    currentPosition: Vector3Tuple;
    currentRotation: Vector3Tuple;
    targetParentId: string | null;
    valid: boolean;
  } | null>(null);
  const [returnAnim, setReturnAnim] = useState<ReturnAnimState | null>(null);
  const [spawnPreview, setSpawnPreview] = useState<{
    position: Vector3Tuple;
    parentId: string | null;
    valid: boolean;
  } | null>(null);
  const [decoSpawnPreview, setDecoSpawnPreview] = useState<{
    position: Vector3Tuple;
    rotation: Vector3Tuple;
    parentSnowballId: string | null;
    valid: boolean;
  } | null>(null);

  const meshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = dragState;

  const { camera, gl } = useThree();
  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcRef = useRef(new THREE.Vector2());
  const hitPointRef = useRef(new THREE.Vector3());

  // 드래그 중 윈도우 pointermove / pointerup 처리 (마우스·터치 공통)
  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const active = dragRef.current;
      if (!active) return;

      const moving = snowballs.find((s) => s.id === active.id);
      if (!moving) return;

      const rect = gl.domElement.getBoundingClientRect();
      ndcRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndcRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(ndcRef.current, camera);

      // 1) 다른 눈덩이 위 적층 대상 검사 (드래그 중인 서브트리 제외)
      const subtree = getRemovalSet(active.id, placedObjects);
      const subtreeSnowballIds = new Set(subtree.snowballIds);
      const otherMeshes: THREE.Mesh[] = [];
      meshMapRef.current.forEach((mesh, id) => {
        if (!subtreeSnowballIds.has(id)) otherMeshes.push(mesh);
      });

      const hits = raycasterRef.current.intersectObjects(otherMeshes, false);
      let targetXZ: [number, number] | null = null;
      let targetParentId: string | null = null;

      if (hits.length > 0) {
        const hit = hits[0];
        const parentId = hit.object.userData.snowballId as string | undefined;
        if (parentId) {
          targetXZ = [hit.point.x, hit.point.z];
          targetParentId = parentId;
        }
      } else {
        // 2) 지면(y = 0) 교차 검사
        const intersected = raycasterRef.current.ray.intersectPlane(
          GROUND_PLANE,
          hitPointRef.current,
        );
        if (intersected) {
          targetXZ = [intersected.x, intersected.z];
          targetParentId = null;
        }
      }

      if (!targetXZ) return;

      const evaluation = evaluateSnowballPlacement(
        moving,
        targetXZ,
        snowballs,
        targetParentId,
      );

      setDragState({
        ...active,
        currentPosition: evaluation.position,
        targetParentId: evaluation.parentId,
        valid: evaluation.valid,
      });
    };

    const handlePointerUp = () => {
      const active = dragRef.current;
      if (!active) return;

      if (active.valid) {
        updateSnowballPlacement(active.id, active.currentPosition, active.targetParentId);
      } else {
        setReturnAnim({
          id: active.id,
          from: active.currentPosition,
          to: active.originalPosition,
          elapsed: 0,
          duration: 0.2,
        });
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragState !== null, camera, gl, snowballs, updateSnowballPlacement]);

  // 인벤토리에서 꺼낸 눈덩이(spawningSnowball) 배치 추적
  useEffect(() => {
    if (!spawningSnowball) {
      setSpawnPreview(null);
      return;
    }

    const evaluateAtClientPoint = (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      ndcRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycasterRef.current.setFromCamera(ndcRef.current, camera);

      const otherMeshes: THREE.Mesh[] = [];
      meshMapRef.current.forEach((mesh) => otherMeshes.push(mesh));
      const hits = raycasterRef.current.intersectObjects(otherMeshes, false);

      let targetXZ: [number, number] | null = null;
      let targetParentId: string | null = null;

      if (hits.length > 0) {
        const hit = hits[0];
        const parentId = hit.object.userData.snowballId as string | undefined;
        if (parentId) {
          targetXZ = [hit.point.x, hit.point.z];
          targetParentId = parentId;
        }
      } else {
        const intersected = raycasterRef.current.ray.intersectPlane(
          GROUND_PLANE,
          hitPointRef.current,
        );
        if (intersected) {
          targetXZ = [intersected.x, intersected.z];
          targetParentId = null;
        }
      }

      if (!targetXZ) return null;
      return evaluateSnowballPlacement(
        spawningSnowball,
        targetXZ,
        snowballs,
        targetParentId,
      );
    };

    const handleMove = (e: PointerEvent) => {
      const res = evaluateAtClientPoint(e.clientX, e.clientY);
      if (res) {
        setSpawnPreview({
          position: res.position,
          parentId: res.parentId,
          valid: res.valid,
        });
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      const res = evaluateAtClientPoint(e.clientX, e.clientY);
      if (res) {
        setSpawnPreview({
          position: res.position,
          parentId: res.parentId,
          valid: res.valid,
        });
      }
    };

    const commitOrRestore = (clientX: number, clientY: number) => {
      const res = evaluateAtClientPoint(clientX, clientY);
      if (res && res.valid) {
        addPlacedObject({
          kind: 'snowball',
          data: {
            ...spawningSnowball,
            position: res.position,
            parentId: res.parentId,
          },
        });
      } else {
        addInventoryItem({
          kind: 'snowball',
          size: spawningSnowball.size,
          count: 1,
        });
      }
      clearSpawningSnowball();
    };

    const handleCanvasPointerUp = (e: PointerEvent) => {
      commitOrRestore(e.clientX, e.clientY);
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      commitOrRestore(e.clientX, e.clientY);
    };

    const dom = gl.domElement;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleCanvasPointerUp);
    window.addEventListener('dragover', handleDragOver);
    dom.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleCanvasPointerUp);
      window.removeEventListener('dragover', handleDragOver);
      dom.removeEventListener('drop', handleDrop);
    };
  }, [
    spawningSnowball,
    camera,
    gl,
    snowballs,
    addPlacedObject,
    addInventoryItem,
    clearSpawningSnowball,
  ]);

  // 장식 레이캐스트 헬퍼 (눈덩이 표면에만 부착)
  const raycastDecorationTarget = (
    clientX: number,
    clientY: number,
  ): {
    position: Vector3Tuple;
    rotation: Vector3Tuple;
    parentSnowballId: string | null;
  } => {
    const rect = gl.domElement.getBoundingClientRect();
    ndcRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndcRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycasterRef.current.setFromCamera(ndcRef.current, camera);

    const snowballMeshes: THREE.Mesh[] = [];
    meshMapRef.current.forEach((mesh) => snowballMeshes.push(mesh));
    const hits = raycasterRef.current.intersectObjects(snowballMeshes, false);

    if (hits.length > 0) {
      const hit = hits[0];
      const parentId = (hit.object.userData.snowballId as string) ?? null;
      const normalVec = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize()
        : new THREE.Vector3(0, 1, 0);
      // 눈덩이와 장식이 맞닿는 면이 살짝 겹쳐 자연스럽게 보이도록 법선 반대 방향으로 1.5cm 삽입
      const embedDepth = 0.015;
      return {
        position: [
          hit.point.x - normalVec.x * embedDepth,
          hit.point.y - normalVec.y * embedDepth,
          hit.point.z - normalVec.z * embedDepth,
        ],
        rotation: computeSurfaceAlignmentRotation([normalVec.x, normalVec.y, normalVec.z]),
        parentSnowballId: parentId,
      };
    }

    const intersected = raycasterRef.current.ray.intersectPlane(
      GROUND_PLANE,
      hitPointRef.current,
    );
    return {
      position: intersected ? [intersected.x, 0, intersected.z] : [0, 0, 0],
      rotation: [0, 0, 0],
      parentSnowballId: null,
    };
  };

  // 인벤토리에서 꺼낸 장식(spawningDecoration) 추적
  useEffect(() => {
    if (!spawningDecoration) {
      setDecoSpawnPreview(null);
      return;
    }

    const evalAt = (clientX: number, clientY: number) => {
      const hit = raycastDecorationTarget(clientX, clientY);
      const res = evaluateDecorationPlacement(
        { id: 'spawning-deco', typeId: spawningDecoration.typeId, scale: 1.0 },
        hit.position,
        hit.parentSnowballId,
        decorations,
      );
      return { ...hit, valid: res.valid };
    };

    const handleMove = (e: PointerEvent) => {
      setDecoSpawnPreview(evalAt(e.clientX, e.clientY));
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      setDecoSpawnPreview(evalAt(e.clientX, e.clientY));
    };

    const commitOrRestore = (clientX: number, clientY: number) => {
      const res = evalAt(clientX, clientY);
      if (res.valid && res.parentSnowballId) {
        addPlacedObject({
          kind: 'decoration',
          data: {
            id: `deco-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            typeId: spawningDecoration.typeId,
            rarity: spawningDecoration.rarity,
            position: res.position,
            rotation: res.rotation,
            scale: 1.0,
            parentSnowballId: res.parentSnowballId,
          },
        });
      } else {
        addInventoryItem({
          kind: 'decoration',
          typeId: spawningDecoration.typeId,
          rarity: spawningDecoration.rarity,
          count: 1,
        });
      }
      clearSpawningDecoration();
    };

    const handlePointerUp = (e: PointerEvent) => commitOrRestore(e.clientX, e.clientY);
    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      commitOrRestore(e.clientX, e.clientY);
    };

    const dom = gl.domElement;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('dragover', handleDragOver);
    dom.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('dragover', handleDragOver);
      dom.removeEventListener('drop', handleDrop);
    };
  }, [
    spawningDecoration,
    camera,
    gl,
    decorations,
    addPlacedObject,
    addInventoryItem,
    clearSpawningDecoration,
  ]);

  // 배치된 장식 드래그 이동
  useEffect(() => {
    if (!decoDrag) return;
    const moving = decorations.find((d) => d.id === decoDrag.id);
    if (!moving) return;

    const handleMove = (e: PointerEvent) => {
      const hit = raycastDecorationTarget(e.clientX, e.clientY);
      const res = evaluateDecorationPlacement(
        moving,
        hit.position,
        hit.parentSnowballId,
        decorations,
      );
      setDecoDrag((prev) =>
        prev
          ? {
              ...prev,
              currentPosition: hit.position,
              currentRotation: hit.rotation,
              targetParentId: hit.parentSnowballId,
              valid: res.valid,
            }
          : null,
      );
    };

    const handleUp = () => {
      setDecoDrag((prev) => {
        if (prev && prev.valid && prev.targetParentId) {
          updateDecorationPlacement(
            prev.id,
            prev.currentPosition,
            prev.currentRotation,
            prev.targetParentId,
          );
        }
        return null;
      });
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [decoDrag !== null, camera, gl, decorations, updateDecorationPlacement]);

  // 불가능 상태에서 놓았을 때 0.2초 복귀 애니메이션
  useFrame((_, delta) => {
    if (!returnAnim) return;
    const nextElapsed = returnAnim.elapsed + delta;
    if (nextElapsed >= returnAnim.duration) {
      setReturnAnim(null);
      return;
    }
    setReturnAnim({ ...returnAnim, elapsed: nextElapsed });
  });

  const removalPreviewSet =
    removalPreviewActive && selection.kind === 'placed'
      ? getRemovalSet(selection.objectId, placedObjects)
      : { snowballIds: [], decorationIds: [] };
  const previewSnowballIds = new Set(removalPreviewSet.snowballIds);
  const previewDecorationIds = new Set(removalPreviewSet.decorationIds);

  const dragSubtree = dragState
    ? getRemovalSet(dragState.id, placedObjects)
    : { snowballIds: [], decorationIds: [] };
  const dragSubtreeSnowballs = new Set(dragSubtree.snowballIds);
  const dragSubtreeDecorations = new Set(dragSubtree.decorationIds);
  const dragDelta: Vector3Tuple = dragState
    ? [
        dragState.currentPosition[0] - dragState.originalPosition[0],
        dragState.currentPosition[1] - dragState.originalPosition[1],
        dragState.currentPosition[2] - dragState.originalPosition[2],
      ]
    : [0, 0, 0];

  const handleSnowballPointerDown = (
    e: ThreeEvent<PointerEvent>,
    snowball: Snowball,
  ) => {
    e.stopPropagation();
    if (returnAnim) return;
    setSelection({
      kind: 'placed',
      objectId: snowball.id,
      objectKind: 'snowball',
    });
    setDragState({
      id: snowball.id,
      originalPosition: snowball.position,
      currentPosition: snowball.position,
      targetParentId: snowball.parentId,
      valid: true,
    });
  };

  return (
    <>
      <TimeOfDayEnvironment />
      {!pixelEnabled && <Environment preset="park" environmentIntensity={0.35} />}
      <WinterBackground />
      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={0.35}
        scale={10}
        blur={2.2}
        far={3}
      />

      {/* 눈 덮인 바닥 평면 */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        onPointerDown={() => setSelection({ kind: 'none' })}
      >
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial
          map={snowGroundTex}
          color="#f4f8ff"
          roughness={0.94}
          bumpMap={snowBump}
          bumpScale={0.015}
        />
      </mesh>

      {/* 배치된 눈덩이들 */}
      {snowballs.map((sb) => {
        const radius = getSnowballRadius(sb.size);
        const isDraggingThis = dragState?.id === sb.id;
        const isInDragSubtree = dragSubtreeSnowballs.has(sb.id);
        const isReturningThis = returnAnim?.id === sb.id;

        let position = sb.position;
        if (isDraggingThis && dragState) {
          position = dragState.currentPosition;
        } else if (isInDragSubtree && dragState) {
          position = [
            sb.position[0] + dragDelta[0],
            sb.position[1] + dragDelta[1],
            sb.position[2] + dragDelta[2],
          ];
        } else if (isReturningThis && returnAnim) {
          const t = Math.min(1, returnAnim.elapsed / returnAnim.duration);
          const easeOut = 1 - (1 - t) * (1 - t);
          position = [
            returnAnim.from[0] + (returnAnim.to[0] - returnAnim.from[0]) * easeOut,
            returnAnim.from[1] + (returnAnim.to[1] - returnAnim.from[1]) * easeOut,
            returnAnim.from[2] + (returnAnim.to[2] - returnAnim.from[2]) * easeOut,
          ];
        }

        const isRemovalPreview = previewSnowballIds.has(sb.id);
        const isSelected =
          selection.kind === 'placed' &&
          selection.objectKind === 'snowball' &&
          selection.objectId === sb.id;

        const emissiveColor = hideHighlights
          ? '#000000'
          : isDraggingThis
            ? dragState?.valid
              ? '#22c55e'
              : '#ef4444'
            : isRemovalPreview
              ? '#ef4444'
              : isSelected
                ? '#38bdf8'
                : '#000000';
        const emissiveIntensity = hideHighlights
          ? 0
          : isDraggingThis
            ? dragState?.valid
              ? 0.35
              : 0.45
            : isRemovalPreview
              ? 0.55
              : isSelected
                ? 0.25
                : 0;

        return (
          <mesh
            key={sb.id}
            ref={(el) => {
              if (el) {
                el.userData.snowballId = sb.id;
                meshMapRef.current.set(sb.id, el);
              } else {
                meshMapRef.current.delete(sb.id);
              }
            }}
            position={position}
            castShadow
            receiveShadow
            onPointerDown={(e) => handleSnowballPointerDown(e, sb)}
            onContextMenu={(e) => {
              e.stopPropagation();
              e.nativeEvent.preventDefault();
              removePlacedObject(sb.id);
              audioManager.playSfx('remove');
            }}
          >
            <sphereGeometry args={[radius, 32, 32]} />
            <meshStandardMaterial
              map={snowBallTex}
              color="#f4f8ff"
              roughness={0.92}
              metalness={0.0}
              bumpMap={snowBump}
              bumpScale={0.012}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
              transparent={isRemovalPreview}
              opacity={isRemovalPreview ? 0.6 : 1}
            />
          </mesh>
        );
      })}

      {/* 배치된 장식들 */}
      {decorations.map((deco) => {
        const isDraggingThis = decoDrag?.id === deco.id;
        const isSelected =
          selection.kind === 'placed' &&
          selection.objectKind === 'decoration' &&
          selection.objectId === deco.id;

        const isRemovalPreview = previewDecorationIds.has(deco.id);
        const isInDragSubtree = dragSubtreeDecorations.has(deco.id);
        const pos: Vector3Tuple =
          isDraggingThis && decoDrag
            ? decoDrag.currentPosition
            : isInDragSubtree && dragState
              ? [
                  deco.position[0] + dragDelta[0],
                  deco.position[1] + dragDelta[1],
                  deco.position[2] + dragDelta[2],
                ]
              : deco.position;
        const rot = isDraggingThis && decoDrag ? decoDrag.currentRotation : deco.rotation;
        const emissiveColor = hideHighlights
          ? '#000000'
          : isDraggingThis
            ? decoDrag?.valid
              ? '#22c55e'
              : '#ef4444'
            : isRemovalPreview
              ? '#ef4444'
              : isSelected
                ? '#38bdf8'
                : '#000000';
        const emissiveIntensity = hideHighlights
          ? 0
          : isDraggingThis
            ? decoDrag?.valid
              ? 0.4
              : 0.5
            : isRemovalPreview
              ? 0.55
              : isSelected
                ? 0.3
                : 0;

        return (
          <DecorationMesh
            key={deco.id}
            typeId={deco.typeId}
            position={pos}
            rotation={rot}
            scale={deco.scale}
            emissiveColor={emissiveColor}
            emissiveIntensity={emissiveIntensity}
            onContextMenu={(e) => {
              e.stopPropagation();
              e.nativeEvent.preventDefault();
              removePlacedObject(deco.id);
              audioManager.playSfx('remove');
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              setSelection({
                kind: 'placed',
                objectId: deco.id,
                objectKind: 'decoration',
              });
              setDecoDrag({
                id: deco.id,
                originalPosition: deco.position,
                originalRotation: deco.rotation,
                originalParentId: deco.parentSnowballId,
                currentPosition: deco.position,
                currentRotation: deco.rotation,
                targetParentId: deco.parentSnowballId,
                valid: true,
              });
            }}
          />
        );
      })}

      {/* 인벤토리에서 꺼내는 중인 눈덩이 미리보기 */}
      {spawningSnowball && spawnPreview && (
        <mesh position={spawnPreview.position} castShadow receiveShadow>
          <sphereGeometry args={[getSnowballRadius(spawningSnowball.size), 32, 32]} />
          <meshStandardMaterial
            color="#ffffff"
            roughness={0.85}
            metalness={0.02}
            emissive={spawnPreview.valid ? '#22c55e' : '#ef4444'}
            emissiveIntensity={spawnPreview.valid ? 0.35 : 0.45}
          />
        </mesh>
      )}

      {/* 인벤토리에서 꺼내는 중인 장식 미리보기 */}
      {spawningDecoration && decoSpawnPreview && (
        <DecorationMesh
          typeId={spawningDecoration.typeId}
          position={decoSpawnPreview.position}
          rotation={decoSpawnPreview.rotation}
          scale={1.0}
          emissiveColor={decoSpawnPreview.valid ? '#22c55e' : '#ef4444'}
          emissiveIntensity={decoSpawnPreview.valid ? 0.4 : 0.5}
        />
      )}

      {!isMobile && !pixelEnabled && (
        <EffectComposer>
          <Bloom intensity={0.25} luminanceThreshold={0.85} mipmapBlur />
          <Vignette eskil={false} offset={0.2} darkness={0.35} />
        </EffectComposer>
      )}

      <PixelRenderer onRegisterCapture={onRegisterCapture} />

      <CameraKeyboardController controlsRef={controlsRef} />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, 0.75, 0]}
        enabled={!dragState && !decoDrag && !spawningSnowball && !spawningDecoration}
        enableDamping
        enableRotate
        enableZoom
        enablePan
        minDistance={1.5}
        maxDistance={15}
        maxPolarAngle={Math.PI / 2 - 0.04}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        }}
      />
    </>
  );
}

interface SnowBuilderSceneProps {
  hideHighlights?: boolean;
  onRegisterCapture?: (fn: (scale: 1 | 2) => string) => void;
}

/**
 * 3D 눈사람 빌드 씬
 */
export function SnowBuilderScene({
  hideHighlights = false,
  onRegisterCapture,
}: SnowBuilderSceneProps) {
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={isTouchDevice() ? [1, 1.5] : [1, 2]}
      gl={{ toneMapping: THREE.NoToneMapping }}
      camera={{ position: [0, 2.2, 3.6], fov: 48 }}
      style={{ width: '100%', height: '100%', touchAction: 'none', background: '#cfe6f7' }}
    >
      <SceneContent
        hideHighlights={hideHighlights}
        onRegisterCapture={onRegisterCapture}
      />
    </Canvas>
  );
}
