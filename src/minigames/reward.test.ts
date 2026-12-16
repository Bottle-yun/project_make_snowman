import { describe, expect, it } from 'vitest';
import { DECORATION_CATALOG } from '../data/decorations';
import {
  generateMinigameRewards,
  getRewardCount,
  rollRarity,
} from './reward';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Minigame reward system', () => {
  it('점수 구간별 지급 개수가 정확하다 (39/40/69/70/89/90/100)', () => {
    expect(getRewardCount(39)).toBe(1);
    expect(getRewardCount(40)).toBe(2);
    expect(getRewardCount(69)).toBe(2);
    expect(getRewardCount(70)).toBe(3);
    expect(getRewardCount(89)).toBe(3);
    expect(getRewardCount(90)).toBe(4);
    expect(getRewardCount(100)).toBe(4);
  });

  it('70점 이상에서 1만 회 반복 시 희귀 이상이 0개인 경우가 없다', () => {
    const rng = createSeededRng(12345);
    let missingRareCount = 0;
    for (let i = 0; i < 10000; i++) {
      const rewards = generateMinigameRewards('carrot-pull', 70 + (i % 31), rng);
      const hasRareOrAbove = rewards.some(
        (r) => r.rarity === 'rare' || r.rarity === 'legendary',
      );
      if (!hasRareOrAbove) missingRareCount++;
    }
    expect(missingRareCount).toBe(0);
  });

  it('당근 뽑기와 장식 캐치는 각각 자기 풀 외의 아이템을 지급하지 않는다', () => {
    const rng = createSeededRng(42);
    const carrotIds = new Set(
      DECORATION_CATALOG.filter((d) => d.pool === 'carrot').map((d) => d.typeId),
    );
    const catchIds = new Set(
      DECORATION_CATALOG.filter((d) => d.pool === 'catch').map((d) => d.typeId),
    );

    for (let i = 0; i < 100; i++) {
      for (const r of generateMinigameRewards('carrot-pull', i, rng)) {
        if (r.item.kind === 'decoration') {
          expect(carrotIds.has(r.item.typeId)).toBe(true);
        }
      }
      for (const r of generateMinigameRewards('forest-catch', i, rng)) {
        if (r.item.kind === 'decoration') {
          expect(catchIds.has(r.item.typeId)).toBe(true);
        }
      }
    }
  });

  it('눈 굴리기는 점수와 무관하게 눈덩이 1개만 반환한다', () => {
    const rewards = generateMinigameRewards('snowball-roll', 100);
    expect(rewards).toHaveLength(1);
    expect(rewards[0].isSnowball).toBe(true);
    expect(rewards[0].item.kind).toBe('snowball');
  });

  it('rollRarity 확률 분포가 설정값에 근사한다', () => {
    const rng = createSeededRng(101);
    const counts = { common: 0, rare: 0, legendary: 0 };
    for (let i = 0; i < 3000; i++) counts[rollRarity(20, rng)]++;
    expect(counts.common / 3000).toBeGreaterThan(0.75);
  });
});
