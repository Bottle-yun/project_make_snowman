import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, HelpCircle, Moon, Sun, Sunrise, Sunset, Volume2, VolumeX } from 'lucide-react';
import { SnowBuilderScene } from '../game3d/SnowBuilderScene';
import { useGameStore } from '../store/useGameStore';
import type { TimeOfDay } from '../types';
import { audioManager } from '../utils/audio';
import { Button } from './components/Button';
import { InventoryPanel } from './InventoryPanel';
import { PhotoPreviewModal } from './PhotoPreviewModal';
import { SelectionControls } from './SelectionControls';
import { useFitRowZoom } from './useFitRowZoom';

const TIME_BUTTONS: { id: TimeOfDay; label: string; progress: number; Icon: typeof Sun }[] = [
  { id: 'morning', label: '아침', progress: 0.1, Icon: Sunrise },
  { id: 'afternoon', label: '낮', progress: 0.4, Icon: Sun },
  { id: 'sunset', label: '노을', progress: 0.7, Icon: Sunset },
  { id: 'night', label: '밤', progress: 0.95, Icon: Moon },
];

export function BuildScreen() {
  const goToMainMenu = useGameStore((s) => s.goToMainMenu);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const setTimeProgress = useGameStore((s) => s.setTimeProgress);
  const undo = useGameStore((s) => s.undo);
  const redo = useGameStore((s) => s.redo);
  const selection = useGameStore((s) => s.selection);
  const setSelection = useGameStore((s) => s.setSelection);
  const removePlacedObject = useGameStore((s) => s.removePlacedObject);
  const topBarRef = useFitRowZoom();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.key === 'Delete' && selection.kind === 'placed') {
        removePlacedObject(selection.objectId);
      } else if (e.key === 'Escape') {
        setSelection({ kind: 'none' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, selection, removePlacedObject, setSelection]);

  const captureFnRef = useRef<((scale: 1 | 2) => string) | null>(null);
  const [captureScale, setCaptureScale] = useState<1 | 2>(1);
  const [isCapturing, setIsCapturing] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => audioManager.isMuted());

  const toggleMute = () => {
    const next = !muted;
    audioManager.setMuted(next);
    if (!next) audioManager.startBgm();
    setMuted(next);
  };

  const registerCapture = useCallback((fn: (scale: 1 | 2) => string) => {
    captureFnRef.current = fn;
  }, []);

  const runCapture = (scale: 1 | 2) => {
    if (!captureFnRef.current) return;
    audioManager.playSfx('shutter');
    setIsCapturing(true);
    setShutterFlash(true);
    requestAnimationFrame(() => {
      const url = captureFnRef.current?.(scale);
      setIsCapturing(false);
      if (url) setCapturedUrl(url);
      setTimeout(() => setShutterFlash(false), 180);
    });
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', color: '#0f172a' }}>
      <SnowBuilderScene
        hideHighlights={isCapturing}
        onRegisterCapture={registerCapture}
      />

      <div
        ref={topBarRef}
        style={{
          position: 'absolute',
          top: 12,
          left: 12,
          right: 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'nowrap',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        {/* 상단 좌측: 뒤로가기 + 음소거 */}
        <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
          <Button
            variant="icon"
            size="sm"
            onClick={goToMainMenu}
            aria-label="메인 메뉴로"
            title="메인 메뉴"
          >
            <ArrowLeft size={18} />
          </Button>
          <Button
            variant="icon"
            size="sm"
            onClick={toggleMute}
            aria-label={muted ? '음소거 해제' : '음소거'}
            title={muted ? '음소거 해제' : '음소거'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </Button>
          <Button
            variant="icon"
            size="sm"
            onClick={() => setHelpOpen((prev) => !prev)}
            aria-label="도움말"
            title="도움말"
          >
            <HelpCircle size={18} />
          </Button>
        </div>

        {/* 상단 우측: 시간대 4개 아이콘 세그먼트 + 촬영 버튼 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'auto' }}>
          <div
            className="sb-card"
            style={{
              display: 'flex',
              gap: 4,
              padding: 4,
              borderRadius: 'var(--radius-sm)',
            }}
          >
            {TIME_BUTTONS.map(({ id, label, progress, Icon }) => {
              const active = timeOfDay === id;
              return (
                <button
                  key={id}
                  onClick={() => setTimeProgress(progress)}
                  title={label}
                  aria-label={label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    border: 'none',
                    background: active ? 'var(--color-primary-dark)' : 'transparent',
                    color: active ? '#ffffff' : 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={16} />
                </button>
              );
            })}
          </div>

          <Button variant="primary" size="sm" onClick={() => runCapture(captureScale)}>
            <Camera size={16} />
            촬영
          </Button>
        </div>
      </div>

      <SelectionControls />
      <InventoryPanel />

      {helpOpen && (
        <div
          className="px-dither-overlay"
          onClick={() => setHelpOpen(false)}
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
              width: '100%',
              maxWidth: 340,
              padding: 18,
              background: '#ffffff',
              color: 'var(--text-primary)',
            }}
          >
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>조작 도움말</h3>
            <ul
              style={{
                margin: '0 0 16px',
                paddingLeft: 18,
                fontSize: 13.5,
                lineHeight: 1.7,
                color: 'var(--text-secondary)',
              }}
            >
              <li>
                <strong>WASD</strong> 또는 <strong>방향키</strong>로 시점 이동
              </li>
              <li>
                <strong>마우스 휠</strong>로 화면 확대 / 축소
              </li>
              <li>
                <strong>인벤토리에서 드래그</strong>하여 눈덩이 및 장식 배치
              </li>
            </ul>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setHelpOpen(false)}
              style={{ width: '100%' }}
            >
              닫기
            </Button>
          </div>
        </div>
      )}

      {shutterFlash && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: '#ffffff',
            opacity: 0.8,
            pointerEvents: 'none',
            zIndex: 60,
          }}
        />
      )}

      {capturedUrl && (
        <PhotoPreviewModal
          dataUrl={capturedUrl}
          scale={captureScale}
          onChangeScale={(nextScale) => {
            setCaptureScale(nextScale);
            runCapture(nextScale);
          }}
          onClose={() => setCapturedUrl(null)}
        />
      )}
    </div>
  );
}
