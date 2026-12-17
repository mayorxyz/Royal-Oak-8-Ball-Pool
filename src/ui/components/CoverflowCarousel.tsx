import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export interface CoverflowCardSize {
  width: number;
  height: number;
  vertical?: boolean;
}

export interface CoverflowItemRenderState {
  isSelected: boolean;
  cardBox: CoverflowCardSize;
  centerCard: () => void;
}

export interface CoverflowCarouselHandle {
  step: (dir: -1 | 1) => void;
  scrollToIndex: (index: number, immediate?: boolean) => void;
}

interface CoverflowCarouselProps<T> {
  items: T[];
  getKey: (item: T, index: number) => string | number;
  renderItem: (
    item: T,
    index: number,
    state: CoverflowItemRenderState
  ) => React.ReactNode;
  measureCard: (stageRect: { width: number; height: number }) => CoverflowCardSize;
  initialIndex?: number;
  /** Changing this key resets the virtual scroll position back to initialIndex cleanly. */
  resetKey?: string | number;
  onIndexChange?: (index: number) => void;
  onStepInteraction?: (nextIndex: number) => void;
  disableKeyboard?: boolean;
  /** Optional smooth circular infinite wrapping when items.length >= 4 (default true). */
  loop?: boolean;
  /** Optional toggleable auto-scroll (default false). */
  autoPlay?: boolean;
  autoPlayIntervalMs?: number;
  className?: string;
  ariaLabel?: string;
}

function getWrappedIndex(pos: number, total: number): number {
  if (total <= 0) return 0;
  return ((pos % total) + total) % total;
}

