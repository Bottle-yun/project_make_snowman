import { useEffect, useRef, useState } from 'react';
import { PixelText } from '../ui/components/PixelText';
import { audioManager } from '../utils/audio';
import { generateMinigameRewards, type MinigameRewardResult } from './reward';

export const FOREST_CATCH_CONFIG = {
  GAME_DURATION: 15,
  PLAYER_SPEED: 0.9,
  BASE_FALL_SPEED: 0.34,
  MAX_FALL_SPEED_BONUS: 0.28,
  BASE_SPAWN_INTERVAL: 0.65,
  MIN_SPAWN_INTERVAL: 0.3,
  ICICLE_CHANCE: 0.25,
  BASE_ITEM_SCORE: 10,
  COMBO_BONUS: 3,
  ICICLE_PENALTY: 15,
  STUN_DURATION: 0.8,
  TARGET_MAX_SCORE: 150,
} as const;

type CatchItemKind = 'branch' | 'stone' | 'hat' | 'scarf' | 'icicle' | 'chestnut';

interface FallingItem {
  id: number;
  x: number;
  y: number;
  kind: CatchItemKind;
  isIcicle: boolean;
}

interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

const GOOD_ITEMS: CatchItemKind[] = ['branch', 'stone', 'hat', 'scarf'];
const BAD_ITEMS: CatchItemKind[] = ['icicle', 'chestnut'];

function PixelTree() {
  return (
    <svg width="40" height="48" viewBox="0 0 10 12" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="9" width="2" height="3" fill="#5c3a21" />
      <rect x="1" y="7" width="8" height="2" fill="#166534" />
      <rect x="2" y="5" width="6" height="2" fill="#15803d" />
      <rect x="3" y="3" width="4" height="2" fill="#22c55e" />
      <rect x="4" y="1" width="2" height="2" fill="#4ade80" />
    </svg>
  );
}

function PixelMountain() {
  return (
    <svg width="64" height="48" viewBox="0 0 16 12" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="10" width="14" height="2" fill="#64748b" />
      <rect x="2" y="8" width="12" height="2" fill="#64748b" />
      <rect x="4" y="6" width="8" height="2" fill="#94a3b8" />
      <rect x="5" y="4" width="6" height="2" fill="#cbd5e1" />
      <rect x="6" y="2" width="4" height="2" fill="#f8fafc" />
      <rect x="7" y="1" width="2" height="1" fill="#ffffff" />
    </svg>
  );
}

function PixelCatchItem({ kind }: { kind: CatchItemKind }) {
  switch (kind) {
    case 'branch':
      return (
        <svg width="28" height="28" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="8" width="2" height="2" fill="#78350f" />
          <rect x="4" y="6" width="2" height="2" fill="#78350f" />
          <rect x="6" y="4" width="2" height="2" fill="#78350f" />
          <rect x="5" y="2" width="3" height="2" fill="#22c55e" />
          <rect x="8" y="3" width="2" height="2" fill="#4ade80" />
          <rect x="3" y="4" width="2" height="2" fill="#16a34a" />
        </svg>
      );
    case 'stone':
      return (
        <svg width="26" height="26" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="2" width="6" height="8" fill="#1e293b" />
          <rect x="2" y="3" width="8" height="6" fill="#334155" />
          <rect x="4" y="4" width="2" height="2" fill="#64748b" />
          <rect x="4" y="8" width="4" height="1" fill="#0f172a" />
        </svg>
      );
    case 'hat':
      return (
        <svg width="28" height="28" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="2" width="6" height="5" fill="#2563eb" />
          <rect x="4" y="3" width="2" height="2" fill="#60a5fa" />
          <rect x="2" y="7" width="8" height="2" fill="#1d4ed8" />
          <rect x="2" y="9" width="8" height="1" fill="#93c5fd" />
        </svg>
      );
    case 'scarf':
      return (
        <svg width="28" height="28" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="3" width="8" height="3" fill="#dc2626" />
          <rect x="3" y="4" width="6" height="1" fill="#fca5a5" />
          <rect x="6" y="6" width="3" height="4" fill="#b91c1c" />
          <rect x="6" y="9" width="1" height="1" fill="#fecaca" />
          <rect x="8" y="9" width="1" height="1" fill="#fecaca" />
        </svg>
      );
    case 'icicle':
      return (
        <svg width="28" height="28" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="1" width="8" height="2" fill="#bae6fd" />
          <rect x="3" y="3" width="6" height="3" fill="#38bdf8" />
          <rect x="4" y="6" width="4" height="3" fill="#0284c7" />
          <rect x="5" y="9" width="2" height="2" fill="#e0f2fe" />
        </svg>
      );
    case 'chestnut':
      return (
        <svg width="28" height="28" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="5" y="1" width="2" height="2" fill="#78350f" />
          <rect x="3" y="3" width="6" height="3" fill="#92400e" />
          <rect x="2" y="6" width="8" height="3" fill="#78350f" />
          <rect x="3" y="9" width="6" height="2" fill="#d97706" />
        </svg>
      );
  }
}

