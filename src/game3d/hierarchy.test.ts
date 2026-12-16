import { describe, expect, it } from 'vitest';
import { getWorldPosition, moveSnowballSubtree, validateSupport } from './hierarchy';
import type { PlacedObject } from '../types';

describe('Snowman parent-child hierarchy', () => {
  const basePlaced: PlacedObject[] = [
    { kind: 'snowball', data: { id: 'sb1', size: 0.8, position: [0, 0.4, 0], parentId: null } },
    { kind: 'snowball', data: { id: 'sb2', size: 0.5, position: [0, 1.0, 0], parentId: 'sb1' } },
    { kind: 'snowball', data: { id: 'sb3', size: 0.3, position: [0, 1.38, 0], parentId: 'sb2' } },
    {
      kind: 'decoration',
      data: {
        id: 'd1',
        typeId: 'stone-button',
        rarity: 'common',
        position: [0, 0.4, 0.4],
        rotation: [0, 0, 0],
        scale: 1,
        parentSnowballId: 'sb1',
      },
    },
    {
      kind: 'decoration',
      data: {
        id: 'd2',
        typeId: 'check-scarf',
        rarity: 'rare',
        position: [0, 1.0, 0.25],
        rotation: [0, 0, 0],
        scale: 1,
        parentSnowballId: 'sb2',
      },
    },
    {
      kind: 'decoration',
      data: {
        id: 'd3',
        typeId: 'carrot-nose',
        rarity: 'common',
        position: [0, 1.38, 0.15],
        rotation: [0, 0, 0],
        scale: 1,
        parentSnowballId: 'sb3',
      },
    },
  ];

  it('맨 아래 눈덩이를 (2, 0, 1) 이동하면 모든 자식 눈덩이와 장식이 함께 이동한다', () => {
    const moved = moveSnowballSubtree('sb1', [2, 0.4, 1], null, basePlaced);

    expect(getWorldPosition('sb1', moved)).toEqual([2, 0.4, 1]);
    expect(getWorldPosition('sb2', moved)).toEqual([2, 1.0, 1]);
    expect(getWorldPosition('sb3', moved)).toEqual([2, 1.38, 1]);
    expect(getWorldPosition('d1', moved)).toEqual([2, 0.4, 1.4]);
    expect(getWorldPosition('d2', moved)).toEqual([2, 1.0, 1.25]);
    expect(getWorldPosition('d3', moved)).toEqual([2, 1.38, 1.15]);
  });

  it('가운데 눈덩이만 분리 이동하면 맨 위 눈덩이와 장식은 따라가고 맨 아래는 그대로다', () => {
    const moved = moveSnowballSubtree('sb2', [1.5, 0.25, 0], null, basePlaced);

    // 맨 아래는 그대로
    expect(getWorldPosition('sb1', moved)).toEqual([0, 0.4, 0]);
    expect(getWorldPosition('d1', moved)).toEqual([0, 0.4, 0.4]);

    // 가운데 + 위는 (1.5, -0.75, 0) 만큼 이동
    expect(getWorldPosition('sb2', moved)).toEqual([1.5, 0.25, 0]);
    expect(getWorldPosition('sb3', moved)?.[1]).toBeCloseTo(0.63);
    expect(getWorldPosition('d2', moved)).toEqual([1.5, 0.25, 0.25]);
    expect(getWorldPosition('d3', moved)?.[1]).toBeCloseTo(0.63);
  });

  it('validateSupport는 부모 없는 눈덩이를 지면에 스냅하고 고아 장식을 분리한다', () => {
    const withoutSb1 = basePlaced.filter((o) => o.data.id !== 'sb1');
    const { validObjects, orphanedDecorations } = validateSupport(withoutSb1);

    expect(orphanedDecorations.map((d) => d.data.id)).toEqual(['d1']);
    const sb2 = validObjects.find((o) => o.data.id === 'sb2');
    expect(sb2?.kind).toBe('snowball');
    if (sb2?.kind === 'snowball') {
      expect(sb2.data.parentId).toBeNull();
      expect(sb2.data.position[1]).toBeCloseTo(0.25);
    }
  });
});