function getShortestOffset(
  index: number,
  centerFloat: number,
  total: number,
  shouldLoop: boolean
): number {
  if (total <= 0) return 0;
  if (!shouldLoop) return index - centerFloat;
  let diff = (index - centerFloat) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

function CoverflowCarouselInner<T>(
  {
    items,
    getKey,
    renderItem,
    measureCard,
    initialIndex = 0,
    resetKey,
    onIndexChange,
    onStepInteraction,
    disableKeyboard = false,
    loop = true,
    autoPlay = false,
    autoPlayIntervalMs = 2400,
    className = '',
    ariaLabel = '3D Coverflow Carousel',
  }: CoverflowCarouselProps<T>,
  ref: React.ForwardedRef<CoverflowCarouselHandle>
) {
  const total = items.length;
  const shouldLoop = loop && total >= 4;

  const clampedInitial =
    total > 0 ? Math.max(0, Math.min(total - 1, initialIndex)) : 0;

  const stageRef = useRef<HTMLDivElement>(null);
  const cardSlotRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [cardBox, setCardBox] = useState<CoverflowCardSize>({
    width: 300,
    height: 280,
    vertical: false,
  });
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 400,
  });
  const [activeIndex, setActiveIndex] = useState<number>(clampedInitial);

  // Continuous virtual positions for rAF lerp physics
  const targetPosRef = useRef<number>(clampedInitial);
  const currentPosRef = useRef<number>(clampedInitial);
  const isDraggingRef = useRef<boolean>(false);
  const dragMovedRef = useRef<boolean>(false);
  const lastDragEndAtRef = useRef<number>(0);
  const dragStartXRef = useRef<number>(0);
  const dragStartPosRef = useRef<number>(clampedInitial);
  const activeIdxRef = useRef<number>(clampedInitial);
  const rafIdRef = useRef<number | null>(null);
  const wheelSettleTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const reducedMotionRef = useRef<boolean>(false);

  const stageWidthRef = useRef<number>(stageSize.width);
  stageWidthRef.current = stageSize.width;
  const cardWidthRef = useRef<number>(cardBox.width);
  cardWidthRef.current = cardBox.width;
  const measureCardRef = useRef(measureCard);
  measureCardRef.current = measureCard;
  const onIndexChangeRef = useRef(onIndexChange);
  onIndexChangeRef.current = onIndexChange;

  const clampTargetIfNeeded = useCallback(
    (pos: number) => {
      if (shouldLoop || total <= 1) return pos;
      return Math.max(0, Math.min(total - 1, pos));
    },
    [shouldLoop, total]
  );

  const applyCardTransforms = useCallback(
    (pos: number) => {
      const stageW = Math.max(240, stageWidthRef.current);
      const cardW = Math.max(140, cardWidthRef.current);

      // Compute responsive vinyl-crate spacing so angled flanking cards clear the hero
      // cleanly on desktop while still peeking crisply inside narrow mobile stages.
      const idealGap = cardW * 0.7;
      const stageFitGap = (stageW - cardW * 0.42) * 0.5;
      const firstCardGap = Math.max(
        cardW * 0.36,
        Math.min(idealGap, Math.max(cardW * 0.46, stageFitGap))
      );
      const stackStep = Math.max(26, Math.min(76, Math.round(firstCardGap * 0.31)));

      const fadeStart = shouldLoop ? Math.min(3.05, total / 2 - 0.55) : 3.05;
      const fadeEnd = shouldLoop ? Math.min(3.45, total / 2 - 0.12) : 3.45;

      for (let idx = 0; idx < total; idx++) {
        const el = cardSlotRefs.current[idx];
        if (!el) continue;

        const offset = getShortestOffset(idx, pos, total, shouldLoop);
        const absOffset = Math.abs(offset);
        const sign = Math.sign(offset);
        const sideFactor = Math.min(1, absOffset);

        let translateX = 0;
        if (absOffset <= 1) {
          translateX = offset * firstCardGap;
        } else {
          translateX = sign * (firstCardGap + (absOffset - 1) * stackStep);
        }

        const rotateY = -sign * (sideFactor * 52 + Math.max(0, absOffset - 1) * 2.5);
        const scale = 1 - sideFactor * 0.16 - Math.max(0, absOffset - 1) * 0.025;
        const translateZ = -sideFactor * 95 - Math.max(0, absOffset - 1) * 32;
        const zIndex = Math.round(100 - absOffset * 12);

        // Pure GPU-composited opacity depth (avoids expensive per-frame CSS filter rasterization on mobile WebViews)
        let opacity = Math.max(0.56, 1 - Math.max(0, absOffset - 0.15) * 0.16);
        if (absOffset > fadeStart) {
          const fadeFactor = Math.max(
            0,
            1 - (absOffset - fadeStart) / Math.max(0.05, fadeEnd - fadeStart)
          );
          opacity *= fadeFactor;
        }

        el.style.transform = `translate3d(${translateX.toFixed(2)}px, 0px, ${translateZ.toFixed(
          2
        )}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.zIndex = String(zIndex);
        el.style.opacity = opacity.toFixed(3);
        el.style.pointerEvents =
          opacity > 0.12 && absOffset <= fadeStart + 0.15 ? 'auto' : 'none';
      }
    },
    [shouldLoop, total]
  );

  const syncActiveIndexFromTarget = useCallback(() => {
    if (total <= 0) return;
    const rounded = Math.round(targetPosRef.current);
    const nextIdx = shouldLoop
      ? getWrappedIndex(rounded, total)
      : Math.max(0, Math.min(total - 1, rounded));
    if (nextIdx !== activeIdxRef.current) {
      activeIdxRef.current = nextIdx;
      setActiveIndex(nextIdx);
      onIndexChangeRef.current?.(nextIdx);
    }
  }, [shouldLoop, total]);

  const stopRaf = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const ensureLoopRunning = useCallback(() => {
    if (rafIdRef.current !== null) return;

    const tick = () => {
      if (reducedMotionRef.current) {
        currentPosRef.current = targetPosRef.current;
        applyCardTransforms(currentPosRef.current);
        rafIdRef.current = null;
        return;
      }

      const ease = isDraggingRef.current ? 0.24 : 0.1;
      const diff = targetPosRef.current - currentPosRef.current;

      if (!isDraggingRef.current && Math.abs(diff) < 0.0004) {
        currentPosRef.current = targetPosRef.current;
        applyCardTransforms(currentPosRef.current);
        rafIdRef.current = null;
        return;
      }

      currentPosRef.current += diff * ease;
      applyCardTransforms(currentPosRef.current);
      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyCardTransforms]);

  const scrollToIndex = useCallback(
    (index: number, immediate = false) => {
      if (total <= 0) return;
      const clamped = Math.max(0, Math.min(total - 1, index));
      if (shouldLoop) {
        const baseRound = Math.round(targetPosRef.current);
        const currentWrapped = getWrappedIndex(baseRound, total);
        const shortest = getShortestOffset(clamped, currentWrapped, total, true);
        targetPosRef.current = baseRound + shortest;
      } else {
        targetPosRef.current = clamped;
      }

      if (immediate || reducedMotionRef.current) {
        currentPosRef.current = targetPosRef.current;
        applyCardTransforms(currentPosRef.current);
      } else {
        ensureLoopRunning();
      }
      syncActiveIndexFromTarget();
    },
    [
      applyCardTransforms,
      ensureLoopRunning,
      shouldLoop,
      syncActiveIndexFromTarget,
      total,
    ]
  );

  const step = useCallback(
    (dir: -1 | 1) => {
      if (total <= 1) return;
      const next = clampTargetIfNeeded(Math.round(targetPosRef.current) + dir);
      if (next === targetPosRef.current) return;
      targetPosRef.current = next;
      ensureLoopRunning();
      syncActiveIndexFromTarget();
      onStepInteraction?.(activeIdxRef.current);
    },
    [
      clampTargetIfNeeded,
      ensureLoopRunning,
      onStepInteraction,
      syncActiveIndexFromTarget,
      total,
    ]
  );

  useImperativeHandle(
    ref,
    () => ({
      step,
      scrollToIndex: (index, immediate) => scrollToIndex(index, immediate),
    }),
    [scrollToIndex, step]
  );

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = () => {
      reducedMotionRef.current = mq.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Reset position cleanly when resetKey changes (e.g., switching 8-Ball <-> 9-Ball tour)
  useEffect(() => {
    const startIdx =
      total > 0 ? Math.max(0, Math.min(total - 1, initialIndex)) : 0;
    targetPosRef.current = startIdx;
    currentPosRef.current = startIdx;
    activeIdxRef.current = startIdx;
    setActiveIndex(startIdx);
    applyCardTransforms(startIdx);
    // Intentionally only reset on resetKey or total change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, total]);

  // Measure stage and card box via ResizeObserver
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nextBox = measureCardRef.current({
        width: rect.width,
        height: rect.height,
      });
      stageWidthRef.current = rect.width;
      cardWidthRef.current = Math.max(140, Math.round(nextBox.width));

      setStageSize({
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
      setCardBox({
        width: Math.max(140, Math.round(nextBox.width)),
        height: Math.max(120, Math.round(nextBox.height)),
        vertical: nextBox.vertical,
      });

      applyCardTransforms(currentPosRef.current);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [applyCardTransforms]);

  // Re-apply transforms synchronously before paint whenever windowed slots mount/resize
  useLayoutEffect(() => {
    applyCardTransforms(currentPosRef.current);
  }, [applyCardTransforms, activeIndex, cardBox.width, cardBox.height, items.length]);

  // Optional auto-play support
  useEffect(() => {
    if (autoTimerRef.current !== null) {
      window.clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (!autoPlay || total <= 1) return;

    autoTimerRef.current = window.setInterval(() => {
      if (isDraggingRef.current) return;
      targetPosRef.current = clampTargetIfNeeded(
        Math.round(targetPosRef.current) + 1
      );
      ensureLoopRunning();
      syncActiveIndexFromTarget();
    }, autoPlayIntervalMs);

    return () => {
      if (autoTimerRef.current !== null) {
        window.clearInterval(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [
    autoPlay,
    autoPlayIntervalMs,
    clampTargetIfNeeded,
    ensureLoopRunning,
    syncActiveIndexFromTarget,
    total,
  ]);

  // Non-passive wheel / trackpad horizontal & vertical scrolling with snap-to-nearest settle
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || total <= 1) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      // Cap gigantic trackpad bursts per frame so motion stays legible
      const scaled = Math.max(-0.45, Math.min(0.45, delta * 0.0028));
      targetPosRef.current = clampTargetIfNeeded(targetPosRef.current + scaled);
      ensureLoopRunning();
      syncActiveIndexFromTarget();

      if (wheelSettleTimerRef.current !== null) {
        window.clearTimeout(wheelSettleTimerRef.current);
      }
      wheelSettleTimerRef.current = window.setTimeout(() => {
        targetPosRef.current = clampTargetIfNeeded(
          Math.round(targetPosRef.current)
        );
        ensureLoopRunning();
        syncActiveIndexFromTarget();
      }, 140);
    };

    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      stage.removeEventListener('wheel', onWheel);
      if (wheelSettleTimerRef.current !== null) {
        window.clearTimeout(wheelSettleTimerRef.current);
      }
    };
  }, [clampTargetIfNeeded, ensureLoopRunning, syncActiveIndexFromTarget, total]);

  // Keyboard Left / Right arrows
  useEffect(() => {
    if (disableKeyboard || total <= 1) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disableKeyboard, step, total]);

  // Pointer / touch drag-to-scrub
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragStartXRef.current;
      if (!dragMovedRef.current && Math.abs(dx) > 6) {
        dragMovedRef.current = true;
      }
      if (!dragMovedRef.current) return;

      const sensitivity = stageWidthRef.current < 768 ? 160 : 220;
      targetPosRef.current = clampTargetIfNeeded(
        dragStartPosRef.current - dx / sensitivity
      );
      ensureLoopRunning();
      syncActiveIndexFromTarget();
    };

    const endDrag = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      if (dragMovedRef.current) {
        lastDragEndAtRef.current = performance.now();
        targetPosRef.current = clampTargetIfNeeded(
          Math.round(targetPosRef.current)
        );
        ensureLoopRunning();
        syncActiveIndexFromTarget();
        window.setTimeout(() => {
          dragMovedRef.current = false;
        }, 60);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  }, [clampTargetIfNeeded, ensureLoopRunning, syncActiveIndexFromTarget]);

  // Cleanup rAF on unmount
  useEffect(() => stopRaf, [stopRaf]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    isDraggingRef.current = true;
    dragMovedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartPosRef.current = targetPosRef.current;
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragMovedRef.current || performance.now() - lastDragEndAtRef.current < 80) {
      e.preventDefault();
      e.stopPropagation();
      dragMovedRef.current = false;
    }
  };

  return (
    <div
      ref={stageRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onClickCapture={handleClickCapture}
      style={{
        perspective: '1100px',
        touchAction: 'none',
      }}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none ${className}`}
    >
      {items.map((item, idx) => {
        // Windowed mounting: only mount the active card + 3 flanking cards per side
        // (at most 7 DOM/canvas cards instead of 20+ for instant mobile load & smooth 60fps).
        const windowDist = Math.abs(getShortestOffset(idx, activeIndex, total, shouldLoop));
        if (total > 7 && windowDist > 3.1) {
          cardSlotRefs.current[idx] = null;
          return null;
        }

        const isSelected = idx === activeIndex;
        const centerCard = () => scrollToIndex(idx);

        return (
          <div
            key={getKey(item, idx)}
            ref={(el) => {
              cardSlotRefs.current[idx] = el;
            }}
            onClickCapture={(e) => {
              if (dragMovedRef.current || performance.now() - lastDragEndAtRef.current < 80) {
                e.preventDefault();
                e.stopPropagation();
                return;
              }
              // Clicking any side sleeve rotates it smoothly to center before triggering inner buttons
              if (!isSelected) {
                e.preventDefault();
                e.stopPropagation();
                scrollToIndex(idx);
                onStepInteraction?.(idx);
              }
            }}
            style={{
              width: `${cardBox.width}px`,
              height: `${cardBox.height}px`,
              backfaceVisibility: 'hidden',
              willChange: 'transform, opacity',
              contain: 'layout style',
            }}
            className="absolute"
          >
            {renderItem(item, idx, { isSelected, cardBox, centerCard })}
          </div>
        );
      })}
    </div>
  );
}

export const CoverflowCarousel = forwardRef(CoverflowCarouselInner) as <T>(
  props: CoverflowCarouselProps<T> & {
    ref?: React.ForwardedRef<CoverflowCarouselHandle>;
  }
) => React.ReactElement;
