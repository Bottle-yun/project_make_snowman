import { describe, expect, it } from 'vitest';
import {
  createGroundSnowball,
  evaluateDecorationPlacement,
  evaluateSnowballPlacement,
  getRemovalSet,
} from './rules';
import type { Decoration, PlacedObject } from '../types';

describe('Snowball stacking & collision rules', () => {
  it('같은 크기의 눈덩이를 정가운데에 적층할 수 있다', () => {
    const bottom = createGroundSnowball('b1', 0.6, 0, 0);
    const top = createGroundSnowball('t1', 0.6, 0.5, 0);

    const result = evaluateSnowballPlacement(top, [0, 0], [bottom, top], bottom.id);
    expect(result.valid).toBe(true);
    expect(result.parentId).toBe(bottom.id);
    expect(result.position[0]).toBe(0);
    expect(result.position[2]).toBe(0);
    expect(result.position[1]).toBeGreaterThan(bottom.position[1]);
  });

  it('아래 눈덩이보다 큰 눈덩이는 올릴 수 없다', () => {
    const bottom = createGroundSnowball('b1', 0.5, 0, 0);
    const top = createGroundSnowball('t1', 0.8, 0.5, 0);

    const result = evaluateSnowballPlacement(top, [0, 0], [bottom, top], bottom.id);
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('too-large');
  });

  it('적층 각도 경계 테스트: 74도는 허용하고 76도는 불가하다', () => {
    const bottom = createGroundSnowball('b1', 1.0, 0, 0); // r = 0.5
    const top = createGroundSnowball('t1', 0.6, 1.5, 0); // r = 0.3, sumR = 0.8
    const sumR = 0.8;

    const allowed = evaluateSnowballPlacement(
      top,
      [sumR * Math.sin((74 * Math.PI) / 180), 0],
      [bottom, top],
      bottom.id,
    );
    expect(allowed.valid).toBe(true);

    const rejected = evaluateSnowballPlacement(
      top,
      [sumR * Math.sin((76 * Math.PI) / 180), 0],
      [bottom, top],
      bottom.id,
    );
    expect(rejected.valid).toBe(false);
    expect(rejected.reason).toBe('too-far-edge');
  });

  it('지면 배치 시 다른 눈덩이와 관통하면 불가하다', () => {
    const existing = createGroundSnowball('b1', 0.8, 0, 0); // r = 0.4
    const moving = createGroundSnowball('m1', 0.6, 2, 0); // r = 0.3

    // 거리 0.5 < 0.4 + 0.3 = 0.7 -> 관통
    const result = evaluateSnowballPlacement(moving, [0.5, 0], [existing, moving], null);
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('penetration');
  });
});

describe('Decoration placement & collision rules', () => {
  const baseDeco: Decoration = {
    id: 'd1',
    typeId: 'carrot-nose',
    rarity: 'common',
    position: [0, 0.5, 0.4],
    rotation: [0, 0, 0],
    scale: 1.0,
    parentSnowballId: 'sb1',
  };

  it('눈덩이 표면이 아닌 허공/지면에는 배치할 수 없다', () => {
    const res = evaluateDecorationPlacement(baseDeco, [0, 0, 0], null, []);
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('no-snowball');
  });

  it('장식끼리 겹치면 배치할 수 없다', () => {
    const other: Decoration = {
      ...baseDeco,
      id: 'd2',
      position: [0.05, 0.5, 0.4], // 거리 0.05 < 0.08 + 0.08
    };
    const res = evaluateDecorationPlacement(baseDeco, baseDeco.position, 'sb1', [
      baseDeco,
      other,
    ]);
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('decoration-collision');
  });

  it('충돌하지 않는 눈덩이 표면 위치에는 배치할 수 있다', () => {
    const other: Decoration = {
      ...baseDeco,
      id: 'd2',
      position: [0.3, 0.5, 0.4], // 거리 0.3 >= 0.16
    };
    const res = evaluateDecorationPlacement(baseDeco, baseDeco.position, 'sb1', [
      baseDeco,
      other,
    ]);
    expect(res.valid).toBe(true);
  });

  it('단추 두 개는 3cm 간격으로 붙일 수 있고, 1cm로 겹치면 막힌다', () => {
    const btn1: Decoration = {
      ...baseDeco,
      id: 'btn1',
      typeId: 'stone-button',
      position: [0, 0.5, 0.4],
    };
    const btn3cm: Decoration = {
      ...btn1,
      id: 'btn2',
      position: [0.03, 0.5, 0.4],
    };
    const btn1cm: Decoration = {
      ...btn1,
      id: 'btn3',
      position: [0.01, 0.5, 0.4],
    };
    expect(evaluateDecorationPlacement(btn3cm, btn3cm.position, 'sb1', [btn1, btn3cm]).valid).toBe(true);
    expect(evaluateDecorationPlacement(btn1cm, btn1cm.position, 'sb1', [btn1, btn1cm]).valid).toBe(false);
  });
});

describe('getRemovalSet (연쇄 제거)', () => {
  const placed: PlacedObject[] = [
    { kind: 'snowball', data: { id: 'sb1', size: 0.8, position: [0, 0.4, 0], parentId: null } },
    { kind: 'snowball', data: { id: 'sb2', size: 0.5, position: [0, 1.05, 0], parentId: 'sb1' } },
    { kind: 'snowball', data: { id: 'sb3', size: 0.3, position: [0, 1.45, 0], parentId: 'sb2' } },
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
        position: [0, 1.05, 0.25],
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
        position: [0, 1.45, 0.15],
        rotation: [0, 0, 0],
        scale: 1,
        parentSnowballId: 'sb3',
      },
    },
  ];

  it('장식 제거 시 해당 장식만 대상에 포함된다', () => {
    const res = getRemovalSet('d2', placed);
    expect(res.snowballIds).toEqual([]);
    expect(res.decorationIds).toEqual(['d2']);
  });

  it('중간 눈덩이 제거 시 위 눈덩이와 붙은 장식이 모두 연쇄 제거된다', () => {
    const res = getRemovalSet('sb2', placed);
    expect(res.snowballIds).toEqual(['sb2', 'sb3']);
    expect(res.decorationIds).toEqual(['d2', 'd3']);
  });

  it('바닥 눈덩이 제거 시 3단 눈덩이와 모든 장식이 제거된다', () => {
    const res = getRemovalSet('sb1', placed);
    expect(res.snowballIds).toEqual(['sb1', 'sb2', 'sb3']);
    expect(res.decorationIds).toEqual(['d1', 'd2', 'd3']);
  });
});
