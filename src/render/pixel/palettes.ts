import * as THREE from 'three';

export interface PixelPalette {
  id: string;
  name: string;
  colors: string[];
}

const RESERVED_GLOW_COLORS = ['#22c55e', '#ef4444'];

export const PIXEL_PALETTES: Record<string, PixelPalette> = {
  snowy_hd: {
    id: 'snowy_hd',
    name: 'HD 설원',
    colors: [
      // 눈 5단계 (라벤더 그림자 -> 하늘색 -> 흰색 -> 연노랑 하이라이트)
      '#5b6599', '#8fa8d6', '#cfe6ff', '#f4f8ff', '#fffdf0',
      // 하늘 5단계
      '#1b2a4a', '#3a5a8c', '#5ab4ff', '#93c5fd', '#dbeafe',
      // 소나무 5단계 (남청록 -> 초록 -> 연두)
      '#0f292e', '#14532d', '#166534', '#228b22', '#84cc16',
      // 나무/바위 5단계 (보라 갈색 -> 갈색 -> 베이지)
      '#3b2330', '#5c3a21', '#78350f', '#a16207', '#d6c3a5',
      // 당근 5단계 (적갈색 -> 주황 -> 살구)
      '#7c2d12', '#c2410c', '#f97316', '#fb923c', '#fed7aa',
      // 빨강/파랑/금색 장식 램프
      '#7f1d1d', '#b91c1c', '#ef4444', '#fca5a5',
      '#1e3a8a', '#2563eb', '#3b82f6', '#60a5fa',
      '#854d0e', '#ca8a04', '#eab308', '#fde047',
      // 중립 바위/어둠
      '#0f172a', '#334155', '#64748b', '#94a3b8', '#cbd5e1',
      ...RESERVED_GLOW_COLORS,
    ],
  },
  dawn_hd: {
    id: 'dawn_hd',
    name: 'HD 아침',
    colors: [
      '#635985', '#9ba4d4', '#dbeafe', '#fef3c7', '#fffbeb',
      '#3b4d7a', '#60a5fa', '#bae6fd', '#fde68a',
      '#0f292e', '#14532d', '#166534', '#4d7c0f', '#a3e635',
      '#3b2330', '#78350f', '#92400e', '#d6c3a5',
      '#9a3412', '#f97316', '#fdba74', '#b91c1c', '#2563eb', '#eab308',
      '#0f172a', '#475569', '#94a3b8',
      ...RESERVED_GLOW_COLORS,
    ],
  },
  dusk_hd: {
    id: 'dusk_hd',
    name: 'HD 노을',
    colors: [
      '#3b2d5e', '#6d4c7d', '#f9a8d4', '#fed7aa', '#fff7ed',
      '#1e1b4b', '#7c2d12', '#ea580c', '#fb923c', '#fdba74',
      '#0f292e', '#14532d', '#166534', '#65a30d',
      '#3b2330', '#78350f', '#92400e', '#d6c3a5',
      '#991b1b', '#ef4444', '#1e3a8a', '#ca8a04', '#fde047',
      '#0f172a', '#475569',
      ...RESERVED_GLOW_COLORS,
    ],
  },
  night_hd: {
    id: 'night_hd',
    name: 'HD 밤',
    colors: [
      '#0f172a', '#1e293b', '#334155', '#93c5fd', '#e2e8f0',
      '#1e3a8a', '#2563eb', '#60a5fa',
      '#064e3b', '#14532d', '#166534',
      '#291d24', '#451a03', '#78350f',
      '#9a3412', '#f97316', '#b91c1c', '#eab308', '#fde047',
      ...RESERVED_GLOW_COLORS,
    ],
  },
};

const PALETTE_TEX_CACHE = new Map<string, THREE.DataTexture>();

export function getPaletteTexture(paletteId: string): {
  texture: THREE.DataTexture;
  size: number;
} {
  const palette = PIXEL_PALETTES[paletteId] ?? PIXEL_PALETTES.snowy_hd;
  const cached = PALETTE_TEX_CACHE.get(palette.id);
  if (cached) return { texture: cached, size: palette.colors.length };

  const n = palette.colors.length;
  const data = new Uint8Array(n * 4);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    c.set(palette.colors[i]);
    data[i * 4] = Math.round(c.r * 255);
    data[i * 4 + 1] = Math.round(c.g * 255);
    data[i * 4 + 2] = Math.round(c.b * 255);
    data[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  PALETTE_TEX_CACHE.set(palette.id, tex);
  return { texture: tex, size: n };
}
