import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PixelRenderer } from '../render/pixel/PixelRenderer';
import { Snowfall } from '../game3d/effects/Snowfall';
import type { MinigameRewardResult } from './reward';

export const SNOWBALL_ROLL_CONFIG = {
  MIN_SIZE: 0.1,
  MAX_SIZE: 1.0,
  WORLD_HALF: 28,
  TIME_LIMIT: 60,
  MOVE_SPEED: 4.0,
  GROWTH_PER_METER: 0.06,
  TRAIL_STEP_DISTANCE: 0.25,
  MAX_TRAIL_POINTS: 160,
} as const;

interface Obstacle {
  x: number;
  z: number;
  radius: number;
  kind: 'rock' | 'tree';
}

interface GroundZone {
  x: number;
  z: number;
  radius: number;
  kind: 'deep' | 'bare';
}

const OBSTACLES: Obstacle[] = [
  { x: 4, z: -4, radius: 0.55, kind: 'rock' },
  { x: -5, z: 3, radius: 0.55, kind: 'rock' },
  { x: 7, z: 6, radius: 0.65, kind: 'tree' },
  { x: -8, z: -6, radius: 0.65, kind: 'tree' },
  { x: 0, z: -9, radius: 0.55, kind: 'rock' },
  { x: -10, z: 9, radius: 0.65, kind: 'tree' },
  { x: 11, z: -8, radius: 0.65, kind: 'tree' },
];

const ZONES: GroundZone[] = [
  { x: 3, z: 4, radius: 3.2, kind: 'deep' },
  { x: -6, z: -2, radius: 3.5, kind: 'deep' },
  { x: 8, z: -3, radius: 2.8, kind: 'bare' },
  { x: -3, z: 8, radius: 2.6, kind: 'bare' },
];

function createSnowBump(): THREE.CanvasTexture | null {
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
  tex.repeat.set(8, 8);
  return tex;
}

interface RollSceneProps {
  active: boolean;
  inputRef: React.MutableRefObject<{ x: number; z: number }>;
  onSizeChange: (size: number) => void;
}

