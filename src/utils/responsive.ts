/**
 * PC(마우스) 및 모바일(터치) 입력/반응형 처리를 위한 유틸리티 뼈대
 */
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

export function clampDecorationScale(scale: number): number {
  return Math.min(3.0, Math.max(0.3, scale));
}