function PixelSnowman({ stunned }: { stunned: boolean }) {
  return (
    <svg width="42" height="46" viewBox="0 0 14 15" shapeRendering="crispEdges" aria-hidden="true">
      {/* 모자 */}
      <rect x="4" y="0" width="6" height="2" fill="#1e293b" />
      <rect x="3" y="2" width="8" height="1" fill="#334155" />
      {/* 머리 */}
      <rect x="4" y="3" width="6" height="5" fill="#ffffff" />
      <rect x="3" y="4" width="1" height="3" fill="#e2e8f0" />
      <rect x="10" y="4" width="1" height="3" fill="#e2e8f0" />
      {/* 눈 */}
      {stunned ? (
        <>
          <rect x="5" y="4" width="1" height="1" fill="#ef4444" />
          <rect x="8" y="4" width="1" height="1" fill="#ef4444" />
          <rect x="6" y="5" width="2" height="1" fill="#ef4444" />
        </>
      ) : (
        <>
          <rect x="5" y="4" width="1" height="1" fill="#0f172a" />
          <rect x="8" y="4" width="1" height="1" fill="#0f172a" />
        </>
      )}
      {/* 당근 코 */}
      <rect x="6" y="5" width="3" height="1" fill="#f97316" />
      {/* 목도리 */}
      <rect x="4" y="8" width="6" height="1" fill="#2563eb" />
      <rect x="8" y="9" width="2" height="2" fill="#1d4ed8" />
      {/* 몸통 */}
      <rect x="3" y="9" width="8" height="5" fill="#ffffff" />
      <rect x="2" y="10" width="1" height="3" fill="#e2e8f0" />
      <rect x="11" y="10" width="1" height="3" fill="#e2e8f0" />
      {/* 팔 */}
      <rect x="0" y="9" width="2" height="1" fill="#78350f" />
      <rect x="12" y="9" width="2" height="1" fill="#78350f" />
      {/* 단추 */}
      <rect x="6" y="10" width="1" height="1" fill="#1e293b" />
      <rect x="6" y="12" width="1" height="1" fill="#1e293b" />
    </svg>
  );
}

interface ForestCatchGameProps {
  onFinish: (score: number, rewards: MinigameRewardResult[]) => void;
}

