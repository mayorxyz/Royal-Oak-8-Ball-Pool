import React, { useEffect, useRef, useState } from 'react';
import { OUTER_HEIGHT, OUTER_WIDTH, RAIL_THICKNESS } from '../../core/constants';
import type { TableClothSkin } from '../../data/skins';
import { getCardTableSprite, getSafeDpr } from '../../render/textures';

export const TABLE_ASPECT = OUTER_WIDTH / OUTER_HEIGHT;

export function getTableCardGeometry(width: number, height: number, vertical = false) {
  const shortSide = vertical ? width : height;
  const longSide = vertical ? height : width;
  const cornerRadius = Math.max(8, Math.round((shortSide / OUTER_HEIGHT) * 24));
  const railInsetShort = Math.round((shortSide * (RAIL_THICKNESS + 14)) / OUTER_HEIGHT);
  const railInsetLong = Math.round((longSide * (RAIL_THICKNESS + 14)) / OUTER_WIDTH);
  return {
    cornerRadius,
    feltPadX: vertical ? railInsetShort : railInsetLong,
    feltPadY: vertical ? railInsetLong : railInsetShort,
  };
}

export const FullTableCardCanvas: React.FC<{
  skin: TableClothSkin;
  width: number;
  height: number;
  vertical?: boolean;
  dimmed?: boolean;
  priority?: boolean;
}> = React.memo(({ skin, width, height, vertical = false, dimmed = false, priority = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0 || height <= 0) return;

    let cancelled = false;
    let rafId: number | null = null;
    let timerId: number | null = null;

    const paint = () => {
      if (cancelled) return;
      const cardDpr = Math.min(getSafeDpr(), 1.5);
      canvas.width = Math.max(1, Math.round(width * cardDpr));
      canvas.height = Math.max(1, Math.round(height * cardDpr));

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const longEdgePx = Math.max(width, height) * cardDpr;
      const sprite = getCardTableSprite(skin, longEdgePx);
      ctx.setTransform(cardDpr, 0, 0, cardDpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';

      if (vertical) {
        ctx.save();
        ctx.translate(width / 2, height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(sprite, -height / 2, -width / 2, height, width);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, 0, 0, width, height);
      }
    };

    if (priority) {
      paint();
    } else {
      // Defer flanking card canvas painting by 1 frame so opening Championships / Tournaments
      // renders instantaneously with zero main-thread hitch on mobile phones.
      rafId = window.requestAnimationFrame(() => {
        timerId = window.setTimeout(paint, 16);
      });
    }

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [skin, width, height, vertical, priority]);

  const { cornerRadius } = getTableCardGeometry(width, height, vertical);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: `${cornerRadius}px`,
        background: `radial-gradient(ellipse at 50% 45%, ${skin.feltPrimary} 0%, ${skin.feltSecondary} 72%, ${skin.railWoodDark} 100%)`,
        opacity: dimmed ? 0.78 : 1,
      }}
      className="block w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    />
  );
});

export const ResponsiveFullTableFrame: React.FC<{
  skin: TableClothSkin;
  dimmed?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ skin, dimmed = false, className = '', children }) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ width: number; height: number }>({
    width: 340,
    height: Math.round(340 / TABLE_ASPECT),
  });

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBox({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const { cornerRadius, feltPadX, feltPadY } = getTableCardGeometry(box.width, box.height, false);

  return (
    <div
      ref={frameRef}
      style={{
        aspectRatio: `${OUTER_WIDTH} / ${OUTER_HEIGHT}`,
        borderRadius: `${cornerRadius}px`,
        boxShadow: '0 14px 26px -8px rgba(0, 0, 0, 0.34)',
      }}
      className={`relative w-full select-none ${className}`}
    >
      <FullTableCardCanvas skin={skin} width={box.width} height={box.height} dimmed={dimmed} priority />
      <div
        style={{
          top: `${feltPadY}px`,
          bottom: `${feltPadY}px`,
          left: `${feltPadX}px`,
          right: `${feltPadX}px`,
        }}
        className="absolute flex flex-col overflow-hidden rounded-[8px] text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-black/15 to-black/50"
        />
        <div className="relative z-10 flex-1 min-h-0 flex flex-col">{children}</div>
      </div>
    </div>
  );
};
