import type { DecorationCatalogEntry, Rarity } from '../types';

export const RARITY_LABELS: Record<Rarity, string> = {
  common: '일반',
  rare: '희귀',
  legendary: '전설',
};

export type AttachMode = 'surface' | 'upright' | 'wrap' | 'free';

export interface DecorationMeta extends DecorationCatalogEntry {
  rarity: Rarity;
  pool: 'carrot' | 'catch';
  attachMode: AttachMode;
  /** 충돌 검사용 기본 바운딩 반지름 (m, scale=1.0 기준) */
  baseRadius: number;
}

export const DECORATION_CATALOG: DecorationMeta[] = [
  // 당근 뽑기 풀
  {
    typeId: 'carrot-nose',
    name: '당근 코',
    category: 'nose',
    rarity: 'common',
    pool: 'carrot',
    attachMode: 'surface',
    defaultScale: 1.0,
    baseRadius: 0.04,
  },
  {
    typeId: 'rudolph-nose',
    name: '루돌프 코',
    category: 'nose',
    rarity: 'rare',
    pool: 'carrot',
    attachMode: 'surface',
    defaultScale: 1.0,
    baseRadius: 0.045,
  },
  {
    typeId: 'golden-carrot-nose',
    name: '황금 당근 코',
    category: 'nose',
    rarity: 'legendary',
    pool: 'carrot',
    attachMode: 'surface',
    defaultScale: 1.0,
    baseRadius: 0.045,
  },

  // 장식 캐치 풀
  {
    typeId: 'twig-arms',
    name: '나뭇가지 팔',
    category: 'arms',
    rarity: 'common',
    pool: 'catch',
    attachMode: 'surface',
    defaultScale: 1.0,
    baseRadius: 0.05,
  },
  {
    typeId: 'stone-button',
    name: '작은 돌 단추',
    category: 'accessory',
    rarity: 'common',
    pool: 'catch',
    attachMode: 'surface',
    defaultScale: 1.0,
    baseRadius: 0.025,
  },
  {
    typeId: 'pom-beanie',
    name: '털방울 비니',
    category: 'hat',
    rarity: 'rare',
    pool: 'catch',
    attachMode: 'upright',
    defaultScale: 1.0,
    baseRadius: 0.11,
  },
  {
    typeId: 'check-scarf',
    name: '체크 목도리',
    category: 'scarf',
    rarity: 'rare',
    pool: 'catch',
    attachMode: 'wrap',
    defaultScale: 1.0,
    baseRadius: 0.1,
  },
  {
    typeId: 'crown-hat',
    name: '양은냄비',
    category: 'hat',
    rarity: 'legendary',
    pool: 'catch',
    attachMode: 'upright',
    defaultScale: 1.0,
    baseRadius: 0.11,
  },
  {
    typeId: 'star-wand',
    name: '빛나는 별 지팡이',
    category: 'accessory',
    rarity: 'legendary',
    pool: 'catch',
    attachMode: 'surface',
    defaultScale: 1.0,
    baseRadius: 0.06,
  },
  {
    typeId: 'rudolph-antlers',
    name: '루돌프 뿔',
    category: 'hat',
    rarity: 'rare',
    pool: 'catch',
    attachMode: 'surface',
    defaultScale: 1.0,
    baseRadius: 0.08,
  },
  {
    typeId: 'alien-glasses',
    name: '외계인 안경',
    category: 'eyes',
    rarity: 'legendary',
    pool: 'catch',
    attachMode: 'surface',
    defaultScale: 1.0,
    baseRadius: 0.07,
  },
];

export function getDecorationMeta(typeId: string): DecorationMeta | undefined {
  return DECORATION_CATALOG.find((d) => d.typeId === typeId);
}
