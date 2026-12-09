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
}

const CanvasPreviewBox: React.FC<CanvasBoxProps> = ({
  logicalWidth,
  logicalHeight,
  draw,
  deps,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const render = () => {
      const { width } = canvas.getBoundingClientRect();
      if (width <= 0) return;

      // Size the backing store for the rendered CSS width, not just the
      // preview's logical dimensions, so wide previews stay crisp on HiDPI screens.
      const dpr = Math.max(2, getSafeDpr());
      const pixelScale = Math.min(6, Math.max(2, (width / logicalWidth) * dpr));
      canvas.width = Math.round(logicalWidth * pixelScale);
      canvas.height = Math.round(logicalHeight * pixelScale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);
      draw(ctx, logicalWidth, logicalHeight, Math.min(3, pixelScale));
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
  }, [logicalWidth, logicalHeight, ...deps]);

  return (
    <canvas
      ref={canvasRef}
      style={{ aspectRatio: `${logicalWidth} / ${logicalHeight}` }}
      className={`w-full block ${className}`}
    />
  );
};

export const CuePreviewCanvas: React.FC<{
  cue: CueSkin;
  heightClass?: string;
}> = ({ cue, heightClass = '' }) => (
  <div className={`px-3 py-2.5 rounded-[12px] bg-[#F4F4F6] ${heightClass}`}>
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
}> = ({ table, compact = false }) => (
  <div className="rounded-[12px] overflow-hidden bg-[#F4F4F6]">
    <CanvasPreviewBox
      logicalWidth={compact ? 200 : 340}
      logicalHeight={compact ? 114 : 186}
      deps={[table.id, compact]}
      draw={(ctx, w, h, dpr) => drawMiniTablePreview(ctx, table, 0, 0, w, h, dpr)}
    />
  </div>
);

export const BallSetPreviewCanvas: React.FC<{
  ballSet: BallSetSkin;
  tall?: boolean;
}> = ({ ballSet, tall = false }) => (
  <div className="px-2 py-2.5 rounded-[12px] bg-[#F4F4F6]">
    <CanvasPreviewBox
      logicalWidth={360}
      logicalHeight={tall ? 54 : 44}
      deps={[ballSet.id, tall]}
      draw={(ctx, w, h, dpr) => drawBallSetRow(ctx, ballSet, 0, 0, w, h, dpr)}
    />
  </div>
);
