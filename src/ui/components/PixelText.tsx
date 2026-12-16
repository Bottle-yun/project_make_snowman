import type { CSSProperties, ReactNode } from 'react';

export type PixelTextKind = 'title' | 'number' | 'en';
export type PixelTextVariant = 'default' | 'ice' | 'gold' | 'red' | 'christmas' | 'play-blue';

interface PixelTextProps {
  kind?: PixelTextKind;
  variant?: PixelTextVariant;
  children: ReactNode;
  style?: CSSProperties;
}

/**
 * 2겹 픽셀 텍스트: 뒤(8방향 #2e2442 외곽선 + 그림자) + 앞(띠 그라데이션 채움)
 */
export function PixelText({
  kind = 'title',
  variant = 'default',
  children,
  style,
}: PixelTextProps) {
  return (
    <span className={`px-${kind}`} style={style}>
      <span className="px-text-back" aria-hidden="true">
        {children}
      </span>
      <span className={`px-text-front px-grad-${variant}`}>{children}</span>
    </span>
  );
}
