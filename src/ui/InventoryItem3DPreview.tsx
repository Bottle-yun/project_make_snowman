import { Canvas } from '@react-three/fiber';
import { DecorationMesh } from '../game3d/DecorationMesh';
import type { InventoryItem } from '../types';

export function InventoryItem3DPreview({ item }: { item: InventoryItem }) {
  return (
    <div style={{ width: 42, height: 42, pointerEvents: 'none' }}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.15, 0.55], fov: 40 }}
        style={{ width: '100%', height: '100%' }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[2, 3, 2]} intensity={1.1} />
        {item.kind === 'snowball' ? (
          <mesh>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.85} />
          </mesh>
        ) : (
          <DecorationMesh
            typeId={item.typeId}
            position={[0, -0.05, 0]}
            rotation={[0.2, 0.5, 0]}
            scale={1.1}
          />
        )}
      </Canvas>
    </div>
  );
}
