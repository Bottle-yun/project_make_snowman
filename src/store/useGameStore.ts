import { create } from 'zustand';
import { moveSnowballSubtree } from '../game3d/hierarchy';
import { createGroundSnowball, getRemovalSet } from '../game3d/rules';
import type {
  InventoryItem,
  MinigameId,
  PlacedObject,
  Rarity,
  ScreenState,
  SelectionState,
  Snowball,
  TimeOfDay,
  Vector3Tuple,
} from '../types';

const TUTORIAL_STORAGE_KEY = 'snowbuilder_tutorial_completed';
const SAVE_STORAGE_KEY = 'snowbuilder_save_v1';
const SAVE_VERSION = 1;

interface SavedGamePayload {
  version: number;
  savedAt: string;
  gameProgress: {
    inventory: InventoryItem[];
    placedObjects: PlacedObject[];
    timeOfDay: TimeOfDay;
    timeProgress: number;
  };
}

function loadSavedState(): {
  inventory: InventoryItem[];
  placedObjects: PlacedObject[];
  timeOfDay: TimeOfDay;
  timeProgress: number;
} {
  const fallback = {
    inventory: [],
    placedObjects: [],
    timeOfDay: 'afternoon' as TimeOfDay,
    timeProgress: 0.35,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    // v1 구조 및 기존 플랫 구조 호환
    const progress = parsed.gameProgress ?? parsed;
    const validTime =
      progress.timeOfDay === 'morning' ||
      progress.timeOfDay === 'afternoon' ||
      progress.timeOfDay === 'sunset' ||
      progress.timeOfDay === 'night'
        ? progress.timeOfDay
        : 'afternoon';

    return {
      inventory: Array.isArray(progress.inventory) ? progress.inventory : [],
      placedObjects: Array.isArray(progress.placedObjects) ? progress.placedObjects : [],
      timeOfDay: validTime,
      timeProgress:
        typeof progress.timeProgress === 'number' &&
        progress.timeProgress >= 0 &&
        progress.timeProgress <= 1
          ? progress.timeProgress
          : 0.35,
    };
  } catch (err) {
    console.error('[SnowBuilder] 저장 데이터 불러오기 실패:', err);
    return fallback;
  }
}

