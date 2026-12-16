import * as THREE from 'three';

export type PixelTextureKind =
  | 'snow'
  | 'pine'
  | 'bark'
  | 'rock'
  | 'carrot'
  | 'scarf'
  | 'beanie';

const TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();

export function configurePixelTexture(
  tex: THREE.CanvasTexture,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 1;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

const PALETTES: Record<PixelTextureKind, string[]> = {
  snow: ['#ffffff', '#f4f8ff', '#e6f0ff'],
  pine: ['#14532d', '#166534', '#15803d'],
  bark: ['#78350f', '#92400e', '#451a03'],
  rock: ['#64748b', '#94a3b8', '#475569'],
  carrot: ['#f97316', '#ea580c', '#fb923c'],
  scarf: ['#b91c1c', '#f8fafc', '#991b1b'],
  beanie: ['#2563eb', '#1d4ed8', '#f8fafc'],
};

/**
 * 32x32 프로시저럴 픽셀 텍스처 생성 (월드 1m당 32텍셀 기준)
 */
export function getPixelTexture(
  kind: PixelTextureKind,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cacheKey = `${kind}:${repeatX}:${repeatY}`;
  const cached = TEXTURE_CACHE.get(cacheKey);
  if (cached) return cached;

  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const colors = PALETTES[kind];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let idx = 0;
      if (kind === 'scarf') {
        idx = (Math.floor(x / 6) + Math.floor(y / 6)) % 2 === 0 ? 0 : 1;
      } else if (kind === 'beanie') {
        idx = Math.floor(y / 5) % 2 === 0 ? 0 : 2;
      } else if (kind === 'bark') {
        idx = (x + (y % 4)) % 3;
      } else if (kind === 'snow') {
        const hash = (x * 41 + y * 23) % 29;
        // 드문드문 반짝이는 하이라이트 픽셀(0) 배치
        idx = hash === 0 ? 0 : hash < 18 ? 1 : 2;
      } else {
        const hash = (x * 37 + y * 17) % 11;
        idx = hash < 6 ? 0 : hash < 9 ? 1 : 2;
      }
      ctx.fillStyle = colors[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  const tex = configurePixelTexture(new THREE.CanvasTexture(canvas), repeatX, repeatY);
  TEXTURE_CACHE.set(cacheKey, tex);
  return tex;
}
