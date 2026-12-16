import { useState } from 'react';
import { ArrowLeft, Clock, Play, Smartphone, Sparkles } from 'lucide-react';
import { DECORATION_CATALOG } from '../data/decorations';
import { MINIGAMES, type MinigameMeta } from '../minigames/registry';
import { useGameStore } from '../store/useGameStore';
import { Button } from './components/Button';

const SILHOUETTE_ICONS: Record<string, string> = {
  'carrot-nose': '🥕',
  'rudolph-nose': '🔴',
  'golden-carrot-nose': '🥕',
  'twig-arms': '🌿',
  'stone-button': '⚫',
  'pom-beanie': '🧢',
  'check-scarf': '🧣',
  'crown-hat': '👑',
  'star-wand': '🪄',
};

const GAME_THUMBNAILS: Record<string, string> = {
  'snowball-roll': '⛄',
  'carrot-pull': '🥕',
  'forest-catch': '🎄',
};

export function MinigameSelectScreen() {
  const goToMainMenu = useGameStore((s) => s.goToMainMenu);
  const goToMinigame = useGameStore((s) => s.goToMinigame);
  const [selected, setSelected] = useState<MinigameMeta | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const poolDecorations = selected
    ? DECORATION_CATALOG.filter((d) => d.pool === selected.rewardPool)
    : [];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        background: 'var(--bg-sky-gradient)',
        color: '#f8fafc',
        padding: '72px 24px 32px',
      }}
    >
      {/* 상단 좌측 고정 뒤로가기 버튼 */}
      <div style={{ position: 'fixed', top: 16, left: 16, zIndex: 20 }}>
        <Button variant="secondary" size="sm" onClick={goToMainMenu}>
          <ArrowLeft size={16} />
          메인 메뉴
        </Button>
      </div>

      <div style={{ maxWidth: 920, margin: '0 auto' }}>
        <h2 style={{ margin: '0 0 20px', fontSize: 30, color: '#ffffff', textAlign: 'center' }}>
          미니게임 선택
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 16,
          }}
        >
          {MINIGAMES.map((mg) => {
            const isHovered = hoveredId === mg.id;
            return (
              <button
                key={mg.id}
                onClick={() => setSelected(mg)}
                onMouseEnter={() => setHoveredId(mg.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="sb-card"
                style={{
                  textAlign: 'left',
                  padding: 20,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  color: 'var(--text-primary)',
                  transform: isHovered ? 'translateY(-6px) rotate(-1deg)' : 'none',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  boxShadow: isHovered ? 'var(--shadow-lg)' : 'var(--shadow-md)',
                }}
              >
                <div
                  style={{
                    height: 84,
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, #dbeafe 0%, #eff6ff 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 44,
                  }}
                >
                  {GAME_THUMBNAILS[mg.id] ?? '🎮'}
                </div>

                <strong style={{ fontSize: 18, color: 'var(--text-primary)' }}>
                  {mg.title}
                </strong>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {mg.description}
                </span>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 'auto',
                    paddingTop: 8,
                    borderTop: '1px solid rgba(30,42,58,0.08)',
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={13} /> {mg.difficulty} · {mg.duration}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontWeight: 600,
                      color: 'var(--color-primary-dark)',
                    }}
                  >
                    <Sparkles size={13} /> {mg.rewardSummary}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selected && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 50,
          }}
        >
          <div
            className="sb-card"
            style={{
              maxWidth: 460,
              width: '100%',
              padding: 24,
              borderRadius: 'var(--radius-lg)',
              color: 'var(--text-primary)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div
              style={{
                height: 96,
                borderRadius: 16,
                background: 'linear-gradient(135deg, #dbeafe 0%, #eff6ff 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 52,
              }}
            >
              {GAME_THUMBNAILS[selected.id] ?? '🎮'}
            </div>

            <h3 style={{ margin: 0, fontSize: 24, color: 'var(--text-primary)' }}>
              {selected.title}
            </h3>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
              {selected.description}
            </p>

            {/* 조작법 (키캡 + 모바일) */}
            <div
              style={{
                background: '#f8fafc',
                padding: 12,
                borderRadius: 12,
                fontSize: 13,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <strong>PC:</strong>
                {selected.keycaps.map((k) => (
                  <kbd
                    key={k}
                    style={{
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      boxShadow: '0 2px 0 #cbd5e1',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {k}
                  </kbd>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Smartphone size={14} />
                <strong>모바일:</strong> {selected.mobileControl}
              </div>
              <div>
                <strong>규칙:</strong> {selected.rules}
              </div>
            </div>

            {/* 획득 가능 보상 실루엣 (흰 바탕 + 검은 실루엣 + 물음표 오버레이) */}
            <div>
              <strong style={{ fontSize: 13 }}>획득 가능 보상 (실루엣)</strong>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                {selected.rewardPool === 'snowball' ? (
                  <div
                    style={{
                      position: 'relative',
                      width: 46,
                      height: 46,
                      borderRadius: 10,
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                    }}
                  >
                    <span style={{ filter: 'brightness(0)' }}>⚪</span>
                    <span
                      style={{
                        position: 'absolute',
                        fontSize: 12,
                        fontWeight: 800,
                        color: '#ffffff',
                      }}
                    >
                      ?
                    </span>
                  </div>
                ) : (
                  poolDecorations.map((deco) => (
                    <div
                      key={deco.typeId}
                      style={{
                        position: 'relative',
                        width: 46,
                        height: 46,
                        borderRadius: 10,
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 22,
                      }}
                    >
                      <span style={{ filter: 'brightness(0)' }}>
                        {SILHOUETTE_ICONS[deco.typeId] ?? '🎁'}
                      </span>
                      <span
                        style={{
                          position: 'absolute',
                          fontSize: 12,
                          fontWeight: 800,
                          color: '#ffffff',
                        }}
                      >
                        ?
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                닫기
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={() => goToMinigame(selected.id)}
                style={{ flex: 1 }}
              >
                <Play size={18} />
                시작
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
