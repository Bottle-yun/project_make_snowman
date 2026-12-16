import { Button } from './components/Button';

interface PhotoPreviewModalProps {
  dataUrl: string;
  scale?: 1 | 2;
  onChangeScale?: (scale: 1 | 2) => void;
  onClose: () => void;
}

function formatTimestampFilename(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = now.getFullYear();
  const m = pad(now.getMonth() + 1);
  const d = pad(now.getDate());
  const hh = pad(now.getHours());
  const mm = pad(now.getMinutes());
  const ss = pad(now.getSeconds());
  return `snowbuilder_${y}${m}${d}_${hh}${mm}${ss}.png`;
}

export function PhotoPreviewModal({ dataUrl, onClose }: PhotoPreviewModalProps) {
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = formatTimestampFilename();
    a.click();
  };

  return (
    <div
      className="px-dither-overlay"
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
        style={{
          maxWidth: 520,
          width: '100%',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <strong style={{ fontSize: 16 }}>사진 미리보기</strong>
        <img
          src={dataUrl}
          alt="SnowBuilder 캡처"
          className="px-frame--inset"
          style={{
            width: '100%',
            maxHeight: '60vh',
            objectFit: 'contain',
            imageRendering: 'pixelated',
          }}
        />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>
            닫기
          </Button>
          <Button variant="primary" onClick={handleDownload}>
            저장
          </Button>
        </div>
      </div>
    </div>
  );
}