export function ForestCatchGame({ onFinish }: ForestCatchGameProps) {
  const [timeLeft, setTimeLeft] = useState<number>(FOREST_CATCH_CONFIG.GAME_DURATION);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [playerX, setPlayerX] = useState(0.5);
  const [tilt, setTilt] = useState(0);
  const [bounce, setBounce] = useState(false);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [floats, setFloats] = useState<FloatingText[]>([]);
  const [isStunned, setIsStunned] = useState(false);

  const playerXRef = useRef(0.5);
  const keysRef = useRef<Set<string>>(new Set());
  const stunRef = useRef(0);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const timeRef = useRef<number>(FOREST_CATCH_CONFIG.GAME_DURATION);
  const spawnTimerRef = useRef(0);
  const nextIdRef = useRef(1);
  const itemsRef = useRef<FallingItem[]>([]);
  const finishedRef = useRef(false);
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keysRef.current.add(e.code);
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      timeRef.current = Math.max(0, timeRef.current - dt);
      setTimeLeft(Math.ceil(timeRef.current));

      if (timeRef.current <= 0) {
        finishedRef.current = true;
        const normalized = Math.min(
          100,
          Math.max(
            0,
            Math.round((scoreRef.current / FOREST_CATCH_CONFIG.TARGET_MAX_SCORE) * 100),
          ),
        );
        const rewards = generateMinigameRewards('forest-catch', normalized);
        onFinish(normalized, rewards);
        return;
      }

      if (stunRef.current > 0) {
        stunRef.current = Math.max(0, stunRef.current - dt);
        setIsStunned(stunRef.current > 0);
        setTilt(0);
      } else {
        let dir = 0;
        if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) dir -= 1;
        if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) dir += 1;
        setTilt(dir * 10);
        if (dir !== 0) {
          playerXRef.current = Math.min(
            0.92,
            Math.max(0.08, playerXRef.current + dir * FOREST_CATCH_CONFIG.PLAYER_SPEED * dt),
          );
          setPlayerX(playerXRef.current);
        }
      }

      const progress = 1 - timeRef.current / FOREST_CATCH_CONFIG.GAME_DURATION;
      const fallSpeed =
        FOREST_CATCH_CONFIG.BASE_FALL_SPEED +
        progress * FOREST_CATCH_CONFIG.MAX_FALL_SPEED_BONUS;
      const spawnInterval =
        FOREST_CATCH_CONFIG.BASE_SPAWN_INTERVAL -
        progress *
          (FOREST_CATCH_CONFIG.BASE_SPAWN_INTERVAL -
            FOREST_CATCH_CONFIG.MIN_SPAWN_INTERVAL);

      spawnTimerRef.current += dt;
      if (spawnTimerRef.current >= spawnInterval) {
        spawnTimerRef.current = 0;
        const isIcicle = Math.random() < FOREST_CATCH_CONFIG.ICICLE_CHANCE;
        itemsRef.current.push({
          id: nextIdRef.current++,
          x: 0.08 + Math.random() * 0.84,
          y: 0.04,
          kind: isIcicle
            ? BAD_ITEMS[Math.floor(Math.random() * BAD_ITEMS.length)]
            : GOOD_ITEMS[Math.floor(Math.random() * GOOD_ITEMS.length)],
          isIcicle,
        });
      }

      const nextItems: FallingItem[] = [];
      for (const item of itemsRef.current) {
        const ny = item.y + fallSpeed * dt;
        const caught =
          ny >= 0.8 && ny <= 0.94 && Math.abs(item.x - playerXRef.current) <= 0.09;

        if (caught) {
          if (item.isIcicle) {
            audioManager.playSfx('place-fail');
            scoreRef.current = Math.max(
              0,
              scoreRef.current - FOREST_CATCH_CONFIG.ICICLE_PENALTY,
            );
            comboRef.current = 0;
            stunRef.current = FOREST_CATCH_CONFIG.STUN_DURATION;
            setIsStunned(true);
            const fid = nextIdRef.current++;
            setFloats((prev) => [
              ...prev.slice(-5),
              { id: fid, x: item.x, y: 0.78, text: `-${FOREST_CATCH_CONFIG.ICICLE_PENALTY}`, color: '#ef4444' },
            ]);
            setTimeout(() => {
              setFloats((prev) => prev.filter((f) => f.id !== fid));
            }, 550);
          } else {
            audioManager.playSfx('judge');
            comboRef.current += 1;
            const gained =
              FOREST_CATCH_CONFIG.BASE_ITEM_SCORE +
              (comboRef.current - 1) * FOREST_CATCH_CONFIG.COMBO_BONUS;
            scoreRef.current += gained;
            setBounce(true);
            setTimeout(() => setBounce(false), 140);
            const fid = nextIdRef.current++;
            setFloats((prev) => [
              ...prev.slice(-5),
              { id: fid, x: item.x, y: 0.78, text: `+${gained}`, color: '#16a34a' },
            ]);
            setTimeout(() => {
              setFloats((prev) => prev.filter((f) => f.id !== fid));
            }, 550);
          }
          setScore(scoreRef.current);
          setCombo(comboRef.current);
          continue;
        }

        if (ny > 1.02) {
          if (!item.isIcicle) {
            comboRef.current = 0;
            setCombo(0);
          }
          continue;
        }

        nextItems.push({ ...item, y: ny });
      }

      itemsRef.current = nextItems;
      setItems([...nextItems]);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onFinish]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stunRef.current > 0 || !areaRef.current) return;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const rect = areaRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    playerXRef.current = Math.min(0.92, Math.max(0.08, relX));
    setPlayerX(playerXRef.current);
  };

  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      {/* 상단 HUD: 원형 타이머, 콤보, 점수 */}
      <div
        className="sb-card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 14px',
          marginBottom: 10,
        }}
      >
        <div
          className="px-frame--thin"
          style={{
            padding: '4px 10px',
            background: '#dbeafe',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <PixelText kind="number" variant="ice" style={{ fontSize: 14 }}>
            {timeLeft}
          </PixelText>
          <span style={{ fontSize: 12, fontWeight: 700 }}>초</span>
        </div>

        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-accent)' }}>
          콤보 <PixelText kind="number" variant="default" style={{ fontSize: 14 }}>{combo}</PixelText>x
        </div>

        <div style={{ fontSize: 15, fontWeight: 800 }}>
          점수: <PixelText kind="number" variant="default" style={{ fontSize: 15 }}>{score}</PixelText>
        </div>
      </div>

      <div
        ref={areaRef}
        onPointerDown={handlePointerMove}
        onPointerMove={handlePointerMove}
        className="px-frame"
        style={{
          position: 'relative',
          height: 380,
          overflow: 'hidden',
          background:
            'linear-gradient(180deg, #1b2a4a 0%, #1b2a4a 35%, #3a5a8c 35%, #3a5a8c 70%, #93c5fd 70%, #93c5fd 100%)',
          borderColor: isStunned ? '#ef4444' : 'var(--px-border)',
          touchAction: 'none',
          userSelect: 'none',
        }}
      >
        {/* 상단 나뭇가지 */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 16,
            background: '#14532d',
          }}
        />

        {/* 원근 겨울 숲 배경 */}
        <div
          style={{
            position: 'absolute',
            bottom: 18,
            left: `${50 - (playerX - 0.5) * 12}%`,
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'flex-end',
            gap: 24,
            opacity: 0.45,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <PixelTree />
          <PixelTree />
          <PixelMountain />
          <PixelTree />
          <PixelTree />
        </div>

        {/* 바닥 그림자 + 낙하 아이템 */}
        {items.map((item) => (
          <div key={item.id}>
            <div
              style={{
                position: 'absolute',
                left: `${item.x * 100}%`,
                bottom: 12,
                width: 24,
                height: 6,
                background: '#1b2a4a',
                opacity: 0.35,
                transform: 'translateX(-50%)',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `${item.x * 100}%`,
                top: `${item.y * 100}%`,
                transform: 'translate(-50%, -50%)',
                filter: item.isIcicle
                  ? 'drop-shadow(0 0 4px #ef4444)'
                  : 'drop-shadow(0 2px 3px rgba(0,0,0,0.2))',
                pointerEvents: 'none',
              }}
            >
              <PixelCatchItem kind={item.kind} />
            </div>
          </div>
        ))}

        {/* +N 플로팅 텍스트 (겹침 방지 수직 오프셋) */}
        {floats.map((f, idx) => (
          <div
            key={f.id}
            style={{
              position: 'absolute',
              left: `${f.x * 100}%`,
              top: `${f.y * 100 - idx * 6}%`,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
            }}
          >
            <PixelText
              kind="number"
              variant={f.color === '#ef4444' ? 'red' : 'play-blue'}
              style={{ fontSize: 14 }}
            >
              {f.text}
            </PixelText>
          </div>
        ))}

        {/* 바구니를 든 눈사람 플레이어 */}
        <div
          style={{
            position: 'absolute',
            left: `${playerX * 100}%`,
            bottom: 16,
            transform: `translateX(-50%) rotate(${tilt}deg) scale(${bounce ? 1.15 : 1})`,
            transition: 'transform 0.1s ease',
            opacity: isStunned ? 0.6 : 1,
            pointerEvents: 'none',
          }}
        >
          <PixelSnowman stunned={isStunned} />
        </div>
      </div>
    </div>
  );
}
