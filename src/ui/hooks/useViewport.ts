import { useEffect, useState } from 'react';

export interface ViewportMetrics {
  width: number;
  height: number;
  isPortrait: boolean;
  isCompactHeight: boolean;
  isVeryShort: boolean;
  isNarrow: boolean;
}

function readViewport(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 844,
      height: 390,
      isPortrait: false,
      isCompactHeight: true,
      isVeryShort: false,
      isNarrow: false,
    };
  }
  const vv = window.visualViewport;
  const width = Math.max(1, Math.round(vv?.width ?? window.innerWidth));
  const height = Math.max(1, Math.round(vv?.height ?? window.innerHeight));
  return {
    width,
    height,
    isPortrait: height > width,
    isCompactHeight: height <= 430,
    isVeryShort: height <= 365,
    isNarrow: width <= 660,
  };
}

function syncViewportCssVars(width: number, height: number) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--app-w', `${width}px`);
  root.style.setProperty('--app-h', `${height}px`);
}

export function useViewport(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(() => {
    const initial = readViewport();
    syncViewportCssVars(initial.width, initial.height);
    return initial;
  });

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const next = readViewport();
        syncViewportCssVars(next.width, next.height);
        setMetrics((prev) =>
          prev.width === next.width && prev.height === next.height ? prev : next
        );
      });
    };

    update();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return metrics;
}
