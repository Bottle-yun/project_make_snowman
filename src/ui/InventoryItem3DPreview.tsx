import { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { DecorationMesh } from '../game3d/DecorationMesh';
import type { InventoryItem } from '../types';

const snapshotCache = new Map<string, string>();
const queuedKeys = new Set<string>();
const queue: { key: string; item: InventoryItem }[] = [];
const listeners = new Set<() => void>();

function getItemKey(item: InventoryItem): string {
  return item.kind === 'snowball' ? `sb-${item.size}` : `dec-${item.typeId}`;
}

function enqueueSnapshot(item: InventoryItem) {
  const key = getItemKey(item);
  if (snapshotCache.has(key) || queuedKeys.has(key)) return;
  queuedKeys.add(key);
  queue.push({ key, item });
  listeners.forEach((fn) => fn());
}

function SnapshotCapture({
  currentKey,
  onCaptured,
}: {
  currentKey: string;
  onCaptured: () => void;
}) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      gl.render(scene, camera);
      snapshotCache.set(currentKey, gl.domElement.toDataURL('image/png'));
      queuedKeys.delete(currentKey);
      onCaptured();
      listeners.forEach((fn) => fn());
    });
    return () => cancelAnimationFrame(id);
  }, [currentKey, gl, scene, camera, onCaptured]);

  return null;
}

/**
 * 단일 오프스크린 WebGL 컨텍스트로 인벤토리 아이템 3D 썸네일을 순차 캡처한다.
 * 아이템마다 Canvas를 생성하면 WebGL 컨텍스트 한도 초과로 메인 씬이 손실되는 문제를 방지한다.
 */
export function InventorySnapshotRenderer() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const update = () => setTick((t) => t + 1);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  const current = queue[0];
  if (!current) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: -9999,
        top: -9999,
        width: 84,
        height: 84,
        pointerEvents: 'none',
        opacity: 0,
      }}
      aria-hidden="true"
    >
      <Canvas
        dpr={1}
        gl={{ preserveDrawingBuffer: true, alpha: true }}
        camera={{ position: [0, 0.15, 0.55], fov: 40 }}
        style={{ width: 84, height: 84 }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[2, 3, 2]} intensity={1.1} />
        {current.item.kind === 'snowball' ? (
          <mesh>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.85} />
          </mesh>
        ) : (
          <DecorationMesh
            typeId={current.item.typeId}
            position={[0, -0.05, 0]}
            rotation={[0.2, 0.5, 0]}
            scale={1.1}
          />
        )}
        <SnapshotCapture
          currentKey={current.key}
          onCaptured={() => {
            queue.shift();
            setTick((t) => t + 1);
          }}
        />
      </Canvas>
    </div>
  );
}

export function InventoryItem3DPreview({ item }: { item: InventoryItem }) {
  const key = getItemKey(item);
  const [src, setSrc] = useState<string | undefined>(() => snapshotCache.get(key));

  useEffect(() => {
    const cached = snapshotCache.get(key);
    if (cached) {
      setSrc(cached);
      return;
    }
    const update = () => {
      const next = snapshotCache.get(key);
      if (next) setSrc(next);
    };
    listeners.add(update);
    enqueueSnapshot(item);
    return () => {
      listeners.delete(update);
    };
  }, [key, item]);

  return (
    <div style={{ width: 42, height: 42, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {src ? (
        <img
          src={src}
          alt=""
          draggable={false}
          style={{ width: 42, height: 42, objectFit: 'contain', userSelect: 'none', pointerEvents: 'none' }}
        />
      ) : (
        <div style={{ width: 24, height: 24, background: '#e2e8f0' }} />
      )}
    </div>
  );
}
