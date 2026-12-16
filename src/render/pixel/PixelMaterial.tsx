import { useMemo } from 'react';
import * as THREE from 'three';
import { usePixelSettings } from './usePixelSettings';

const GRADIENT_CACHE = new Map<number, THREE.DataTexture>();

export function getToonGradientMap(steps: number): THREE.DataTexture {
  const clamped = Math.min(5, Math.max(2, Math.round(steps)));
  const cached = GRADIENT_CACHE.get(clamped);
  if (cached) return cached;

  const data = new Uint8Array(clamped * 4);
  for (let i = 0; i < clamped; i++) {
    // 가장 어두운 단계도 밝기 35% 이상 유지, 밝은 쪽에 단계 집중
    const t = i / (clamped - 1);
    const val = Math.round((0.36 + 0.64 * Math.pow(t, 0.85)) * 255);
    data[i * 4] = val;
    data[i * 4 + 1] = val;
    data[i * 4 + 2] = val;
    data[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(data, clamped, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  GRADIENT_CACHE.set(clamped, tex);
  return tex;
}

interface PixelMaterialProps {
  color?: string;
  map?: THREE.Texture | null;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}

export function PixelMaterial({
  color = '#ffffff',
  map = null,
  emissive = '#000000',
  emissiveIntensity = 0,
  transparent = false,
  opacity = 1,
}: PixelMaterialProps) {
  const enabled = usePixelSettings((s) => s.enabled);
  const toonSteps = usePixelSettings((s) => s.toonSteps);

  const gradientMap = useMemo(() => getToonGradientMap(toonSteps), [toonSteps]);

  if (enabled) {
    return (
      <meshToonMaterial
        color={color}
        map={map}
        gradientMap={gradientMap}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
        transparent={transparent}
        opacity={opacity}
      />
    );
  }

  return (
    <meshStandardMaterial
      color={color}
      map={map}
      roughness={0.92}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
      transparent={transparent}
      opacity={opacity}
    />
  );
}
