import { usePixelSettings } from '../render/pixel/usePixelSettings';
import { Button } from './components/Button';
import { Modal } from './components/Modal';
import { Slider } from './components/Slider';

export function PixelSettingsModal({ onClose }: { onClose: () => void }) {
  const {
    enabled,
    pixelSize,
    ditherStrength,
    toonSteps,
    outline,
    quantizeMode,
    setEnabled,
    setPixelSize,
    setDitherStrength,
    setToonSteps,
    setOutline,
    setQuantizeMode,
    applyPreset,
  } = usePixelSettings();

  return (
    <Modal maxWidth={400}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3 style={{ margin: 0, fontSize: 18 }}>그래픽 설정</h3>

        {/* 클래식 픽셀 / HD 픽셀 프리셋 */}
        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => applyPreset('classic')}
            style={{ flex: 1 }}
          >
            클래식 픽셀
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => applyPreset('hd')}
            style={{ flex: 1 }}
          >
            HD 픽셀
          </Button>
        </div>

        <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <span>픽셀 3D 스타일</span>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
        </label>

        <Slider
          label={`픽셀 크기 (${pixelSize}px)`}
          min={2}
          max={8}
          step={1}
          value={pixelSize}
          onChange={(e) => setPixelSize(Number(e.target.value))}
        />

        <Slider
          label={`디더 강도 (${Math.round(ditherStrength * 100)}%)`}
          min={0}
          max={100}
          step={5}
          value={Math.round(ditherStrength * 100)}
          onChange={(e) => setDitherStrength(Number(e.target.value) / 100)}
        />

        <Slider
          label={`툰 단계 (${toonSteps}단계)`}
          min={2}
          max={5}
          step={1}
          value={toonSteps}
          onChange={(e) => setToonSteps(Number(e.target.value))}
        />

        <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <span>외곽선 (1px)</span>
          <input
            type="checkbox"
            checked={outline}
            onChange={(e) => setOutline(e.target.checked)}
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
          <span>양자화 방식</span>
          <div style={{ display: 'flex', gap: 4 }}>
            <Button
              variant={quantizeMode === 'palette' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setQuantizeMode('palette')}
            >
              팔레트
            </Button>
            <Button
              variant={quantizeMode === 'channel' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setQuantizeMode('channel')}
            >
              채널별
            </Button>
          </div>
        </div>

        <Button variant="primary" onClick={onClose}>
          닫기
        </Button>
      </div>
    </Modal>
  );
}
