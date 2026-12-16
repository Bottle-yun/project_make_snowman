import { useState } from 'react';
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
        <button
          onClick={goToBuildMode}
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            zIndex: 10,
            padding: '6px 12px',
            borderRadius: 0,
            border: '2px solid #1b2a4a',
            background: '#f4f8ff',
            color: '#0f172a',
            cursor: 'pointer',
          }}
        >
          ← 게임 종료
        </button>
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
        background: 'var(--bg-sky-gradient)',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <div style={{ width: '100%', maxWidth: 480 }}>
        <Button variant="secondary" size="sm" onClick={goToBuildMode}>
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
            onGoToBuild={goToBuildMode}
          />
        )}
      </div>
    </div>
  );
}
