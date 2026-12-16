import { describe, expect, it } from 'vitest';

describe('LocalStorage save format & resilience', () => {
  it('손상된 JSON이 있어도 예외 없이 기본 상태로 복구한다', () => {
    const parseSafe = (raw: string | null) => {
      if (!raw) return { inventory: [], placedObjects: [] };
      try {
        const parsed = JSON.parse(raw);
        const progress = parsed.gameProgress ?? parsed;
        return {
          inventory: Array.isArray(progress.inventory) ? progress.inventory : [],
          placedObjects: Array.isArray(progress.placedObjects) ? progress.placedObjects : [],
        };
      } catch {
        return { inventory: [], placedObjects: [] };
      }
    };

    expect(parseSafe('{corrupted-json')).toEqual({ inventory: [], placedObjects: [] });
    expect(parseSafe(null)).toEqual({ inventory: [], placedObjects: [] });
    expect(
      parseSafe(
        JSON.stringify({
          version: 1,
          savedAt: '2026-12-16T12:00:00.000Z',
          gameProgress: {
            inventory: [{ kind: 'snowball', size: 0.5, count: 2 }],
            placedObjects: [],
          },
        }),
      ),
    ).toEqual({
      inventory: [{ kind: 'snowball', size: 0.5, count: 2 }],
      placedObjects: [],
    });
  });
});
