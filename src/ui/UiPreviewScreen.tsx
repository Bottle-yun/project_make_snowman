import { Badge } from './components/Badge';
import { Button } from './components/Button';
import { Card } from './components/Card';
import { PixelText } from './components/PixelText';
import { PixelIcon, type PixelIconName } from './icons/PixelIcon';

const ALL_ICONS: PixelIconName[] = [
  'back', 'settings', 'sound-on', 'sound-off', 'camera',
  'rotate-left', 'rotate-right', 'trash', 'close', 'check',
  'dawn', 'sun', 'sunset', 'moon', 'snowball',
  'decoration', 'star', 'lock', 'question', 'play',
  'retry', 'hammer', 'gamepad',
];

export function UiPreviewScreen() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: 24,
        background: '#1b2a4a',
        color: '#f8fafc',
      }}
    >
      <div style={{ maxWidth: 880, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h2 style={{ margin: 0, color: '#ffffff' }}>UI 카탈로그 (/ui-preview)</h2>

        <Card>
          <h3 style={{ margin: '0 0 12px' }}>버튼 상태 (Primary / Accent / Secondary / Disabled)</h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Button variant="primary">Primary</Button>
            <Button variant="accent">Accent</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="primary" disabled>Disabled</Button>
          </div>
        </Card>

        <Card>
          <h3 style={{ margin: '0 0 12px' }}>등급 뱃지 & 인셋 프레임</h3>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <Badge rarity="common" />
            <Badge rarity="rare" />
            <Badge rarity="legendary" />
            <div className="px-frame--inset" style={{ padding: '6px 12px' }}>
              Inset Frame
            </div>
          </div>
        </Card>

        <Card>
          <h3 style={{ margin: '0 0 12px' }}>픽셀 타이틀 / 숫자 / 영문 (4색 변형)</h3>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <PixelText kind="title" variant="default" style={{ fontSize: 24 }}>PIXEL</PixelText>
            <PixelText kind="title" variant="ice" style={{ fontSize: 24 }}>ICE</PixelText>
            <PixelText kind="title" variant="gold" style={{ fontSize: 24 }}>GOLD</PixelText>
            <PixelText kind="title" variant="red" style={{ fontSize: 24 }}>MISS</PixelText>
            <PixelText kind="number" variant="default" style={{ fontSize: 20 }}>1234</PixelText>
            <PixelText kind="en" variant="ice" style={{ fontSize: 14 }}>NEW</PixelText>
          </div>
        </Card>

        <Card>
          <h3 style={{ margin: '0 0 12px' }}>16x16 픽셀 아트 아이콘</h3>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            {ALL_ICONS.map((name) => (
              <div
                key={name}
                className="px-frame--thin"
                style={{ padding: 8, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <PixelIcon name={name} size={16} />
                <span style={{ fontSize: 12 }}>{name}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
