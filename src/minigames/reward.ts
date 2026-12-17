import { DECORATION_CATALOG, RARITY_LABELS } from '../data/decorations';
import type { InventoryItem, MinigameId, Rarity } from '../types';

export interface RarityWeights {
  common: number;
  rare: number;
  legendary: number;
}

export interface ScoreTierConfig {
  minScore: number;
  maxScore: number;
  weights: RarityWeights;
}

/**
 * 점수 구간별 등급 확률 설정 (합계 100)
 */
export const REWARD_PROBABILITY_CONFIG: ScoreTierConfig[] = [
  { minScore: 0, maxScore: 39, weights: { common: 80, rare: 18, legendary: 2 } },
  { minScore: 40, maxScore: 69, weights: { common: 45, rare: 45, legendary: 10 } },
  { minScore: 70, maxScore: 89, weights: { common: 15, rare: 55, legendary: 30 } },
  { minScore: 90, maxScore: 100, weights: { common: 10, rare: 55, legendary: 35 } }, // +5%p 전설
];

/**
 * 점수 구간별 보상 개수 설정
 */
export const REWARD_COUNT_CONFIG = [
  { minScore: 0, maxScore: 39, count: 1 },
  { minScore: 40, maxScore: 69, count: 2 },
  { minScore: 70, maxScore: 89, count: 3 },
  { minScore: 90, maxScore: 100, count: 4 },
] as const;

export function clampScore(score: number): number {
  return Math.min(100, Math.max(0, score));
}

export function getRewardCount(score: number): number {
  const s = clampScore(score);
  const tier =
    REWARD_COUNT_CONFIG.find((t) => s >= t.minScore && s <= t.maxScore) ??
    REWARD_COUNT_CONFIG[0];
  return tier.count;
}

export function getWeightsForScore(score: number): RarityWeights {
  const s = clampScore(score);
  const tier =
    REWARD_PROBABILITY_CONFIG.find((t) => s >= t.minScore && s <= t.maxScore) ??
    REWARD_PROBABILITY_CONFIG[0];
  return tier.weights;
}

export function rollRarity(
  score: number,
  rng: () => number = Math.random,
): Rarity {
  const weights = getWeightsForScore(score);
  const total = weights.common + weights.rare + weights.legendary;
  const roll = rng() * total;

  if (roll < weights.common) return 'common';
  if (roll < weights.common + weights.rare) return 'rare';
  return 'legendary';
}

export interface MinigameRewardResult {
  item: InventoryItem;
  label: string;
  rarity?: Rarity;
  isSnowball: boolean;
}

const RARITY_RANK: Record<Rarity, number> = {
  common: 0,
  rare: 1,
  legendary: 2,
};

/**
 * 미니게임 ID와 정규화된 점수(0~100)를 받아 보상 배열을 생성한다.
 * - 눈 굴리기: 눈덩이 1개
 * - 당근 뽑기 / 장식 캐치: 점수 구간별 1~4개, 70점 이상 시 희귀 이상 최소 1개 보장
 */
export function generateMinigameRewards(
  minigameId: MinigameId,
  score: number,
  rng: () => number = Math.random,
): MinigameRewardResult[] {
  const normalizedScore = clampScore(score);

  if (minigameId === 'snowball-roll') {
    const size = normalizedScore >= 70 ? 0.8 : normalizedScore >= 40 ? 0.5 : 0.3;
    return [
      {
        item: { kind: 'snowball', size, count: 1 },
        label: `${Math.round(size * 100)}cm 눈덩이`,
        isSnowball: true,
      },
    ];
  }

  const poolName = minigameId === 'carrot-pull' ? 'carrot' : 'catch';
  const poolItems = DECORATION_CATALOG.filter((d) => d.pool === poolName);
  const count = getRewardCount(normalizedScore);

  const pickedTypeIds = new Set<string>();

  const pickByRarity = (rarity: Rarity): MinigameRewardResult => {
    const remainingPool = poolItems.filter((d) => !pickedTypeIds.has(d.typeId));
    const available = remainingPool.length > 0 ? remainingPool : poolItems;
    const candidates = available.filter((d) => d.rarity === rarity);
    const chosenPool = candidates.length > 0 ? candidates : available;
    const chosen = chosenPool[Math.floor(rng() * chosenPool.length)];
    pickedTypeIds.add(chosen.typeId);
    const countForItem = chosen.typeId === 'stone-button' ? 3 : 1;
    return {
      item: {
        kind: 'decoration',
        typeId: chosen.typeId,
        rarity: chosen.rarity,
        count: countForItem,
      },
      label:
        countForItem > 1
          ? `${chosen.name} x${countForItem} (${RARITY_LABELS[chosen.rarity]})`
          : `${chosen.name} (${RARITY_LABELS[chosen.rarity]})`,
      rarity: chosen.rarity,
      isSnowball: false,
    };
  };

  const results: MinigameRewardResult[] = [];
  for (let i = 0; i < count; i++) {
    results.push(pickByRarity(rollRarity(normalizedScore, rng)));
  }

  // 70점 이상 보장 규칙: 최소 1개는 희귀 이상
  if (
    normalizedScore >= 70 &&
    !results.some((r) => r.rarity === 'rare' || r.rarity === 'legendary')
  ) {
    const last = results[results.length - 1];
    if (last.item.kind === 'decoration') {
      pickedTypeIds.delete(last.item.typeId);
    }
    const guaranteedRarity: Rarity = rng() < 0.35 ? 'legendary' : 'rare';
    results[results.length - 1] = pickByRarity(guaranteedRarity);
  }

  // 등급 낮은 것부터 공개되도록 정렬
  return results.sort(
    (a, b) => RARITY_RANK[a.rarity ?? 'common'] - RARITY_RANK[b.rarity ?? 'common'],
  );
}

export function generateMinigameReward(
  minigameId: MinigameId,
  score: number,
  rng: () => number = Math.random,
): MinigameRewardResult {
  return generateMinigameRewards(minigameId, score, rng)[0];
}
