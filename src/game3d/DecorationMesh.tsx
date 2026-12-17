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
      case 'master-sword':
        return (
          <group>
            {/* 검날 */}
            <mesh position={[0, 0.22, 0]} castShadow>
              <boxGeometry args={[0.028, 0.28, 0.008]} />
              <meshStandardMaterial color="#bae6fd" metalness={0.75} roughness={0.2} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 검끝 */}
            <mesh position={[0, 0.375, 0]} castShadow>
              <coneGeometry args={[0.016, 0.035, 4]} />
              <meshStandardMaterial color="#e0f2fe" metalness={0.8} roughness={0.15} />
            </mesh>
            {/* 날개형 크로스가드 */}
            <mesh position={[0, 0.075, 0]} castShadow>
              <boxGeometry args={[0.11, 0.024, 0.022]} />
              <meshStandardMaterial color="#312e81" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[-0.055, 0.09, 0]} rotation={[0, 0, 0.5]} castShadow>
              <boxGeometry args={[0.045, 0.016, 0.018]} />
              <meshStandardMaterial color="#312e81" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0.055, 0.09, 0]} rotation={[0, 0, -0.5]} castShadow>
              <boxGeometry args={[0.045, 0.016, 0.018]} />
              <meshStandardMaterial color="#312e81" metalness={0.6} roughness={0.3} />
            </mesh>
            {/* 중앙 보석 */}
            <mesh position={[0, 0.075, 0.013]} castShadow>
              <octahedronGeometry args={[0.012]} />
              <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.4} />
            </mesh>
            {/* 손잡이 & 폼멜 */}
            <mesh position={[0, 0.03, 0]} castShadow>
              <cylinderGeometry args={[0.01, 0.01, 0.075, 8]} />
              <meshStandardMaterial color="#1e3a8a" roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.01, 0]} castShadow>
              <sphereGeometry args={[0.014, 8, 8]} />
              <meshStandardMaterial color="#312e81" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        );
      case 'sprout':
        return (
          <group>
            {/* 흙 언덕 */}
            <mesh position={[0, 0.012, 0]} castShadow>
              <sphereGeometry args={[0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#92400e" roughness={0.9} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 줄기 */}
            <mesh position={[0, 0.05, 0]} castShadow>
              <cylinderGeometry args={[0.007, 0.009, 0.06, 8]} />
              <meshStandardMaterial color="#65a30d" roughness={0.7} />
            </mesh>
            {/* 왼쪽 잎 */}
            <mesh position={[-0.028, 0.082, 0]} rotation={[0, 0, 0.6]} scale={[1.3, 0.7, 0.4]} castShadow>
              <sphereGeometry args={[0.024, 10, 10]} />
              <meshStandardMaterial color="#84cc16" roughness={0.6} />
            </mesh>
            {/* 오른쪽 잎 */}
            <mesh position={[0.028, 0.088, 0]} rotation={[0, 0, -0.5]} scale={[1.3, 0.7, 0.4]} castShadow>
              <sphereGeometry args={[0.024, 10, 10]} />
              <meshStandardMaterial color="#a3e635" roughness={0.6} />
            </mesh>
          </group>
        );
      case 'black-silk-hat':
        return (
          <group>
            {/* 챙 */}
            <mesh position={[0, 0.01, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.13, 0.014, 24]} />
              <meshStandardMaterial color="#111827" roughness={0.45} metalness={0.2} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 리본 띠 */}
            <mesh position={[0, 0.028, 0]} castShadow>
              <cylinderGeometry args={[0.086, 0.086, 0.022, 24]} />
              <meshStandardMaterial color="#030712" roughness={0.7} />
            </mesh>
            {/* 모자 몸통 */}
            <mesh position={[0, 0.095, 0]} castShadow>
              <cylinderGeometry args={[0.092, 0.082, 0.13, 24]} />
              <meshStandardMaterial color="#1f2937" roughness={0.35} metalness={0.25} />
            </mesh>
          </group>
        );
      case 'teemo-hat':
        return (
          <group>
            {/* 초록 모자 본체 */}
            <mesh position={[0, 0.05, 0]} castShadow>
              <sphereGeometry args={[0.1, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
              <meshStandardMaterial color="#4d7c0f" roughness={0.85} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 챙 */}
            <mesh position={[0, 0.015, 0]} castShadow>
              <cylinderGeometry args={[0.125, 0.13, 0.02, 20]} />
              <meshStandardMaterial color="#65a30d" roughness={0.85} />
            </mesh>
            {/* 고글 프레임 */}
            <mesh position={[-0.036, 0.055, 0.088]} castShadow>
              <boxGeometry args={[0.044, 0.036, 0.022]} />
              <meshStandardMaterial color="#dc2626" roughness={0.5} />
            </mesh>
            <mesh position={[0.036, 0.055, 0.088]} castShadow>
              <boxGeometry args={[0.044, 0.036, 0.022]} />
              <meshStandardMaterial color="#dc2626" roughness={0.5} />
            </mesh>
            {/* 고글 렌즈 */}
            <mesh position={[-0.036, 0.055, 0.099]} castShadow>
              <boxGeometry args={[0.028, 0.022, 0.006]} />
              <meshStandardMaterial color="#38bdf8" roughness={0.2} metalness={0.3} />
            </mesh>
            <mesh position={[0.036, 0.055, 0.099]} castShadow>
              <boxGeometry args={[0.028, 0.022, 0.006]} />
              <meshStandardMaterial color="#38bdf8" roughness={0.2} metalness={0.3} />
            </mesh>
            {/* 양쪽 귀 */}
            <mesh position={[-0.085, 0.1, 0]} rotation={[0, 0, 0.5]} castShadow>
              <coneGeometry args={[0.026, 0.05, 4]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.8} />
            </mesh>
            <mesh position={[0.085, 0.1, 0]} rotation={[0, 0, -0.5]} castShadow>
              <coneGeometry args={[0.026, 0.05, 4]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.8} />
            </mesh>
          </group>
        );
      case 'neon-alien-glasses':
        return (
          <group rotation={[-Math.PI / 2, 0, 0]}>
            {/* 왼쪽 큰 외계인 눈 */}
            <mesh position={[-0.042, 0.025, 0.01]} rotation={[0, 0, 0.38]} scale={[0.85, 1.4, 0.4]} castShadow>
              <sphereGeometry args={[0.032, 14, 14]} />
              <meshStandardMaterial color="#65a30d" emissive="#84cc16" emissiveIntensity={0.35} roughness={0.3} />
            </mesh>
            <mesh position={[-0.042, 0.025, 0.018]} rotation={[0, 0, 0.38]} scale={[0.68, 1.15, 0.3]} castShadow>
              <sphereGeometry args={[0.028, 14, 14]} />
              <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.7} />
            </mesh>
            {/* 오른쪽 큰 외계인 눈 */}
            <mesh position={[0.042, 0.025, 0.01]} rotation={[0, 0, -0.38]} scale={[0.85, 1.4, 0.4]} castShadow>
              <sphereGeometry args={[0.032, 14, 14]} />
              <meshStandardMaterial color="#65a30d" emissive="#84cc16" emissiveIntensity={0.35} roughness={0.3} />
            </mesh>
            <mesh position={[0.042, 0.025, 0.018]} rotation={[0, 0, -0.38]} scale={[0.68, 1.15, 0.3]} castShadow>
              <sphereGeometry args={[0.028, 14, 14]} />
              <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.7} />
            </mesh>
            {/* 브릿지 */}
            <mesh position={[0, 0.01, 0.012]} castShadow>
              <boxGeometry args={[0.03, 0.014, 0.014]} />
              <meshStandardMaterial color="#84cc16" />
            </mesh>
          </group>
        );
      case 'aviator-sunglasses':
        return (
          <group rotation={[-Math.PI / 2, 0, 0]}>
            {/* 왼쪽 렌즈 */}
            <mesh position={[-0.036, 0.014, 0.01]} scale={[1.15, 1.0, 0.3]} castShadow>
              <sphereGeometry args={[0.026, 14, 14]} />
              <meshStandardMaterial color="#27272a" roughness={0.15} metalness={0.6} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 오른쪽 렌즈 */}
            <mesh position={[0.036, 0.014, 0.01]} scale={[1.15, 1.0, 0.3]} castShadow>
              <sphereGeometry args={[0.026, 14, 14]} />
              <meshStandardMaterial color="#27272a" roughness={0.15} metalness={0.6} />
            </mesh>
            {/* 상단 메탈 바 */}
            <mesh position={[0, 0.034, 0.01]} castShadow>
              <boxGeometry args={[0.095, 0.005, 0.006]} />
              <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* 브릿지 */}
            <mesh position={[0, 0.02, 0.01]} castShadow>
              <boxGeometry args={[0.024, 0.005, 0.006]} />
              <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        );
      case 'red-button':
        return (
          <group>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.034, 0.034, 0.012, 20]} />
              <meshStandardMaterial color="#dc2626" roughness={0.35} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            <mesh position={[0, 0, 0.007]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.004, 16]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.4} />
            </mesh>
          </group>
        );
      case 'light-bulb':
        return (
          <group>
            {/* 소켓 */}
            <mesh position={[0, 0.02, 0]} castShadow>
              <cylinderGeometry args={[0.02, 0.016, 0.035, 14]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
            </mesh>
            {/* 유리 전구 */}
            <mesh position={[0, 0.07, 0]} castShadow>
              <sphereGeometry args={[0.042, 16, 16]} />
              <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.65} roughness={0.15} />
            </mesh>
          </group>
        );
      case 'folding-shovel':
        return (
          <group>
            {/* D자 손잡이 */}
            <mesh position={[0, 0.02, 0]} castShadow>
              <boxGeometry args={[0.06, 0.016, 0.016]} />
              <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* 자루 */}
            <mesh position={[0, 0.09, 0]} castShadow>
              <cylinderGeometry args={[0.01, 0.01, 0.13, 8]} />
              <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.4} />
            </mesh>
            {/* 삽날 */}
            <mesh position={[0, 0.19, 0]} castShadow>
              <boxGeometry args={[0.075, 0.09, 0.01]} />
              <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.35} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
          </group>
        );
      case 'combat-helmet':
        return (
          <group>
            {/* 헬멧 돔 */}
            <mesh position={[0, 0.045, 0]} castShadow>
              <sphereGeometry args={[0.11, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
              <meshStandardMaterial color="#4d5d3b" roughness={0.85} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 위장 밴드 */}
            <mesh position={[0, 0.055, 0]} castShadow>
              <cylinderGeometry args={[0.108, 0.112, 0.022, 18]} />
              <meshStandardMaterial color="#3f4a2e" roughness={0.9} />
            </mesh>
            {/* 턱끈 */}
            <mesh position={[0, 0.01, 0.02]} castShadow>
              <torusGeometry args={[0.075, 0.008, 6, 16, Math.PI]} />
              <meshStandardMaterial color="#365314" roughness={0.8} />
            </mesh>
          </group>
        );
      case 'candy-cane':
        return (
          <group>
            {/* 직선 막대 */}
            <mesh position={[0, 0.1, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.012, 0.2, 12]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 빨간 줄무늬 링 */}
            <mesh position={[0, 0.04, 0]} rotation={[0.3, 0, 0]} castShadow>
              <cylinderGeometry args={[0.013, 0.013, 0.025, 12]} />
              <meshStandardMaterial color="#dc2626" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.1, 0]} rotation={[0.3, 0, 0]} castShadow>
              <cylinderGeometry args={[0.013, 0.013, 0.025, 12]} />
              <meshStandardMaterial color="#dc2626" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.16, 0]} rotation={[0.3, 0, 0]} castShadow>
              <cylinderGeometry args={[0.013, 0.013, 0.025, 12]} />
              <meshStandardMaterial color="#dc2626" roughness={0.3} />
            </mesh>
            {/* 구부러진 손잡이 */}
            <mesh position={[0.028, 0.2, 0]} castShadow>
              <torusGeometry args={[0.028, 0.012, 10, 16, Math.PI]} />
              <meshStandardMaterial color="#dc2626" roughness={0.3} />
            </mesh>
          </group>
        );
      case 'brown-beard':
        return (
          <group rotation={[-Math.PI / 2, 0, 0]}>
            {/* 콧수염 왼쪽 */}
            <mesh position={[-0.026, 0.018, 0.012]} rotation={[0, 0, 0.25]} scale={[1.4, 0.65, 0.7]} castShadow>
              <sphereGeometry args={[0.02, 10, 10]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.95} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 콧수염 오른쪽 */}
            <mesh position={[0.026, 0.018, 0.012]} rotation={[0, 0, -0.25]} scale={[1.4, 0.65, 0.7]} castShadow>
              <sphereGeometry args={[0.02, 10, 10]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.95} />
            </mesh>
            {/* 턱수염 본체 */}
            <mesh position={[0, -0.022, 0.008]} scale={[1.1, 1.35, 0.65]} castShadow>
              <coneGeometry args={[0.042, 0.075, 12]} />
              <meshStandardMaterial color="#451a03" roughness={0.95} />
            </mesh>
          </group>
        );
      case 'santa-hat':
        return (
          <group>
            {/* 하얀 털 테두리 */}
            <mesh position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.095, 0.022, 10, 20]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.95} />
            </mesh>
            {/* 빨간 원뿔 본체 */}
            <mesh position={[0, 0.09, 0]} rotation={[0, 0, 0.12]} castShadow>
              <coneGeometry args={[0.09, 0.16, 18]} />
              <meshStandardMaterial color="#dc2626" roughness={0.85} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 끝단 방울 */}
            <mesh position={[-0.02, 0.17, 0]} castShadow>
              <sphereGeometry args={[0.024, 12, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} />
            </mesh>
          </group>
        );
      case 'rudolph-antlers':
        return (
          <group>
            {/* 둥근 펠트 질감의 루돌프 뿔 */}
            <mesh position={[0, 0.06, 0]} castShadow>
              <capsuleGeometry args={[0.014, 0.1, 6, 12]} />
              <meshStandardMaterial color="#78350f" roughness={0.95} emissive={emissiveColor} emissiveIntensity={emissiveIntensity} />
            </mesh>
            {/* 아래쪽 왼쪽 가지 */}
            <mesh position={[-0.025, 0.045, 0]} rotation={[0, 0, 0.8]} castShadow>
              <capsuleGeometry args={[0.012, 0.035, 6, 10]} />
              <meshStandardMaterial color="#78350f" roughness={0.95} />
            </mesh>
            {/* 위쪽 왼쪽 가지 */}
            <mesh position={[-0.022, 0.085, 0]} rotation={[0, 0, 0.65]} castShadow>
              <capsuleGeometry args={[0.011, 0.03, 6, 10]} />
              <meshStandardMaterial color="#78350f" roughness={0.95} />
            </mesh>
            {/* 오른쪽 가지 */}
            <mesh position={[0.022, 0.065, 0]} rotation={[0, 0, -0.7]} castShadow>
              <capsuleGeometry args={[0.011, 0.032, 6, 10]} />
              <meshStandardMaterial color="#78350f" roughness={0.95} />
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
