import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { isTouchDevice } from '../../utils/responsive';

const SNOW_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uWindX;
  uniform vec3 uCamPos;
  uniform float uBoxSize;
  uniform float uBoxHeight;

  attribute float aSpeed;
  attribute float aPhase;
  attribute float aAmp;
  attribute float aFreq;
  attribute float aSize;
  attribute float aTone;

  varying float vTone;
  varying float vAlpha;

  void main() {
    vTone = aTone;

    // 1) 끊임없는 수직 루프
    float y = mod(position.y - uTime * aSpeed, uBoxHeight);

    // 2) 주기가 다른 sin 2개 합성 + 바람
    float swayX = (sin(uTime * aFreq + aPhase) + 0.5 * sin(uTime * aFreq * 1.73 + aPhase * 2.1)) * aAmp;
    float swayZ = cos(uTime * aFreq * 0.85 + aPhase * 1.3) * aAmp * 0.7;

    float x = mod(position.x + swayX + uTime * uWindX - uCamPos.x + uBoxSize * 0.5, uBoxSize) - uBoxSize * 0.5 + uCamPos.x;
    float z = mod(position.z + swayZ - uCamPos.z + uBoxSize * 0.5, uBoxSize) - uBoxSize * 0.5 + uCamPos.z;

    vAlpha = smoothstep(0.0, 0.8, y);

    vec4 mvPosition = modelViewMatrix * vec4(x, y, z, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aSize;
  }
`;

const SNOW_FRAGMENT_SHADER = `
  uniform vec3 uColor;
  varying float vTone;
  varying float vAlpha;

  void main() {
    vec3 col = mix(uColor * 0.88, vec3(1.0), vTone);
    gl_FragColor = vec4(col, vAlpha);
  }
`;

interface SnowfallProps {
  tint?: string;
  count?: number;
}

export function Snowfall({ tint = '#ffffff', count }: SnowfallProps) {
  const particleCount = useMemo(
    () => count ?? (isTouchDevice() ? 500 : 1500),
    [count],
  );

  const boxSize = 22;
  const boxHeight = 11;

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const amps = new Float32Array(particleCount);
    const freqs = new Float32Array(particleCount);
    const sizes = new Float32Array(particleCount);
    const tones = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * boxSize;
      positions[i * 3 + 1] = Math.random() * boxHeight;
      positions[i * 3 + 2] = (Math.random() - 0.5) * boxSize;

      const layer = i % 3; // 0: 가까움, 1: 중간, 2: 멈
      speeds[i] = layer === 0 ? 1.3 + Math.random() * 0.5 : layer === 1 ? 0.9 + Math.random() * 0.4 : 0.55 + Math.random() * 0.3;
      phases[i] = Math.random() * Math.PI * 2;
      amps[i] = 0.15 + Math.random() * 0.35;
      freqs[i] = 0.8 + Math.random() * 1.2;
      sizes[i] = layer === 0 ? 3.0 : layer === 1 ? 2.0 : 1.0;
      tones[i] = Math.random();
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aAmp', new THREE.BufferAttribute(amps, 1));
    geo.setAttribute('aFreq', new THREE.BufferAttribute(freqs, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aTone', new THREE.BufferAttribute(tones, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: SNOW_VERTEX_SHADER,
      fragmentShader: SNOW_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uWindX: { value: 0.25 },
        uCamPos: { value: new THREE.Vector3() },
        uBoxSize: { value: boxSize },
        uBoxHeight: { value: boxHeight },
        uColor: { value: new THREE.Color(tint) },
      },
      transparent: true,
      depthWrite: false,
    });

    return { geometry: geo, material: mat };
  }, [particleCount]);

  const timeRef = useRef(0);
  const { camera } = useThree();

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    timeRef.current += dt;
    material.uniforms.uTime.value = timeRef.current;
    material.uniforms.uCamPos.value.copy(camera.position);
    // 8~15초 주기의 부드러운 돌풍
    const gust = Math.max(0, Math.sin(timeRef.current * 0.55)) * 0.65;
    material.uniforms.uWindX.value = 0.22 + gust;
    material.uniforms.uColor.value.set(tint);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
