import { useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { MainMenuBackgroundScene } from '../game3d/MainMenuBackgroundScene';
import { useGameStore } from '../store/useGameStore';
import { audioManager } from '../utils/audio';
import { Button } from './components/Button';
import { PixelText } from './components/PixelText';

export function MainMenuScreen() {
  const goToBuildMode = useGameStore((s) => s.goToBuildMode);
  const [muted, setMuted] = useState(() => audioManager.isMuted());

  const handlePlay = () => {
    audioManager.startBgm();
    goToBuildMode();
  };

  const toggleMute = () => {
    const next = !muted;
    audioManager.setMuted(next);
    if (!next) audioManager.startBgm();
    setMuted(next);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      <MainMenuBackgroundScene />

      {/* 중앙 오버레이: 로고 + 하단 플레이 버튼 */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '48px 20px calc(24px + env(safe-area-inset-bottom, 0px))',
          pointerEvents: 'none',
        }}
      >
        {/* 로고 */}
        <div style={{ textAlign: 'center', marginTop: 12 }}>
          <h1 style={{ margin: 0 }}>
            <PixelText
              kind="title"
              variant="play-blue"
              style={{ fontSize: 'clamp(36px, 8vw, 64px)' }}
            >
              Snowman Maker
            </PixelText>
          </h1>
        </div>

        {/* 중앙 하단 플레이 버튼 + 음소거 버튼 */}
        <div
          style={{
            width: '100%',
            maxWidth: 340,
            display: 'flex',
            gap: 10,
            pointerEvents: 'auto',
          }}
        >
          <Button
            variant="primary"
            size="lg"
            onClick={handlePlay}
            style={{ flex: 1, minHeight: 52, fontSize: 17 }}
          >
            <Play size={20} />
            플레이
          </Button>
          <Button
            variant="icon"
            size="lg"
            onClick={toggleMute}
            aria-label={muted ? '음소거 해제' : '음소거'}
            title={muted ? '음소거 해제' : '음소거'}
            style={{ minWidth: 52, minHeight: 52 }}
          >
            {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </Button>
        </div>
      </div>
    </div>
  );
}