function persistState(
  inventory: InventoryItem[],
  placedObjects: PlacedObject[],
  timeOfDay: TimeOfDay,
  timeProgress: number,
) {
  if (typeof window === 'undefined') return;
  try {
    const payload: SavedGamePayload = {
      version: SAVE_VERSION,
      savedAt: new Date().toISOString(),
      gameProgress: {
        inventory,
        placedObjects,
        timeOfDay,
        timeProgress,
      },
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error('[SnowBuilder] 저장 데이터 기록 실패:', err);
  }
}

export type TutorialStep = 1 | 2 | 3 | 4 | null;

export interface HistorySnapshot {
  placedObjects: PlacedObject[];
  inventory: InventoryItem[];
}

export interface GameState {
  inventory: InventoryItem[];
  placedObjects: PlacedObject[];
  history: HistorySnapshot[];
  future: HistorySnapshot[];
  selection: SelectionState;
  timeOfDay: TimeOfDay;
  timeProgress: number; // 0(아침) ~ 1(밤)
  screen: ScreenState;
  activeBottomPanel: 'none' | 'inventory' | 'minigame';
  spawningSnowball: Snowball | null;
  spawningDecoration: { typeId: string; rarity: Rarity } | null;
  removalPreviewActive: boolean;
  tutorialStep: TutorialStep;

  // Screen actions
  goToMainMenu: () => void;
  goToBuildMode: () => void;
  goToMinigameSelect: () => void;
  goToMinigame: (minigameId: MinigameId) => void;
  setActiveBottomPanel: (panel: 'none' | 'inventory' | 'minigame') => void;

  // State actions (skeletons for upcoming phases)
  setSelection: (selection: SelectionState) => void;
  setTimeProgress: (progress: number) => void;
  setRemovalPreviewActive: (active: boolean) => void;
  removePlacedObject: (objectId: string) => void;
  undo: () => void;
  redo: () => void;
  startTutorialIfNeeded: () => void;
  replayTutorial: () => void;
  advanceTutorial: () => void;
  skipTutorial: () => void;
  setTimeOfDay: (timeOfDay: TimeOfDay) => void;
  addInventoryItem: (item: InventoryItem) => void;
  consumeInventoryItem: (index: number) => InventoryItem | null;
  startSpawningSnowball: (size: number) => void;
  clearSpawningSnowball: () => void;
  startSpawningDecoration: (typeId: string, rarity: Rarity) => void;
  clearSpawningDecoration: () => void;
  grantTestItems: () => void;
  addPlacedObject: (obj: PlacedObject) => void;
  updateSnowballPlacement: (
    id: string,
    position: Vector3Tuple,
    parentId: string | null,
  ) => void;
  updateDecorationPlacement: (
    id: string,
    position: Vector3Tuple,
    rotation: Vector3Tuple,
    parentSnowballId: string,
  ) => void;
  updateDecorationTransform: (
    id: string,
    rotation: Vector3Tuple,
    scale: number,
  ) => void;
  resetScene: () => void;
}

const initialSaved = loadSavedState();

export const useGameStore = create<GameState>((set) => ({
  inventory: initialSaved.inventory,
  placedObjects: initialSaved.placedObjects,
  history: [],
  future: [],
  selection: { kind: 'none' },
  timeOfDay: initialSaved.timeOfDay,
  timeProgress: initialSaved.timeProgress,
  screen: { name: 'main-menu' },
  activeBottomPanel: 'inventory',
  spawningSnowball: null,
  spawningDecoration: null,
  removalPreviewActive: false,
  tutorialStep: null,

  goToMainMenu: () => set({ screen: { name: 'main-menu' } }),
  goToBuildMode: () =>
    set((state) => ({
      screen: { name: 'build' },
      activeBottomPanel: state.activeBottomPanel === 'minigame' ? 'minigame' : 'none',
    })),
  goToMinigameSelect: () => set({ screen: { name: 'build' }, activeBottomPanel: 'minigame' }),
  goToMinigame: (minigameId) =>
    set({ screen: { name: 'minigame', minigameId } }),
  setActiveBottomPanel: (panel) => set({ activeBottomPanel: panel }),

  setSelection: (selection) =>
    set({
      selection,
      removalPreviewActive: selection.kind === 'none' ? false : undefined,
    }),
  setRemovalPreviewActive: (active) => set({ removalPreviewActive: active }),

  removePlacedObject: (objectId) =>
    set((state) => {
      const { snowballIds, decorationIds } = getRemovalSet(
        objectId,
        state.placedObjects,
      );
      const removeIds = new Set([...snowballIds, ...decorationIds]);
      if (removeIds.size === 0) return state;

      const removed = state.placedObjects.filter((o) => removeIds.has(o.data.id));
      const remaining = state.placedObjects.filter((o) => !removeIds.has(o.data.id));

      let nextInventory = [...state.inventory];
      for (const obj of removed) {
        const item: InventoryItem =
          obj.kind === 'snowball'
            ? { kind: 'snowball', size: obj.data.size, count: 1 }
            : {
                kind: 'decoration',
                typeId: obj.data.typeId,
                rarity: obj.data.rarity,
                count: 1,
              };

        const idx = nextInventory.findIndex((existing) => {
          if (existing.kind !== item.kind) return false;
          if (existing.kind === 'snowball' && item.kind === 'snowball') {
            return Math.abs(existing.size - item.size) < 1e-4;
          }
          if (existing.kind === 'decoration' && item.kind === 'decoration') {
            return existing.typeId === item.typeId && existing.rarity === item.rarity;
          }
          return false;
        });

        if (idx === -1) {
          nextInventory.push(item);
        } else {
          nextInventory[idx] = {
            ...nextInventory[idx],
            count: nextInventory[idx].count + 1,
          };
        }
      }

      return {
        history: [...state.history.slice(-49), { placedObjects: state.placedObjects, inventory: state.inventory }],
        future: [],
        placedObjects: remaining,
        inventory: nextInventory,
        selection: { kind: 'none' },
        removalPreviewActive: false,
      };
    }),

  undo: () =>
    set((state) => {
      if (state.history.length === 0) return state;
      const prev = state.history[state.history.length - 1];
      return {
        placedObjects: prev.placedObjects,
        inventory: prev.inventory,
        history: state.history.slice(0, -1),
        future: [{ placedObjects: state.placedObjects, inventory: state.inventory }, ...state.future.slice(0, 49)],
        selection: { kind: 'none' },
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        placedObjects: next.placedObjects,
        inventory: next.inventory,
        history: [...state.history.slice(-49), { placedObjects: state.placedObjects, inventory: state.inventory }],
        future: state.future.slice(1),
        selection: { kind: 'none' },
      };
    }),

  startTutorialIfNeeded: () => {
    if (typeof window === 'undefined') return;
    const done = window.localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'true';
    if (done) return;
    set((state) => {
      if (state.tutorialStep !== null) return state;
      return { tutorialStep: 1 };
    });
    // 튜토리얼 1단계 눈덩이 3개 지급
    const { addInventoryItem } = useGameStore.getState();
    addInventoryItem({ kind: 'snowball', size: 0.8, count: 1 });
    addInventoryItem({ kind: 'snowball', size: 0.5, count: 1 });
    addInventoryItem({ kind: 'snowball', size: 0.3, count: 1 });
  },

  replayTutorial: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(TUTORIAL_STORAGE_KEY);
    }
    set({ tutorialStep: 1, screen: { name: 'build' } });
    const { addInventoryItem } = useGameStore.getState();
    addInventoryItem({ kind: 'snowball', size: 0.8, count: 1 });
    addInventoryItem({ kind: 'snowball', size: 0.5, count: 1 });
    addInventoryItem({ kind: 'snowball', size: 0.3, count: 1 });
  },

  advanceTutorial: () =>
    set((state) => {
      if (state.tutorialStep === 1) {
        // 2단계 진입 시 당근 코 + 나뭇가지 팔 지급
        setTimeout(() => {
          const { addInventoryItem } = useGameStore.getState();
          addInventoryItem({ kind: 'decoration', typeId: 'carrot-nose', rarity: 'common', count: 1 });
          addInventoryItem({ kind: 'decoration', typeId: 'twig-arms', rarity: 'common', count: 1 });
        }, 0);
        return { tutorialStep: 2 };
      }
      if (state.tutorialStep === 2) return { tutorialStep: 3 };
      if (state.tutorialStep === 3) return { tutorialStep: 4 };
      if (state.tutorialStep === 4) {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
        }
        return { tutorialStep: null };
      }
      return state;
    }),

  skipTutorial: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    }
    set({ tutorialStep: null });
  },
  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
  setTimeProgress: (progress) => {
    const p = Math.min(1, Math.max(0, progress));
    const timeOfDay: TimeOfDay =
      p < 0.2 ? 'morning' : p < 0.55 ? 'afternoon' : p < 0.8 ? 'sunset' : 'night';
    set({ timeProgress: p, timeOfDay });
  },

  addInventoryItem: (item) =>
    set((state) => {
      const idx = state.inventory.findIndex((existing) => {
        if (existing.kind !== item.kind) return false;
        if (existing.kind === 'snowball' && item.kind === 'snowball') {
          return Math.abs(existing.size - item.size) < 1e-4;
        }
        if (existing.kind === 'decoration' && item.kind === 'decoration') {
          return existing.typeId === item.typeId && existing.rarity === item.rarity;
        }
        return false;
      });

      if (idx === -1) {
        return { inventory: [...state.inventory, item] };
      }

      const next = [...state.inventory];
      next[idx] = { ...next[idx], count: next[idx].count + item.count };
      return { inventory: next };
    }),

  consumeInventoryItem: (index) => {
    let consumed: InventoryItem | null = null;
    set((state) => {
      const target = state.inventory[index];
      if (!target || target.count <= 0) return state;
      consumed = { ...target, count: 1 };
      const next = [...state.inventory];
      if (target.count <= 1) {
        next.splice(index, 1);
      } else {
        next[index] = { ...target, count: target.count - 1 };
      }
      return { inventory: next };
    });
    return consumed;
  },

  startSpawningSnowball: (size) =>
    set({
      spawningSnowball: createGroundSnowball(
        `sb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        size,
        0,
        0,
      ),
    }),

  clearSpawningSnowball: () => set({ spawningSnowball: null }),

  startSpawningDecoration: (typeId, rarity) =>
    set({ spawningDecoration: { typeId, rarity } }),

  clearSpawningDecoration: () => set({ spawningDecoration: null }),

  grantTestItems: () =>
    set((state) => {
      const testItems: InventoryItem[] = [
        { kind: 'snowball', size: 0.3, count: 2 },
        { kind: 'snowball', size: 0.5, count: 2 },
        { kind: 'snowball', size: 0.8, count: 2 },
        { kind: 'decoration', typeId: 'carrot-nose', rarity: 'common', count: 2 },
        { kind: 'decoration', typeId: 'rudolph-nose', rarity: 'rare', count: 1 },
        { kind: 'decoration', typeId: 'golden-carrot-nose', rarity: 'legendary', count: 1 },
        { kind: 'decoration', typeId: 'twig-arms', rarity: 'common', count: 2 },
        { kind: 'decoration', typeId: 'stone-button', rarity: 'common', count: 3 },
        { kind: 'decoration', typeId: 'pom-beanie', rarity: 'rare', count: 1 },
        { kind: 'decoration', typeId: 'check-scarf', rarity: 'rare', count: 1 },
        { kind: 'decoration', typeId: 'crown-hat', rarity: 'legendary', count: 1 },
        { kind: 'decoration', typeId: 'star-wand', rarity: 'legendary', count: 1 },
        { kind: 'decoration', typeId: 'rudolph-antlers', rarity: 'rare', count: 1 },
        { kind: 'decoration', typeId: 'alien-glasses', rarity: 'legendary', count: 1 },
      ];
      let next = [...state.inventory];
      for (const item of testItems) {
        const idx = next.findIndex((existing) => {
          if (existing.kind !== item.kind) return false;
          if (existing.kind === 'snowball' && item.kind === 'snowball') {
            return Math.abs(existing.size - item.size) < 1e-4;
          }
          if (existing.kind === 'decoration' && item.kind === 'decoration') {
            return existing.typeId === item.typeId && existing.rarity === item.rarity;
          }
          return false;
        });
        if (idx === -1) {
          next.push(item);
        } else {
          next[idx] = { ...next[idx], count: next[idx].count + item.count };
        }
      }
      return { inventory: next };
    }),

  addPlacedObject: (obj) =>
    set((state) => ({
      history: [...state.history.slice(-49), { placedObjects: state.placedObjects, inventory: state.inventory }],
      future: [],
      placedObjects: [...state.placedObjects, obj],
    })),

  updateSnowballPlacement: (id, position, parentId) =>
    set((state) => ({
      history: [...state.history.slice(-49), { placedObjects: state.placedObjects, inventory: state.inventory }],
      future: [],
      placedObjects: moveSnowballSubtree(id, position, parentId, state.placedObjects),
    })),

  updateDecorationPlacement: (id, position, rotation, parentSnowballId) =>
    set((state) => ({
      placedObjects: state.placedObjects.map((obj) =>
        obj.kind === 'decoration' && obj.data.id === id
          ? {
              kind: 'decoration',
              data: { ...obj.data, position, rotation, parentSnowballId },
            }
          : obj,
      ),
    })),

  updateDecorationTransform: (id, rotation, scale) =>
    set((state) => ({
      placedObjects: state.placedObjects.map((obj) =>
        obj.kind === 'decoration' && obj.data.id === id
          ? { kind: 'decoration', data: { ...obj.data, rotation, scale } }
          : obj,
      ),
    })),

  resetScene: () =>
    set({
      placedObjects: [],
      selection: { kind: 'none' },
    }),
}));

let saveTimer: number | null = null;

useGameStore.subscribe((state, prevState) => {
  if (
    state.inventory !== prevState.inventory ||
    state.placedObjects !== prevState.placedObjects ||
    state.timeOfDay !== prevState.timeOfDay ||
    state.timeProgress !== prevState.timeProgress
  ) {
    if (typeof window === 'undefined') return;
    if (saveTimer !== null) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      persistState(
        state.inventory,
        state.placedObjects,
        state.timeOfDay,
        state.timeProgress,
      );
      saveTimer = null;
    }, 200);
  }
});

if (typeof window !== 'undefined') {
  const flushSave = () => {
    if (saveTimer === null) return;
    window.clearTimeout(saveTimer);
    saveTimer = null;
    const s = useGameStore.getState();
    persistState(s.inventory, s.placedObjects, s.timeOfDay, s.timeProgress);
  };
  window.addEventListener('beforeunload', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });
}
