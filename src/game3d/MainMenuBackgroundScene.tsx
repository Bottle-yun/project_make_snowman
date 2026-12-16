import { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { PixelRenderer } from '../render/pixel/PixelRenderer';
import { DecorationMesh } from './DecorationMesh';
import { Snowfall } from './effects/Snowfall';
import { isTouchDevice } from '../utils/responsive';

function RotatingCamera() {
  useFrame(({ camera, clock }) => {
    const t = clock.getElapsedTime() * 0.18;
    camera.position.x = Math.sin(t) * 4.2;
    camera.position.z = Math.cos(t) * 4.2;
    camera.position.y = 1.9;
    camera.lookAt(0, 1.0, 0);
  });
  return null;
}

function ExampleSnowman() {
  return (
    <group>
      {/* 3단 눈덩이 */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.45, 28, 28]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.32, 28, 28]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.22, 28, 28]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </mesh>

      {/* 장식 */}
      <DecorationMesh
        typeId="carrot-nose"
        position={[0, 1.5, 0.21]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={1.0}
      />
      <DecorationMesh
        typeId="pom-beanie"
        position={[0, 1.68, 0]}
        rotation={[0, 0, 0]}
        scale={1.2}
      />
      <DecorationMesh
        typeId="check-scarf"
        position={[0, 1.28, 0]}
        rotation={[0, 0, 0]}
        scale={1.6}
      />
      <DecorationMesh
        typeId="stone-button"
        position={[0, 1.08, 0.31]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={0.9}
      />
      <DecorationMesh
        typeId="stone-button"
        position={[0, 0.92, 0.3]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={0.9}
      />
      <DecorationMesh
        typeId="twig-arms"
        position={[0.3, 1.08, 0]}
        rotation={[0, 0, -0.9]}
        scale={1.1}
      />
      <DecorationMesh
        typeId="twig-arms"
        position={[-0.3, 1.08, 0]}
        rotation={[0, 0, 0.9]}
        scale={1.1}
      />
    </group>
  );
}

export function MainMenuBackgroundScene() {
  const trees = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * Math.PI * 2;
        const r = 6.5 + (i % 3) * 1.4;
        return [Math.cos(angle) * r, 0, Math.sin(angle) * r] as [number, number, number];
      }),
    [],
  );

  return (
    <Canvas
      shadows
      dpr={isTouchDevice() ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 1.9, 4.2], fov: 48 }}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        background: '#1b2a4a',
      }}
    >
      <fog attach="fog" args={['#1b2a4a', 8, 22]} />
      <ambientLight intensity={0.45} color="#93c5fd" />
      <directionalLight position={[4, 8, 5]} intensity={1.1} color="#e0f2fe" castShadow />
      <Stars radius={35} depth={15} count={600} factor={2.5} saturation={0} fade />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#dbeafe" roughness={0.95} />
      </mesh>

      <ExampleSnowman />
      <Snowfall tint="#dbeafe" />

      {trees.map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]}>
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
        </group>
      ))}

      <RotatingCamera />
      <PixelRenderer />
    </Canvas>
  );
}
