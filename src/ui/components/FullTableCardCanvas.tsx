import React, { useEffect, useRef, useState } from 'react';
import { OUTER_HEIGHT, OUTER_WIDTH, RAIL_THICKNESS } from '../../core/constants';
import type { TableClothSkin } from '../../data/skins';
import { getFullTableSprite, getSafeDpr } from '../../render/textures';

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
}> = ({ skin, width, height, vertical = false, dimmed = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0 || height <= 0) return;

    const dpr = getSafeDpr();
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprite = getFullTableSprite(skin, dpr, 'high');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (vertical) {
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(sprite, -height / 2, -width / 2, height, width);
      ctx.restore();
    } else {
      ctx.drawImage(sprite, 0, 0, width, height);
    }
  }, [skin, width, height, vertical]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        filter: dimmed ? 'saturate(0.4) brightness(0.76)' : undefined,
      }}
      className="block w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    />
  );
};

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
      <FullTableCardCanvas skin={skin} width={box.width} height={box.height} dimmed={dimmed} />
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
