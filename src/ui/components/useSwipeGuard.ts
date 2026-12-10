import { useCallback, useRef } from 'react';
import type React from 'react';

/**
 * Distinguishes horizontal/vertical carousel drag gestures from intentional taps.
 * Prevents swiping a carousel from firing child button onClick handlers.
 */
export function useSwipeGuard(thresholdPx = 8) {
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const draggedRef = useRef(false);

  const onPointerDownCapture = useCallback((e: React.PointerEvent) => {
    startRef.current = { x: e.clientX, y: e.clientY };
    draggedRef.current = false;
  }, []);

  const onPointerMoveCapture = useCallback(
    (e: React.PointerEvent) => {
      if (!startRef.current || draggedRef.current) return;
      const dx = Math.abs(e.clientX - startRef.current.x);
      const dy = Math.abs(e.clientY - startRef.current.y);
      if (dx > thresholdPx || dy > thresholdPx) {
        draggedRef.current = true;
      }
    },
    [thresholdPx]
  );

  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (draggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      draggedRef.current = false;
    }
    startRef.current = null;
  }, []);

  const onPointerCancelCapture = useCallback(() => {
    startRef.current = null;
    draggedRef.current = false;
  }, []);

  return {
    onPointerDownCapture,
    onPointerMoveCapture,
    onPointerCancelCapture,
    onClickCapture,
  };
}