function RollScene({ active, inputRef, onSizeChange }: RollSceneProps) {
  const snowballRef = useRef<THREE.Mesh>(null);
  const ribbonGeoRef = useRef<THREE.BufferGeometry>(null);
  const posRef = useRef(new THREE.Vector3(0, SNOWBALL_ROLL_CONFIG.MIN_SIZE / 2, 0));
  const sizeRef = useRef<number>(SNOWBALL_ROLL_CONFIG.MIN_SIZE);
  const lastReportedRef = useRef<number>(SNOWBALL_ROLL_CONFIG.MIN_SIZE);
  const trailPointsRef = useRef<{ x: number; z: number; halfW: number }[]>([
    { x: 0, z: 0, halfW: SNOWBALL_ROLL_CONFIG.MIN_SIZE * 0.45 },
  ]);

  const snowBump = useMemo(() => createSnowBump(), []);
  const { camera } = useThree();

  const perimeterTrees = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const angle = (i / 24) * Math.PI * 2;
        const r = 24 + (i % 3) * 2;
        return [Math.cos(angle) * r, 0, Math.sin(angle) * r] as [number, number, number];
      }),
    [],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (active) {
      const { x: ix, z: iz } = inputRef.current;
      const len = Math.hypot(ix, iz);

      if (len > 0.01) {
        const nx = ix / Math.max(1, len);
        const nz = iz / Math.max(1, len);
        const dist = SNOWBALL_ROLL_CONFIG.MOVE_SPEED * dt;

        let nextX = THREE.MathUtils.clamp(
          posRef.current.x + nx * dist,
          -SNOWBALL_ROLL_CONFIG.WORLD_HALF,
          SNOWBALL_ROLL_CONFIG.WORLD_HALF,
        );
        let nextZ = THREE.MathUtils.clamp(
          posRef.current.z + nz * dist,
          -SNOWBALL_ROLL_CONFIG.WORLD_HALF,
          SNOWBALL_ROLL_CONFIG.WORLD_HALF,
        );

        // 장애물 충돌 검사 (부딪히면 크기 감소 및 튕겨남)
        const curRadius = sizeRef.current / 2;
        for (const obs of OBSTACLES) {
          const dx = nextX - obs.x;
          const dz = nextZ - obs.z;
          const d = Math.hypot(dx, dz);
          const minD = obs.radius + curRadius;
          if (d < minD && d > 0.001) {
            nextX = obs.x + (dx / d) * (minD + 0.15);
            nextZ = obs.z + (dz / d) * (minD + 0.15);
            sizeRef.current = Math.max(
              SNOWBALL_ROLL_CONFIG.MIN_SIZE,
              sizeRef.current - 0.08,
            );
          }
        }

        posRef.current.x = nextX;
        posRef.current.z = nextZ;

        // 구역별 성장률 적용
        let growthMult = 1;
        for (const zone of ZONES) {
          if (Math.hypot(nextX - zone.x, nextZ - zone.z) <= zone.radius) {
            growthMult = zone.kind === 'deep' ? 2.0 : 0.0;
            break;
          }
        }

        const nextSize = Math.min(
          SNOWBALL_ROLL_CONFIG.MAX_SIZE,
          sizeRef.current + dist * SNOWBALL_ROLL_CONFIG.GROWTH_PER_METER * growthMult,
        );
        sizeRef.current = nextSize;
        const radius = nextSize / 2;
        posRef.current.y = radius;

        if (snowballRef.current) {
          snowballRef.current.position.copy(posRef.current);
          snowballRef.current.scale.setScalar(radius);
          snowballRef.current.rotation.x += (nz * dist) / Math.max(0.05, radius);
          snowballRef.current.rotation.z -= (nx * dist) / Math.max(0.05, radius);
        }

        if (Math.abs(nextSize - lastReportedRef.current) >= 0.005) {
          lastReportedRef.current = nextSize;
          onSizeChange(nextSize);
        }

        // 연속 리본 트레일 갱신
        const pts = trailPointsRef.current;
        const last = pts[pts.length - 1];
        if (
          Math.hypot(nextX - last.x, nextZ - last.z) >=
          SNOWBALL_ROLL_CONFIG.TRAIL_STEP_DISTANCE
        ) {
          pts.push({ x: nextX, z: nextZ, halfW: radius * 0.85 });
          if (pts.length > SNOWBALL_ROLL_CONFIG.MAX_TRAIL_POINTS) {
            pts.shift();
          }
          if (ribbonGeoRef.current && pts.length >= 2) {
            const positions: number[] = [];
            const indices: number[] = [];
            for (let i = 0; i < pts.length; i++) {
              const p = pts[i];
              const prev = pts[Math.max(0, i - 1)];
              const next = pts[Math.min(pts.length - 1, i + 1)];
              const tx = next.x - prev.x;
              const tz = next.z - prev.z;
              const tLen = Math.hypot(tx, tz) || 1;
              const px = (-tz / tLen) * p.halfW;
              const pz = (tx / tLen) * p.halfW;
              positions.push(p.x - px, 0.006, p.z - pz);
              positions.push(p.x + px, 0.006, p.z + pz);
              if (i < pts.length - 1) {
                const base = i * 2;
                indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
              }
            }
            ribbonGeoRef.current.setAttribute(
              'position',
              new THREE.Float32BufferAttribute(positions, 3),
            );
            ribbonGeoRef.current.setIndex(indices);
            ribbonGeoRef.current.computeVertexNormals();
          }
        }
      }
    }

    const camDist = 2.4 + sizeRef.current * 2.5;
    const camHeight = 1.6 + sizeRef.current * 1.4;
    const targetCamPos = new THREE.Vector3(
      posRef.current.x,
      camHeight,
      posRef.current.z + camDist,
    );
    camera.position.lerp(targetCamPos, 0.08);
    camera.lookAt(posRef.current);
  });

  return (
    <>
      <fog attach="fog" args={['#dbeafe', 18, 48]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[8, 14, 8]} intensity={1.15} castShadow />

      {/* 60x60m 눈밭 바닥 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial
          color="#f4f8ff"
          roughness={0.94}
          bumpMap={snowBump}
          bumpScale={0.015}
        />
      </mesh>

      {/* 두꺼운 눈 / 맨땅 구역 */}
      {ZONES.map((z, idx) => (
        <mesh
          key={`zone-${idx}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[z.x, 0.003, z.z]}
        >
          <circleGeometry args={[z.radius, 24]} />
          <meshStandardMaterial
            color={z.kind === 'deep' ? '#ffffff' : '#94a3b8'}
            roughness={0.95}
          />
        </mesh>
      ))}

      {/* 연속 리본 트레일 */}
      <mesh>
        <bufferGeometry ref={ribbonGeoRef} />
        <meshStandardMaterial color="#cbd5e1" side={THREE.DoubleSide} roughness={1} />
      </mesh>

      {/* 장애물 (바위 / 나무) */}
      {OBSTACLES.map((obs, idx) =>
        obs.kind === 'rock' ? (
          <mesh key={`obs-${idx}`} position={[obs.x, 0.3, obs.z]} castShadow>
            <dodecahedronGeometry args={[obs.radius, 0]} />
            <meshStandardMaterial color="#64748b" roughness={0.9} />
          </mesh>
        ) : (
          <group key={`obs-${idx}`} position={[obs.x, 0, obs.z]}>
            <mesh position={[0, 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.24, 1.0, 8]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0, 1.6, 0]} castShadow>
              <coneGeometry args={[0.9, 1.8, 10]} />
              <meshStandardMaterial color="#166534" />
            </mesh>
          </group>
        ),
      )}

      {/* 외곽 소나무 숲 경계 */}
      {perimeterTrees.map(([x, y, z], idx) => (
        <group key={`pt-${idx}`} position={[x, y, z]} scale={2.0}>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.2, 0.8, 8]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
          <mesh position={[0, 1.4, 0]} castShadow>
            <coneGeometry args={[0.8, 1.6, 10]} />
            <meshStandardMaterial color="#166534" />
          </mesh>
        </group>
      ))}

      {/* 굴리는 눈덩이 */}
      <mesh
        ref={snowballRef}
        position={[0, SNOWBALL_ROLL_CONFIG.MIN_SIZE / 2, 0]}
        scale={SNOWBALL_ROLL_CONFIG.MIN_SIZE / 2}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[1, 28, 28]} />
        <meshStandardMaterial
          color="#f4f8ff"
          roughness={0.92}
          bumpMap={snowBump}
          bumpScale={0.012}
        />
      </mesh>
    </>
  );
}

interface SnowballRollGameProps {
  onFinish: (score: number, rewards: MinigameRewardResult[]) => void;
}

export function SnowballRollGame({ onFinish }: SnowballRollGameProps) {
  const [size, setSize] = useState<number>(SNOWBALL_ROLL_CONFIG.MIN_SIZE);
  const [countdown, setCountdown] = useState(3);
  const [timeLeft, setTimeLeft] = useState<number>(SNOWBALL_ROLL_CONFIG.TIME_LIMIT);

  const inputRef = useRef({ x: 0, z: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const finishedRef = useRef(false);

  const handleFinish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const finalSize = Math.round(sizeRef.current * 100) / 100;
    const score = Math.round(
      ((finalSize - SNOWBALL_ROLL_CONFIG.MIN_SIZE) /
        (SNOWBALL_ROLL_CONFIG.MAX_SIZE - SNOWBALL_ROLL_CONFIG.MIN_SIZE)) *
        100,
    );
    onFinish(score, [
      {
        item: { kind: 'snowball', size: finalSize, count: 1 },
        label: `${Math.round(finalSize * 100)}cm 눈덩이`,
        isSnowball: true,
      },
    ]);
  }, [onFinish]);

  // 3-2-1 카운트다운
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  // 60초 제한 시간
  useEffect(() => {
    if (countdown > 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown, handleFinish]);

  useEffect(() => {
    const updateFromKeys = () => {
      const k = keysRef.current;
      let x = 0;
      let z = 0;
      if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
      if (k.has('KeyW') || k.has('ArrowUp')) z -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) z += 1;
      inputRef.current = { x, z };
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      updateFromKeys();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      updateFromKeys();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const joyActiveRef = useRef(false);
  const joyCenterRef = useRef({ x: 0, y: 0 });

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenterRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    joyActiveRef.current = true;
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyActiveRef.current) return;
    const maxR = 36;
    const dx = e.clientX - joyCenterRef.current.x;
    const dy = e.clientY - joyCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnob({ x: kx, y: ky });
    inputRef.current = { x: kx / maxR, z: ky / maxR };
  };

  const handleJoyPointerUp = () => {
    joyActiveRef.current = false;
    setKnob({ x: 0, y: 0 });
    inputRef.current = { x: 0, z: 0 };
  };

  const progressPct = Math.min(
    100,
    Math.max(
      0,
      ((size - SNOWBALL_ROLL_CONFIG.MIN_SIZE) /
        (SNOWBALL_ROLL_CONFIG.MAX_SIZE - SNOWBALL_ROLL_CONFIG.MIN_SIZE)) *
        100,
    ),
  );

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 2, 3], fov: 50 }}
        style={{ width: '100%', height: '100%', background: '#dbeafe', touchAction: 'none' }}
      >
        <RollScene active={countdown === 0} inputRef={inputRef} onSizeChange={setSize} />
        <Snowfall />
        <PixelRenderer />
      </Canvas>

      {/* 상단 중앙 HUD: 크기, 진행 바, 남은 시간 */}
      <div
        className="sb-card"
        style={{
          position: 'absolute',
          top: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          padding: '8px 18px',
          borderRadius: 20,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 4,
          minWidth: 180,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <strong style={{ fontSize: 22, color: 'var(--text-primary)' }}>
            {Math.round(size * 100)} cm
          </strong>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-primary-dark)' }}>
            {timeLeft}초
          </span>
        </div>
        <div
          style={{
            width: '100%',
            height: 6,
            borderRadius: 999,
            background: '#e2e8f0',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              background: 'var(--color-primary-dark)',
              transition: 'width 0.1s linear',
            }}
          />
        </div>
      </div>

      {/* 우측 상단 종료 버튼 */}
      <button
        onClick={handleFinish}
        className="sb-btn sb-btn-primary sb-btn-sm"
        style={{ position: 'absolute', top: 12, right: 12 }}
      >
        종료
      </button>

      {/* 3-2-1 카운트다운 오버레이 */}
      {countdown > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            className="sb-display"
            style={{
              fontSize: 84,
              color: '#ffffff',
              textShadow: '0 6px 20px rgba(0,0,0,0.45)',
            }}
          >
            {countdown}
          </span>
        </div>
      )}

      {/* 반투명 가상 조이스틱 */}
      <div
        onPointerDown={handleJoyPointerDown}
        onPointerMove={handleJoyPointerMove}
        onPointerUp={handleJoyPointerUp}
        onPointerCancel={handleJoyPointerUp}
        style={{
          position: 'absolute',
          bottom: 20,
          left: 20,
          width: 96,
          height: 96,
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.28)',
          border: '2px solid rgba(255, 255, 255, 0.75)',
          backdropFilter: 'blur(4px)',
          touchAction: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.9)',
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
}
