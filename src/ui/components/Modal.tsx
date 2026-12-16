import type { ReactNode } from 'react';

interface ModalProps {
  children: ReactNode;
  maxWidth?: number;
}

export function Modal({ children, maxWidth = 460 }: ModalProps) {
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
          maxWidth,
          width: '100%',
          padding: 24,
        }}
      >
        {children}
      </div>
    </div>
  );
}
