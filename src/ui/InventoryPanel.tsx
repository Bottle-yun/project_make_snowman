import { useEffect, useRef, useState } from 'react';
import { useFitRowZoom } from './useFitRowZoom';
import { DECORATION_CATALOG } from '../data/decorations';
import { MINIGAMES, type MinigameMeta } from '../minigames/registry';
import { useGameStore } from '../store/useGameStore';
import type { InventoryItem, Rarity } from '../types';
import { Button } from './components/Button';
import { PixelText } from './components/PixelText';
import { PixelIcon, type PixelIconName } from './icons/PixelIcon';
import { InventoryItem3DPreview, InventorySnapshotRenderer } from './InventoryItem3DPreview';

const GAME_PIXEL_ICONS: Record<string, PixelIconName> = {
  'snowball-roll': 'snowball',
  'carrot-pull': 'decoration',
  'forest-catch': 'star',
};

const RARITY_BORDER: Record<Rarity, string> = {
  common: 'var(--rarity-common)',
  rare: 'var(--rarity-rare)',
  legendary: 'var(--rarity-legendary)',
};

function getItemName(item: InventoryItem): string {
  if (item.kind === 'snowball') {
    return `${Math.round(item.size * 100)}cm 눈덩이`;
  }
  const meta = DECORATION_CATALOG.find((d) => d.typeId === item.typeId);
  return meta?.name ?? item.typeId;
}

