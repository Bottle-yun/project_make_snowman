import { RARITY_LABELS } from '../../data/decorations';
import type { Rarity } from '../../types';

const BADGE_COLORS: Record<Rarity, { bg: string; color: string }> = {
  common: { bg: 'var(--rarity-common)', color: '#1e2a3a' },
  rare: { bg: 'var(--rarity-rare)', color: '#ffffff' },
  legendary: { bg: 'var(--rarity-legendary)', color: '#1e2a3a' },
};

export function Badge({ rarity }: { rarity: Rarity }) {
  const style = BADGE_COLORS[rarity];
  return (
    <span
      className="px-frame--thin"
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        fontSize: 11,
        fontWeight: 700,
        background: style.bg,
        color: style.color,
      }}
    >
      {RARITY_LABELS[rarity]}
    </span>
  );
}
