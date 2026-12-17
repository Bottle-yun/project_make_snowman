import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PixelRenderer } from '../render/pixel/PixelRenderer';
import { audioManager } from '../utils/audio';
import { generateMinigameRewards, type MinigameRewardResult } from './reward';

export const CARROT_PULL_CONFIG = {
  TOTAL_ROUNDS: 5,
  BASE_SPEED: 1.15,
  SPEED_INCREMENT: 0.22,
  TIERS: [
    { label: 'Perfect!', maxDist: 0.06, score: 20, color: '#ffc23d' },
    { label: 'Great!', maxDist: 0.14, score: 14, color: '#22c55e' },
    { label: 'Good!', maxDist: 0.24, score: 8, color: '#4f8cff' },
  ],
  MISS_SCORE: 0,
} as const;

function GardenScene({ pullY }: { pullY: number }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.4, 2.8], fov: 45 }}
      style={{ width: '100%', height: '100%', background: '#dbeafe' }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 6, 4]} intensity={1.1} castShadow />

      {/* 눈 덮인 텃밭 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial color="#f4f8ff" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[0.7, 0.85, 0.08, 20]} />
        <meshStandardMaterial color="#78350f" roughness={0.95} />
      </mesh>

      {/* 당근 + 잎 + 장갑 낀 손 */}
      <group position={[0, 0.15 + pullY, 0]}>
        <mesh rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.14, 0.5, 16]} />
          <meshStandardMaterial color="#f97316" />
        </mesh>
        <mesh position={[0, 0.32, 0]} castShadow>
          <coneGeometry args={[0.12, 0.25, 8]} />
          <meshStandardMaterial color="#16a34a" />
        </mesh>
        {/* 장갑 낀 손 */}
        <mesh position={[0.14, 0.36, 0.08]} castShadow>
          <sphereGeometry args={[0.1, 14, 14]} />
          <meshStandardMaterial color="#ef4444" />
        </mesh>
      </group>
      <PixelRenderer />
    </Canvas>
  );
}

interface CarrotPullGameProps {
  onFinish: (score: number, rewards: MinigameRewardResult[]) => void;
}

