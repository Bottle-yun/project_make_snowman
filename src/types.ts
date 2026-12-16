export type Vector3Tuple = [number, number, number];

export type Rarity = 'common' | 'rare' | 'legendary';

/**
 * 3D 공간에 배치되는 눈덩이
 * - size: 미터(m) 단위 지름/크기
 * - parentId: 쌓인 대상 눈덩이 ID (바닥에 놓인 경우 null)
 */
export interface Snowball {
  id: string;
  size: number;
  position: Vector3Tuple;
  parentId: string | null;
}

/**
 * 눈덩이에 부착되는 장식 아이템
 * - scale: 0.3 ~ 1.7 범위
 */
export interface Decoration {
  id: string;
  typeId: string;
  rarity: Rarity;
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  scale: number;
  parentSnowballId: string;
}

/**
 * 인벤토리 아이템 (스택형)
 * - 눈덩이: size별 스택
 * - 장식: typeId + rarity별 스택
 */
export type InventoryItem =
  | {
      kind: 'snowball';
      size: number;
      count: number;
    }
  | {
      kind: 'decoration';
      typeId: string;
      rarity: Rarity;
      count: number;
    };

export type PlacedObject =
  | { kind: 'snowball'; data: Snowball }
  | { kind: 'decoration'; data: Decoration };

export type SelectionState =
  | { kind: 'none' }
  | { kind: 'inventory'; itemKey: string }
  | { kind: 'placed'; objectId: string; objectKind: 'snowball' | 'decoration' };

export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export type MinigameId = 'snowball-roll' | 'carrot-pull' | 'forest-catch';

export type ScreenState =
  | { name: 'main-menu' }
  | { name: 'build' }
  | { name: 'minigame-select' }
  | { name: 'minigame'; minigameId: MinigameId };

export interface DecorationCatalogEntry {
  typeId: string;
  name: string;
  category: 'hat' | 'eyes' | 'nose' | 'scarf' | 'arms' | 'accessory';
  defaultScale: number;
}
