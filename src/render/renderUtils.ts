/**
 * ============================================================================
 * SHARED RENDER CANVAS & COLOR UTILITIES (`src/render/renderUtils.ts`)
 * ============================================================================
 * Common helpers used by the separated sprite renderers:
 *   - Cues:    `src/render/cueSprites.ts` & `src/render/cue.ts`
 *   - Pockets: `src/render/pockets.ts`
 *   - Tables:  `src/render/tableSprites.ts` & `src/render/table.ts`
 *   - Balls:   `src/render/ballSprites.ts` & `src/render/balls.ts`
 */

export type RenderQuality = 'low' | 'medium' | 'high';

export function createSeededRng(seed: number): () => number {
  let s = Math.abs(Math.floor(seed)) % 233280;
  if (s === 0) s = 1337;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getSafeDpr(dpr?: number): number {
  const raw = dpr ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  return Math.max(1, Math.min(2, raw));
}

export function createCanvas(
  logicalW: number,
  logicalH: number,
  dpr: number,
  supersample = 2
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; scale: number } {
  const scale = dpr * supersample;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(logicalW * scale));
  canvas.height = Math.max(1, Math.round(logicalH * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return { canvas, ctx, scale };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255, 255, 255, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function addQualityGradientStops(
  gradient: CanvasGradient,
  colors: string[],
  quality: RenderQuality
): void {
  const count =
    quality === 'low'
      ? Math.min(3, colors.length)
      : quality === 'medium'
      ? Math.min(4, colors.length)
      : colors.length;
  for (let i = 0; i < count; i++) {
    const sourceIndex = Math.round((i / Math.max(1, count - 1)) * (colors.length - 1));
    gradient.addColorStop(i / Math.max(1, count - 1), colors[sourceIndex]);
  }
}
