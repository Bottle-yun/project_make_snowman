import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className = '', children, style, ...rest }: CardProps) {
  return (
    <div
      className={`sb-card ${className}`.trim()}
      style={{ padding: 20, ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}
