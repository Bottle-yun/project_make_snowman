import { useEffect, useRef, useState } from 'react';
import { PixelText } from '../ui/components/PixelText';
import { generateMinigameRewards, type MinigameRewardResult } from './reward';

export const FOREST_CATCH_CONFIG = {
  GAME_DURATION: 30,
  PLAYER_SPEED: 0.9,
  BASE_FALL_SPEED: 0.32,
  MAX_FALL_SPEED_BONUS: 0.28,
  BASE_SPAWN_INTERVAL: 0.85,
  MIN_SPAWN_INTERVAL: 0.35,
  ICICLE_CHANCE: 0.25,
  BASE_ITEM_SCORE: 6,
  COMBO_BONUS: 2,
  ICICLE_PENALTY: 10,
  STUN_DURATION: 0.8,
  TARGET_MAX_SCORE: 180,
} as const;

interface FallingItem {
  id: number;
  x: number;
  y: number;
  icon: string;
  isIcicle: boolean;
}

interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

const GOOD_ICONS = ['🌿', '⚫', '🧢', '🧣'];
const BAD_ICONS = ['🧊', '🌰'];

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
          icon: isIcicle
            ? BAD_ICONS[Math.floor(Math.random() * BAD_ICONS.length)]
            : GOOD_ICONS[Math.floor(Math.random() * GOOD_ICONS.length)],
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
            fontSize: 44,
            opacity: 0.35,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          🌲 🌲 🏔️ 🌲 🌲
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
                fontSize: 26,
                filter: item.isIcicle
                  ? 'drop-shadow(0 0 4px #ef4444)'
                  : 'drop-shadow(0 2px 3px rgba(0,0,0,0.2))',
                pointerEvents: 'none',
              }}
            >
              {item.icon}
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
            fontSize: 36,
            opacity: isStunned ? 0.55 : 1,
            pointerEvents: 'none',
          }}
        >
          {isStunned ? '😵' : '⛄'}
        </div>
      </div>
    </div>
  );
}
