export type PixelIconName =
  | 'back'
  | 'settings'
  | 'sound-on'
  | 'sound-off'
  | 'camera'
  | 'rotate-left'
  | 'rotate-right'
  | 'trash'
  | 'close'
  | 'check'
  | 'dawn'
  | 'sun'
  | 'sunset'
  | 'moon'
  | 'snowball'
  | 'decoration'
  | 'star'
  | 'lock'
  | 'question'
  | 'play'
  | 'retry'
  | 'hammer'
  | 'gamepad';

interface PixelIconProps {
  name: PixelIconName;
  size?: 16 | 32 | 48;
  color?: string;
}

export function PixelIcon({
  name,
  size = 16,
  color = 'currentColor',
}: PixelIconProps) {
  const renderPaths = () => {
    switch (name) {
      case 'back':
        return <path d="M10 3H8v2H6v2H4v2h2v2h2v2h2v-2H8V9h5V7H8V5h2V3z" />;
      case 'settings':
        return (
          <path d="M7 2h2v2h2l1-1 2 2-1 1v2h2v2h-2v2l1 1-2 2-1-1H9v2H7v-2H5l-1 1-2-2 1-1V9H1V7h2V5L2 4l2-2 1 1h2V2zm1 4a2 2 0 100 4 2 2 0 000-4z" />
        );
      case 'sound-on':
        return (
          <path d="M2 6h3l4-3v10L5 10H2V6zm9 0h2v4h-2V6zm2-2h2v8h-2V4z" />
        );
      case 'sound-off':
        return (
          <path d="M2 6h3l4-3v10L5 10H2V6zm9 1l2 2 2-2 1 1-2 2 2 2-1 1-2-2-2 2-1-1 2-2-2-2 1-1z" />
        );
      case 'camera':
        return (
          <path d="M5 3h6l1 2h3v8H1V5h3l1-2zm3 3a3 3 0 100 6 3 3 0 000-6z" />
        );
      case 'rotate-left':
        return <path d="M8 3a5 5 0 11-4.5 7H1.5A6.5 6.5 0 108 1.5V0L4 3l4 3V3z" />;
      case 'rotate-right':
        return <path d="M8 3a5 5 0 104.5 7h2A6.5 6.5 0 118 1.5V0l4 3-4 3V3z" />;
      case 'trash':
        return <path d="M5 2h6v1h3v2H2V3h3V2zm-2 4h10v8H3V6zm3 2v4h2V8H6zm3 0v4h2V8H9z" />;
      case 'close':
        return <path d="M3 3h2v2h2v2h2V5h2V3h2v2h-2v2H9v2h2v2h2v2h-2v-2H9V9H7v2H5v2H3v-2h2V9h2V7H5V5H3V3z" />;
      case 'check':
        return <path d="M13 4l1 1-7 7-4-4 1-1 3 3 6-6z" />;
      case 'dawn':
      case 'sun':
        return <path d="M7 1h2v2H7V1zm0 12h2v2H7v-2zM1 7h2v2H1V7zm12 0h2v2h-2V7zM5 5h6v6H5V5z" />;
      case 'sunset':
        return <path d="M4 6h8v4H4V6zm-3 5h14v2H1v-2z" />;
      case 'moon':
        return <path d="M9 2a6 6 0 104 10 5 5 0 01-4-10z" />;
      case 'snowball':
        return <path d="M5 3h6v2h2v6h-2v2H5v-2H3V5h2V3z" />;
      case 'decoration':
      case 'star':
        return <path d="M7 1h2v4h4v2H9v4H7V7H3V5h4V1z" />;
      case 'lock':
        return <path d="M5 3h6v4h2v7H3V7h2V3zm2 2v2h2V5H7z" />;
      case 'question':
        return <path d="M5 3h6v4H9v2H7V7h2V5H7v1H5V3zm2 8h2v2H7v-2z" />;
      case 'play':
        return <path d="M4 2l9 6-9 6V2z" />;
      case 'retry':
        return <path d="M8 2a6 6 0 105.5 8.5h-2A4 4 0 118 4v2l4-3-4-3v2z" />;
      case 'hammer':
        return <path d="M3 2h7v4H7v8H5V6H3V2z" />;
      case 'gamepad':
        return <path d="M2 5h12v6H2V5zm2 2v2h2V7H4zm6 0v2h2V7h-2z" />;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill={color}
      shapeRendering="crispEdges"
      style={{ display: 'inline-block', flexShrink: 0 }}
    >
      {renderPaths()}
    </svg>
  );
}
