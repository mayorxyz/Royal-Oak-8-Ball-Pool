import React, { useEffect, useRef } from 'react';
import { BallSetSkin, CueSkin, TableClothSkin } from '../../data/skins';
import type { WorldTableSkin } from '../../data/worldTables';
import { drawBallSetRow } from '../../render/balls';
import { drawCueSideProfile } from '../../render/cue';
import { drawMiniTablePreview } from '../../render/table';
import { getSafeDpr } from '../../render/textures';

interface CanvasBoxProps {
  logicalWidth: number;
  logicalHeight: number;
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number, dpr: number) => void;
  deps: unknown[];
  className?: string;
  fill?: boolean;
}

const CanvasPreviewBox: React.FC<CanvasBoxProps> = ({
  logicalWidth,
  logicalHeight,
  draw,
  deps,
  className = '',
  fill = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let lastKey = '';
    const render = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width <= 0) return;

      const dpr = Math.min(1.5, getSafeDpr());
      if (fill) {
        if (height <= 0) return;
        const cssW = Math.max(1, Math.round(width));
        const cssH = Math.max(1, Math.round(height));
        const dimKey = `fill:${cssW}x${cssH}@${dpr}`;
        if (dimKey === lastKey) return;
        lastKey = dimKey;
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);
        draw(ctx, cssW, cssH, dpr);
        return;
      }

      const pixelScale = Math.min(2, Math.max(1, (width / logicalWidth) * dpr));
      const targetW = Math.round(logicalWidth * pixelScale);
      const targetH = Math.round(logicalHeight * pixelScale);
      const dimKey = `fit:${targetW}x${targetH}`;
      if (dimKey === lastKey) return;
      lastKey = dimKey;
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);
      draw(ctx, logicalWidth, logicalHeight, Math.min(1.5, pixelScale));
    };

    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    window.addEventListener('resize', render);
    render();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', render);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logicalWidth, logicalHeight, fill, ...deps]);

  return (
    <canvas
      ref={canvasRef}
      style={fill ? undefined : { aspectRatio: `${logicalWidth} / ${logicalHeight}` }}
      className={`${fill ? 'w-full h-full' : 'w-full'} block ${className}`}
    />
  );
};

export const CuePreviewCanvas: React.FC<{
  cue: CueSkin;
  heightClass?: string;
}> = ({ cue, heightClass = '' }) => (
  <div className={`px-3 py-2.5 rounded-[12px] bg-[#F4F4F6] dark:bg-[#1C202C] border border-transparent dark:border-white/10 ${heightClass}`}>
    <CanvasPreviewBox
      logicalWidth={360}
      logicalHeight={34}
      deps={[cue.id]}
      draw={(ctx, w, h, dpr) => drawCueSideProfile(ctx, cue, 0, 0, w, h, dpr)}
    />
  </div>
);

export const TablePreviewCanvas: React.FC<{
  table: TableClothSkin | WorldTableSkin;
  compact?: boolean;
  fill?: boolean;
}> = ({ table, compact = false, fill = false }) => (
  <div className={fill ? 'w-full h-full overflow-hidden' : 'rounded-[12px] overflow-hidden bg-[#F4F4F6] dark:bg-[#1C202C] border border-transparent dark:border-white/10'}>
    <CanvasPreviewBox
      logicalWidth={compact ? 200 : 340}
      logicalHeight={compact ? 114 : 186}
      fill={fill}
      deps={[table.id, compact, fill]}
      draw={(ctx, w, h, dpr) => drawMiniTablePreview(ctx, table, 0, 0, w, h, dpr)}
    />
  </div>
);

export const BallSetPreviewCanvas: React.FC<{
  ballSet: BallSetSkin;
  tall?: boolean;
}> = ({ ballSet, tall = false }) => (
  <div className="px-2 py-2.5 rounded-[12px] bg-[#F4F4F6] dark:bg-[#1C202C] border border-transparent dark:border-white/10">
    <CanvasPreviewBox
      logicalWidth={360}
      logicalHeight={tall ? 54 : 44}
      deps={[ballSet.id, tall]}
      draw={(ctx, w, h, dpr) => drawBallSetRow(ctx, ballSet, 0, 0, w, h, dpr)}
    />
  </div>
);