export function CarrotPullGame({ onFinish }: CarrotPullGameProps) {
  const [round, setRound] = useState(1);
  const [totalScore, setTotalScore] = useState(0);
  const [barPos, setBarPos] = useState(0);
  const [pullY, setPullY] = useState(0);
  const [shake, setShake] = useState(false);
  const [lastJudge, setLastJudge] = useState<{
    label: string;
    score: number;
    color: string;
  } | null>(null);

  const posRef = useRef(0);
  const dirRef = useRef(1);
  const roundRef = useRef(1);
  const scoreRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const speed =
        CARROT_PULL_CONFIG.BASE_SPEED +
        (roundRef.current - 1) * CARROT_PULL_CONFIG.SPEED_INCREMENT;

      let next = posRef.current + dirRef.current * speed * dt;
      if (next >= 1) {
        next = 1;
        dirRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        dirRef.current = 1;
      }

      posRef.current = next;
      setBarPos(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePull = useCallback(() => {
    if (finishedRef.current) return;

    const dist = Math.abs(posRef.current - 0.5);
    const matched = CARROT_PULL_CONFIG.TIERS.find((t) => dist <= t.maxDist);
    const gained = matched ? matched.score : CARROT_PULL_CONFIG.MISS_SCORE;
    const judge = matched
      ? { label: matched.label, score: gained, color: matched.color }
      : { label: 'Miss...', score: 0, color: '#ef4444' };

    setLastJudge(judge);
    if (gained > 0) {
      audioManager.playSfx(matched?.label === 'Perfect!' ? 'reward' : 'judge');
      setPullY(matched?.label === 'Perfect!' ? 0.55 : 0.35);
      if (matched?.label === 'Perfect!') {
        setShake(true);
        setTimeout(() => setShake(false), 180);
      }
      setTimeout(() => setPullY(0), 260);
    } else {
      audioManager.playSfx('place-fail');
      setPullY(-0.12);
      setTimeout(() => setPullY(0), 220);
    }

    const nextScore = scoreRef.current + gained;
    scoreRef.current = nextScore;
    setTotalScore(nextScore);

    if (roundRef.current >= CARROT_PULL_CONFIG.TOTAL_ROUNDS) {
      finishedRef.current = true;
      const normalized = Math.min(100, Math.max(0, nextScore));
      setTimeout(() => {
        const rewards = generateMinigameRewards('carrot-pull', normalized);
        onFinish(normalized, rewards);
      }, 450);
    } else {
      roundRef.current += 1;
      setRound(roundRef.current);
    }
  }, [onFinish]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handlePull();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePull]);

  return (
    <div
      onPointerDown={handlePull}
      style={{
        position: 'relative',
        width: '100%',
        height: 440,
        borderRadius: 20,
        overflow: 'hidden',
        userSelect: 'none',
        cursor: 'pointer',
        transform: shake ? 'translate(3px, -2px)' : 'none',
        transition: 'transform 0.08s ease',
      }}
    >
      <GardenScene pullY={pullY} />

      {/* 상단 HUD: 5회 당근 아이콘 + 점수 */}
      <div
        className="sb-card"
        style={{
          position: 'absolute',
          top: 12,
          left: 12,
          right: 12,
          padding: '8px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', gap: 4 }}>
          {Array.from({ length: CARROT_PULL_CONFIG.TOTAL_ROUNDS }, (_, i) => (
            <span
              key={i}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                opacity: i < round - 1 ? 1 : i === round - 1 ? 0.85 : 0.3,
              }}
            >
              <svg width="20" height="20" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
                <rect x="7" y="1" width="2" height="2" fill="#22c55e" />
                <rect x="9" y="2" width="2" height="2" fill="#4ade80" />
                <rect x="6" y="3" width="2" height="2" fill="#16a34a" />
                <rect x="5" y="4" width="3" height="3" fill="#f97316" />
                <rect x="4" y="5" width="3" height="3" fill="#fb923c" />
                <rect x="3" y="7" width="3" height="2" fill="#ea580c" />
                <rect x="2" y="9" width="2" height="2" fill="#c2410c" />
              </svg>
            </span>
          ))}
        </div>
        <strong style={{ fontSize: 15 }}>점수: {totalScore}</strong>
      </div>

      {/* 중앙 판정 텍스트 */}
      {lastJudge && (
        <div
          className="sb-display"
          style={{
            position: 'absolute',
            top: '36%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontSize: 34,
            color: lastJudge.color,
            textShadow: '0 3px 10px rgba(0,0,0,0.45)',
            pointerEvents: 'none',
          }}
        >
          {lastJudge.label} {lastJudge.score > 0 ? `+${lastJudge.score}` : ''}
        </div>
      )}

      {/* 하단 중앙 큰 둥근 게이지 */}
      <div
        className="sb-card"
        style={{
          position: 'absolute',
          bottom: 16,
          left: 16,
          right: 16,
          padding: 12,
        }}
      >
        <div
          style={{
            position: 'relative',
            height: 28,
            borderRadius: 999,
            background: '#cbd5e1',
            overflow: 'hidden',
          }}
        >
          {/* Good (파랑) */}
          <div
            style={{
              position: 'absolute',
              left: '26%',
              width: '48%',
              top: 0,
              bottom: 0,
              background: '#4f8cff',
            }}
          />
          {/* Great (초록) */}
          <div
            style={{
              position: 'absolute',
              left: '36%',
              width: '28%',
              top: 0,
              bottom: 0,
              background: '#22c55e',
            }}
          />
          {/* Perfect (금색) */}
          <div
            style={{
              position: 'absolute',
              left: '44%',
              width: '12%',
              top: 0,
              bottom: 0,
              background: '#ffc23d',
            }}
          />
          {/* 막대 */}
          <div
            style={{
              position: 'absolute',
              left: `${barPos * 100}%`,
              top: 2,
              bottom: 2,
              width: 10,
              transform: 'translateX(-50%)',
              borderRadius: 999,
              background: '#0f172a',
              boxShadow: '0 0 6px rgba(0,0,0,0.4)',
            }}
          />
        </div>
      </div>

    </div>
  );
}