export function InventoryPanel() {
  const [activeTab, setActiveTab] = useState<'snowball' | 'decoration'>('snowball');
  const [selectedMinigame, setSelectedMinigame] = useState<MinigameMeta | null>(null);
  const pendingDragRef = useRef<{ index: number; startX: number; startY: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const activeBottomPanel = useGameStore((s) => s.activeBottomPanel);
  const setActiveBottomPanel = useGameStore((s) => s.setActiveBottomPanel);
  const goToMinigame = useGameStore((s) => s.goToMinigame);
  const inventory = useGameStore((s) => s.inventory);
  const spawningSnowball = useGameStore((s) => s.spawningSnowball);
  const spawningDecoration = useGameStore((s) => s.spawningDecoration);
  const consumeInventoryItem = useGameStore((s) => s.consumeInventoryItem);
  const startSpawningSnowball = useGameStore((s) => s.startSpawningSnowball);
  const startSpawningDecoration = useGameStore((s) => s.startSpawningDecoration);

  const isOpen = activeBottomPanel === 'inventory';
  const isMinigameOpen = activeBottomPanel === 'minigame';
  const headerBarRef = useFitRowZoom([isOpen, activeTab, isMinigameOpen]);

  const isSpawning = Boolean(spawningSnowball || spawningDecoration);

  const RARITY_ORDER: Record<Rarity, number> = { legendary: 0, rare: 1, common: 2 };
  const filteredItems = inventory
    .map((item, originalIndex) => ({ item, originalIndex }))
    .filter(({ item }) => item.kind === activeTab)
    .sort((a, b) => {
      if (a.item.kind === 'snowball' && b.item.kind === 'snowball') {
        return a.item.size - b.item.size;
      }
      if (a.item.kind === 'decoration' && b.item.kind === 'decoration') {
        const rDiff = RARITY_ORDER[a.item.rarity] - RARITY_ORDER[b.item.rarity];
        if (rDiff !== 0) return rDiff;
        return getItemName(a.item).localeCompare(getItemName(b.item));
      }
      return 0;
    });

  const handleTakeOut = (originalIndex: number) => {
    if (isSpawning) return;
    const consumed = consumeInventoryItem(originalIndex);
    if (!consumed) return;
    if (consumed.kind === 'snowball') {
      startSpawningSnowball(consumed.size);
    } else {
      startSpawningDecoration(consumed.typeId, consumed.rarity);
    }
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const pending = pendingDragRef.current;
      if (!pending) return;
      const rect = panelRef.current?.getBoundingClientRect();
      const outsidePanel = rect
        ? e.clientY < rect.top ||
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY > rect.bottom
        : Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY) >= 6;
      if (outsidePanel) {
        pendingDragRef.current = null;
        const { clientX, clientY } = e;
        handleTakeOut(pending.index);
        requestAnimationFrame(() => {
          window.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY }));
        });
      }
    };
    const onPointerUp = () => {
      pendingDragRef.current = null;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  });

  return (
    <div
      ref={panelRef}
      className="sb-card"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        padding: '8px 14px calc(12px + env(safe-area-inset-bottom, 0px))',
        zIndex: 10,
      }}
    >
      <div
        ref={headerBarRef}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'nowrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={() => setActiveBottomPanel(isOpen ? 'none' : 'inventory')}
            style={{
              fontSize: 13,
              fontWeight: 700,
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '4px 6px',
              color: 'var(--text-primary)',
            }}
          >
            인벤토리 {isOpen ? '▼' : '▲'}
          </button>

          {isOpen && (
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                onClick={() => setActiveTab('snowball')}
                className={activeTab === 'snowball' ? 'px-frame--inset' : 'px-frame--thin'}
                style={{
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background:
                    activeTab === 'snowball' ? 'var(--color-primary-dark)' : '#e2e8f0',
                  color: activeTab === 'snowball' ? '#ffffff' : 'var(--text-primary)',
                }}
              >
                눈덩이
              </button>
              <button
                onClick={() => setActiveTab('decoration')}
                className={activeTab === 'decoration' ? 'px-frame--inset' : 'px-frame--thin'}
                style={{
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background:
                    activeTab === 'decoration' ? 'var(--color-primary-dark)' : '#e2e8f0',
                  color: activeTab === 'decoration' ? '#ffffff' : 'var(--text-primary)',
                }}
              >
                장식
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Button
            variant={isMinigameOpen ? 'primary' : 'accent'}
            size="sm"
            onClick={() => setActiveBottomPanel(isMinigameOpen ? 'none' : 'minigame')}
            aria-label="미니게임"
            title="미니게임"
            style={{ minWidth: 44, minHeight: 44 }}
          >
            <PixelIcon name="gamepad" size={16} />
            <span>미니게임</span>
          </Button>
        </div>
      </div>

      {isOpen && (
        <div style={{ marginTop: 8 }}>
          {filteredItems.length === 0 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '8px 4px',
                fontSize: 13,
                color: 'var(--text-secondary)',
              }}
            >
              <span>미니게임에서 재료를 모아보세요!</span>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                gap: 8,
                overflowX: 'auto',
                paddingBottom: 4,
              }}
            >
              {filteredItems.map(({ item, originalIndex }) => {
                const key =
                  item.kind === 'snowball'
                    ? `sb-${item.size}`
                    : `dec-${item.typeId}-${item.rarity}`;
                const borderColor =
                  item.kind === 'decoration'
                    ? RARITY_BORDER[item.rarity]
                    : '#cbd5e1';

                return (
                  <button
                    key={key}
                    onPointerDown={(e) => {
                      if (isSpawning || e.button !== 0) return;
                      pendingDragRef.current = {
                        index: originalIndex,
                        startX: e.clientX,
                        startY: e.clientY,
                      };
                    }}
                    className="px-frame--inset"
                    style={{
                      position: 'relative',
                      flexShrink: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      padding: '6px 10px',
                      minWidth: 88,
                      borderColor,
                      background: '#ffffff',
                      color: 'var(--text-primary)',
                      cursor: !isSpawning ? 'grab' : 'not-allowed',
                      fontSize: 11.5,
                      fontWeight: 600,
                    }}
                  >
                    <span
                      className="px-frame--thin"
                      style={{
                        position: 'absolute',
                        top: 2,
                        right: 2,
                        background: 'var(--text-primary)',
                        color: '#ffffff',
                        padding: '1px 4px',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    >
                      <PixelText kind="number" variant="ice" style={{ fontSize: 10 }}>
                        {item.count}
                      </PixelText>
                    </span>
                    <InventoryItem3DPreview item={item} />
                    <span>{getItemName(item)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {isMinigameOpen && (
        <div
          style={{
            marginTop: 8,
            display: 'flex',
            gap: 10,
            overflowX: 'auto',
            paddingBottom: 4,
          }}
        >
          {MINIGAMES.map((mg) => (
            <button
              key={mg.id}
              onClick={() => setSelectedMinigame(mg)}
              className="px-frame--thin"
              style={{
                flex: '1 0 210px',
                textAlign: 'left',
                padding: 10,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                background: '#ffffff',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <PixelIcon name={GAME_PIXEL_ICONS[mg.id] ?? 'gamepad'} size={16} />
                <strong style={{ fontSize: 14 }}>{mg.title}</strong>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedMinigame && (
        <div
          className="px-dither-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 50,
          }}
        >
          <div
            className="px-frame"
            style={{
              maxWidth: 420,
              width: '100%',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 20 }}>{selectedMinigame.title}</h3>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
              {selectedMinigame.description}
            </p>
            <div style={{ fontSize: 12.5 }}>
              <div>
                <strong>조작:</strong> {selectedMinigame.controls} ({selectedMinigame.mobileControl})
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>규칙:</strong> {selectedMinigame.rules}
              </div>
              {selectedMinigame.id !== 'snowball-roll' && (
                <div
                  className="px-frame--inset"
                  style={{ marginTop: 8, padding: '6px 10px', fontSize: 11.5 }}
                >
                  <strong>점수별 보상 개수:</strong> 0~39점 1개 · 40~69점 2개 · 70~89점 3개 · 90~100점 4개
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 6 }}>
              <Button variant="secondary" onClick={() => setSelectedMinigame(null)}>
                닫기
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const id = selectedMinigame.id;
                  setSelectedMinigame(null);
                  goToMinigame(id);
                }}
              >
                <PixelIcon name="play" size={16} />
                시작
              </Button>
            </div>
          </div>
        </div>
      )}
      <InventorySnapshotRenderer />
    </div>
  );
}
