import type { InputHTMLAttributes } from 'react';

interface SliderProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function Slider({ label, style, ...rest }: SliderProps) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        fontSize: 13,
        fontWeight: 600,
        color: 'var(--text-primary)',
      }}
    >
      {label && <span>{label}</span>}
      <input
        type="range"
        style={{
          accentColor: 'var(--color-primary-dark)',
          cursor: 'pointer',
          ...style,
        }}
        {...rest}
      />
    </label>
  );
}
