import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

export interface PagedGridLayout {
  cols: number;
  rows: number;
}

interface PagedGridProps<T> {
  items: T[];
  getKey: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Minimum pixel size per item used when computeLayout is not supplied */
  minItemWidth?: number;
  minItemHeight?: number;
  maxCols?: number;
  maxRows?: number;
  minCols?: number;
  minRows?: number;
  gap?: number;
  /** Optional custom calculator from container pixel size to grid columns & rows */
  computeLayout?: (rect: { width: number; height: number }) => PagedGridLayout;
  /** Changing this resets to page 0 */
  resetKey?: string | number;
  /** Optional controlled initial page */
  initialPage?: number;
  /** Optional dark/light theme for pagination controls */
  theme?: 'light' | 'dark';
  /** Optional label shown beside page numbers */
  pageLabel?: string;
  /** Optional extra footer element on the left of pagination controls */
  footerLeft?: React.ReactNode;
  emptyState?: React.ReactNode;
  className?: string;
  gridClassName?: string;
}

export function PagedGrid<T>({
  items,
  getKey,
  renderItem,
  minItemWidth = 140,
  minItemHeight = 76,
  maxCols = 4,
  maxRows = 3,
  minCols = 1,
  minRows = 1,
  gap = 8,
  computeLayout,
  resetKey,
  initialPage = 0,
  theme = 'light',
  pageLabel,
  footerLeft,
  emptyState,
  className = '',
  gridClassName = '',
}: PagedGridProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<PagedGridLayout>({
    cols: Math.max(minCols, Math.min(maxCols, 2)),
    rows: Math.max(minRows, Math.min(maxRows, 2)),
  });
  const [page, setPage] = useState<number>(initialPage);

  const computeLayoutRef = useRef(computeLayout);
  computeLayoutRef.current = computeLayout;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      let next: PagedGridLayout;
      if (computeLayoutRef.current) {
        next = computeLayoutRef.current({ width: rect.width, height: rect.height });
      } else {
        const cols = Math.max(
          minCols,
          Math.min(maxCols, Math.floor((rect.width + gap) / (minItemWidth + gap)))
        );
        const rows = Math.max(
          minRows,
          Math.min(maxRows, Math.floor((rect.height + gap) / (minItemHeight + gap)))
        );
        next = { cols, rows };
      }

      setLayout((prev) =>
        prev.cols === next.cols && prev.rows === next.rows ? prev : next
      );
    };

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [gap, maxCols, maxRows, minCols, minItemHeight, minItemWidth, minRows]);

  const pageSize = Math.max(1, layout.cols * layout.rows);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    setPage(0);
  }, [resetKey]);

  useEffect(() => {
    setPage((prev) => Math.max(0, Math.min(totalPages - 1, prev)));
  }, [totalPages]);

  const goPrev = useCallback(() => {
    setPage((p) => {
      if (p <= 0) return 0;
      soundEngine.playUiTap();
      return p - 1;
    });
  }, []);

  const goNext = useCallback(() => {
    setPage((p) => {
      if (p >= totalPages - 1) return p;
      soundEngine.playUiTap();
      return p + 1;
    });
  }, [totalPages]);

  // Horizontal swipe gesture for touch devices
  const swipeRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (totalPages <= 1) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    swipeRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeRef.current.active) return;
    swipeRef.current.active = false;
    const dx = e.clientX - swipeRef.current.x;
    const dy = e.clientY - swipeRef.current.y;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const onPointerCancel = () => {
    swipeRef.current.active = false;
  };

  const visibleItems = useMemo(() => {
    const start = page * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page, pageSize]);

  const btnClasses =
    theme === 'dark'
      ? 'bg-white/10 hover:bg-white/18 border border-white/15 text-white disabled:opacity-30'
      : 'bg-white dark:bg-[#1E2330] hover:bg-[#F4F4F6] dark:hover:bg-[#272D3D] border border-[#E5E5E8] dark:border-white/14 text-[#111111] dark:text-white disabled:opacity-35';

  const pillClasses =
    theme === 'dark'
      ? 'bg-white/10 text-white/90 border border-white/12'
      : 'bg-[#F4F4F6] dark:bg-[#1C202C] text-[#111111] dark:text-[#F3F4F6] border border-[#E5E5E8] dark:border-white/12';

  const showFooter = totalPages > 1 || Boolean(footerLeft);

  return (
    <div className={`flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden ${className}`}>
      <div
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        style={{ touchAction: 'none' }}
        className="flex-1 min-h-0 overflow-hidden"
      >
        {items.length === 0 && emptyState ? (
          <div className="w-full h-full flex items-center justify-center">{emptyState}</div>
        ) : (
          <div
            className={`w-full h-full grid ${gridClassName}`}
            style={{
              gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
              gap: `${gap}px`,
            }}
          >
            {visibleItems.map((item, idx) => (
              <div
                key={getKey(item, page * pageSize + idx)}
                className="min-w-0 min-h-0 flex flex-col"
              >
                {renderItem(item, page * pageSize + idx)}
              </div>
            ))}
          </div>
        )}
      </div>

      {showFooter && (
        <div className="shrink-0 flex items-center justify-between gap-2 min-h-[44px]">
          <div className="min-w-0 flex items-center gap-1.5">
            {footerLeft ?? (
              pageLabel ? (
                <span
                  className={`text-[11px] font-medium truncate ${
                    theme === 'dark' ? 'text-white/65' : 'text-[#8A8A8E] dark:text-[#9CA3AF]'
                  }`}
                >
                  {pageLabel}
                </span>
              ) : null
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                disabled={page === 0}
                aria-label="Previous page"
                className={`press-feedback w-8 h-8 rounded-full flex items-center justify-center cursor-pointer disabled:cursor-not-allowed ${btnClasses}`}
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={2} />
              </button>

              <span
                className={`min-w-[44px] h-7 px-2 rounded-full inline-flex items-center justify-center text-[11px] font-semibold font-num ${pillClasses}`}
              >
                {page + 1} / {totalPages}
              </span>

              <button
                type="button"
                onClick={goNext}
                disabled={page >= totalPages - 1}
                aria-label="Next page"
                className={`press-feedback w-8 h-8 rounded-full flex items-center justify-center cursor-pointer disabled:cursor-not-allowed ${btnClasses}`}
              >
                <ChevronRight className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
