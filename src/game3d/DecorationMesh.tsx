import { useMemo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { getPixelTexture } from '../render/pixel/loadPixelTexture';
import type { Vector3Tuple } from '../types';

interface DecorationMeshProps {
  typeId: string;
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  scale: number;
  emissiveColor?: string;
  emissiveIntensity?: number;
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void;
  onContextMenu?: (e: ThreeEvent<MouseEvent>) => void;
}

/**
 * 기본 도형 조합의 임시 장식 3D 모델 (추후 glTF/커스텀 모델로 교체 가능)
 */
export function DecorationMesh({
  typeId,
  position,
  rotation,
  scale,
  emissiveColor = '#000000',
  emissiveIntensity = 0,
  onPointerDown,
  onContextMenu,
}: DecorationMeshProps) {
  const carrotTex = useMemo(() => getPixelTexture('carrot'), []);
  const barkTex = useMemo(() => getPixelTexture('bark'), []);
  const scarfTex = useMemo(() => getPixelTexture('scarf', 2, 1), []);
  const beanieTex = useMemo(() => getPixelTexture('beanie'), []);

  const renderGeometry = () => {
    switch (typeId) {
      case 'carrot-nose':
        return (
          <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
            <coneGeometry args={[0.035, 0.16, 16]} />
            <meshStandardMaterial
              map={carrotTex}
              color="#ffffff"
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        );
      case 'rudolph-nose':
        return (
          <group>
            <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshStandardMaterial
                color="#ef4444"
                emissive={emissiveIntensity > 0 ? emissiveColor : '#ef4444'}
                emissiveIntensity={emissiveIntensity > 0 ? emissiveIntensity : 0.7}
              />
            </mesh>
            <pointLight position={[0, 0.08, 0.05]} color="#ef4444" intensity={0.8} distance={1.5} />
          </group>
        );
      case 'golden-carrot-nose':
        return (
          <group>
            <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
              <coneGeometry args={[0.04, 0.18, 16]} />
              <meshStandardMaterial
                color="#facc15"
                metalness={0.6}
                roughness={0.25}
                emissive={emissiveIntensity > 0 ? emissiveColor : '#facc15'}
                emissiveIntensity={emissiveIntensity > 0 ? emissiveIntensity : 0.65}
              />
            </mesh>
            <pointLight position={[0, 0.12, 0.05]} color="#fde047" intensity={0.9} distance={1.5} />
          </group>
        );
      case 'twig-arms':
        return (
          <group>
            <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.015, 0.022, 0.24, 10]} />
              <meshStandardMaterial
                map={barkTex}
                color="#ffffff"
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
            <mesh position={[0.03, 0.18, 0]} rotation={[0, 0, -0.6]} castShadow>
              <cylinderGeometry args={[0.008, 0.012, 0.09, 8]} />
              <meshStandardMaterial
                map={barkTex}
                color="#ffffff"
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
          </group>
        );
      case 'stone-button':
        return (
          <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.025, 16]} />
            <meshStandardMaterial
              color="#334155"
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        );
      case 'pom-beanie':
        return (
          <group>
            <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
              <sphereGeometry args={[0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial
                map={beanieTex}
                color="#ffffff"
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
            <mesh position={[0, 0.11, 0]} castShadow>
              <sphereGeometry args={[0.04, 12, 12]} />
              <meshStandardMaterial
                color="#f8fafc"
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
          </group>
        );
      case 'check-scarf':
        return (
          <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.11, 0.03, 12, 24]} />
            <meshStandardMaterial
              map={scarfTex}
              color="#ffffff"
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        );
      case 'crown-hat':
        return (
          <group>
            <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.12, 0.1, 0.11, 16]} />
              <meshStandardMaterial
                color="#eab308"
                metalness={0.65}
                roughness={0.25}
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
            {/* 양쪽 손잡이 */}
            <mesh position={[-0.12, 0.04, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.025, 0.008, 8, 12, Math.PI]} />
              <meshStandardMaterial color="#ca8a04" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0.12, 0.04, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.025, 0.008, 8, 12, Math.PI]} />
              <meshStandardMaterial color="#ca8a04" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        );
      case 'star-wand':
        return (
          <group>
            <mesh position={[0, 0.11, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.012, 0.22, 10]} />
              <meshStandardMaterial
                color="#cbd5e1"
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
            <mesh position={[0, 0.23, 0]} castShadow>
              <octahedronGeometry args={[0.05, 0]} />
              <meshStandardMaterial
                color="#fde047"
                emissive={emissiveIntensity > 0 ? emissiveColor : '#facc15'}
                emissiveIntensity={emissiveIntensity > 0 ? emissiveIntensity : 0.4}
              />
            </mesh>
          </group>
        );
      case 'rudolph-antlers':
        return (
          <group>
            <mesh position={[-0.08, 0.1, 0]} rotation={[0, 0, 0.35]} castShadow>
              <cylinderGeometry args={[0.014, 0.018, 0.2, 8]} />
              <meshStandardMaterial map={barkTex} color="#ffffff" emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            <mesh position={[0.08, 0.1, 0]} rotation={[0, 0, -0.35]} castShadow>
              <cylinderGeometry args={[0.014, 0.018, 0.2, 8]} />
              <meshStandardMaterial map={barkTex} color="#ffffff" emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
          </group>
        );
      case 'alien-glasses':
        return (
          <group>
            <mesh position={[-0.055, 0.02, 0]} castShadow>
              <boxGeometry args={[0.08, 0.045, 0.02]} />
              <meshStandardMaterial
                color="#22c55e"
                emissive={emissiveIntensity > 0 ? emissiveColor : '#22c55e'}
                emissiveIntensity={emissiveIntensity > 0 ? emissiveIntensity : 0.4}
              />
            </mesh>
            <mesh position={[0.055, 0.02, 0]} castShadow>
              <boxGeometry args={[0.08, 0.045, 0.02]} />
              <meshStandardMaterial
                color="#22c55e"
                emissive={emissiveIntensity > 0 ? emissiveColor : '#22c55e'}
                emissiveIntensity={emissiveIntensity > 0 ? emissiveIntensity : 0.4}
              />
            </mesh>
            <mesh position={[0, 0.02, 0]} castShadow>
              <boxGeometry args={[0.04, 0.014, 0.018]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
          </group>
        );
      default:
        return (
          <mesh position={[0, 0.05, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 0.08]} />
            <meshStandardMaterial
              color="#94a3b8"
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        );
    }
  };

  return (
    <group
      position={position}
      rotation={rotation}
      scale={[scale, scale, scale]}
      onPointerDown={onPointerDown}
      onContextMenu={onContextMenu}
    >
      {renderGeometry()}
    </group>
  );
}
