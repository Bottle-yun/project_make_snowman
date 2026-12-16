import { useEffect, useState } from 'react';
import type { MinigameRewardResult } from '../minigames/reward';
import { Badge } from './components/Badge';
import { Button } from './components/Button';
import { PixelText } from './components/PixelText';
import { PixelIcon } from './icons/PixelIcon';
import { InventoryItem3DPreview } from './InventoryItem3DPreview';

interface MinigameResultViewProps {
  score: number;
  rewards: MinigameRewardResult[];
  onRetry: () => void;
  onGoToBuild: () => void;
}

function getNextTierHint(score: number, isSnowball: boolean): string | null {
  if (isSnowball) return null;
  if (score < 40) return '40점 이상이면 보상 2개!';
  if (score < 70) return '70점 이상이면 보상 3개 + 희귀 보장!';
  if (score < 90) return '90점 이상이면 보상 4개!';
  return '최고 등급 보상 달성!';
}

export function MinigameResultView({
  score,
  rewards,
  onRetry,
  onGoToBuild,
}: MinigameResultViewProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const [revealedCount, setRevealedCount] = useState(0);

  const stars = score >= 70 ? 3 : score >= 40 ? 2 : 1;
  const isSnowball = rewards.length === 1 && rewards[0].isSnowball;
  const nextHint = getNextTierHint(score, isSnowball);
  const allRevealed = revealedCount >= rewards.length;

  useEffect(() => {
    let frame = 0;
    const totalFrames = 12;
    const timer = setInterval(() => {
      frame += 1;
      setDisplayScore(Math.round((score * frame) / totalFrames));
      if (frame >= totalFrames) {
        clearInterval(timer);
      }
    }, 30);
    return () => clearInterval(timer);
  }, [score]);

  useEffect(() => {
    if (revealedCount >= rewards.length) return;
    const t = setTimeout(() => {
      setRevealedCount((c) => c + 1);
    }, 260);
    return () => clearTimeout(t);
  }, [revealedCount, rewards.length]);

  return (
    <div
      className="px-dither-overlay"
      onClick={() => {
        if (!allRevealed) setRevealedCount(rewards.length);
      }}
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
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: rewards.length >= 3 ? 620 : 420,
          width: '100%',
          maxHeight: '90dvh',
          overflowY: 'auto',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          textAlign: 'center',
        }}
      >
        <h3 style={{ margin: 0, fontSize: 22, color: 'var(--text-primary)' }}>
          게임 결과
        </h3>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <PixelText kind="number" variant="default" style={{ fontSize: 28 }}>
            {displayScore}
          </PixelText>
          <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
            점
          </span>
        </div>

        {nextHint && (
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
            {nextHint}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          {[1, 2, 3].map((n) => (
            <PixelIcon
              key={n}
              name="star"
              size={32}
              color={n <= stars ? '#ffc23d' : '#cbd5e1'}
            />
          ))}
        </div>

        {/* 보상 카드 목록 */}
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns:
              rewards.length === 1
                ? '1fr'
                : 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: 10,
          }}
        >
          {rewards.map((reward, idx) => {
            const isRevealed = idx < revealedCount;
            const isRare = reward.rarity === 'rare';
            const isLegendary = reward.rarity === 'legendary';
            const borderColor = isLegendary
              ? 'var(--rarity-legendary)'
              : isRare
                ? 'var(--rarity-rare)'
                : 'var(--px-border)';

            return (
              <div
                key={idx}
                className="px-frame--inset"
                style={{
                  padding: 12,
                  borderColor: isRevealed ? borderColor : 'var(--px-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  opacity: isRevealed ? 1 : 0.45,
                }}
              >
                {isRevealed ? (
                  <>
                    <InventoryItem3DPreview item={reward.item} />
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {reward.label}
                    </div>
                    {reward.rarity && <Badge rarity={reward.rarity} />}
                  </>
                ) : (
                  <div style={{ padding: '18px 0' }}>
                    <PixelIcon name="question" size={32} color="#64748b" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!allRevealed && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRevealedCount(rewards.length)}
          >
            모두 공개
          </Button>
        )}

        <div
          className="px-frame--thin"
          style={{
            padding: '6px 12px',
            background: '#dcfce7',
            color: '#166534',
            fontSize: 12.5,
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <PixelIcon name="check" size={16} color="#166534" />
          <span>
            {isSnowball
              ? '눈덩이 1개가 인벤토리에 추가됐어요'
              : `장식 ${rewards.length}개가 인벤토리에 추가됐어요`}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, width: '100%' }}>
          <Button variant="secondary" onClick={onRetry} style={{ flex: 1 }}>
            다시 하기
          </Button>
          <Button variant="primary" onClick={onGoToBuild} style={{ flex: 1 }}>
            게임 종료
          </Button>
        </div>
      </div>
    </div>
  );
}
