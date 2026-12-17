import { useEffect, useState } from 'react';
import { MINIGAMES } from '../minigames/registry';
import type { MinigameRewardResult } from '../minigames/reward';
import { CarrotPullGame } from '../minigames/CarrotPullGame';
import { ForestCatchGame } from '../minigames/ForestCatchGame';
import { SnowballRollGame } from '../minigames/SnowballRollGame';
import { useGameStore } from '../store/useGameStore';
import type { MinigameId } from '../types';
import { Button } from './components/Button';
import { MinigameResultView } from './MinigameResultView';

interface MinigameScreenProps {
  minigameId: MinigameId;
}

export function MinigameScreen({ minigameId }: MinigameScreenProps) {
  const goToBuildMode = useGameStore((s) => s.goToBuildMode);
  const addInventoryItem = useGameStore((s) => s.addInventoryItem);

  const meta = MINIGAMES.find((m) => m.id === minigameId);
  const [result, setResult] = useState<{
    score: number;
    rewards: MinigameRewardResult[];
  } | null>(null);
  const [visible, setVisible] = useState(minigameId === 'snowball-roll');

  useEffect(() => {
    if (minigameId === 'snowball-roll') return;
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [minigameId]);

  const handleClose = () => {
    if (minigameId === 'snowball-roll') {
      goToBuildMode();
      return;
    }
    setVisible(false);
    setTimeout(() => {
      goToBuildMode();
    }, 320);
  };

  const handleFinish = (score: number, rewards: MinigameRewardResult[]) => {
    for (const r of rewards) {
      addInventoryItem(r.item);
    }
    setResult({ score, rewards });
  };

  if (minigameId === 'snowball-roll' && !result) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
        <SnowballRollGame onFinish={handleFinish} />
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: 24,
        background: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(2px)',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: visible ? 'translateY(0)' : 'translateY(100%)',
        transition: 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 480 }}>
        <Button variant="secondary" size="sm" onClick={handleClose}>
          게임 종료
        </Button>
        <h2 style={{ margin: '12px 0 4px', color: '#ffffff' }}>
          {meta?.title ?? minigameId}
        </h2>
        <p style={{ margin: '0 0 12px', fontSize: 14, color: '#cbd5e1' }}>
          {meta?.description}
        </p>

        {!result ? (
          minigameId === 'carrot-pull' ? (
            <CarrotPullGame onFinish={handleFinish} />
          ) : (
            <ForestCatchGame onFinish={handleFinish} />
          )
        ) : (
          <MinigameResultView
            score={result.score}
            rewards={result.rewards}
            onRetry={() => setResult(null)}
            onGoToBuild={handleClose}
          />
        )}
      </div>
    </div>
  );
}
