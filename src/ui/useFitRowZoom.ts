import { useEffect, useRef } from 'react';

/**
 * 한 줄(nowrap) 컨테이너의 내용이 가용 너비를 넘칠 때 zoom 비율을 자동으로 줄여 한 줄에 맞춘다.
 * 부모 요소 또는 window resize를 관찰해 zoom 변경으로 인한 ResizeObserver 무한 루프를 방지한다.
 */
export function useFitRowZoom(deps: unknown[] = []) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId = 0;

    const update = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!el.isConnected) return;
        const prevZoom = el.style.zoom;
        el.style.zoom = '1';
        const available = el.clientWidth;
        const needed = el.scrollWidth;
        if (available > 0 && needed > available) {
          const next = Math.max(0.5, Math.floor((available / needed) * 100) / 100);
          el.style.zoom = String(next);
        } else if (prevZoom !== '1') {
          el.style.zoom = '1';
        }
      });
    };

    update();
    const target = el.parentElement ?? el;
    const observer = new ResizeObserver(update);
    observer.observe(target);
    window.addEventListener('resize', update);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return containerRef;
}
