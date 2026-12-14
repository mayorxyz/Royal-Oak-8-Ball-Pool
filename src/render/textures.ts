import {
  BALL_RADIUS,
  CORNER_CUT,
  HEAD_STRING_X,
  OUTER_HEIGHT,
  OUTER_WIDTH,
  RAIL_THICKNESS,
  SIDE_CUT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from '../engine/constants';
import { POCKETS } from '../engine/pockets';
import {
  BallSetSkin,
  CuePattern,
  CueSkin,
  TableClothSkin,
  migrateBallSetSkin,
  migrateCueSkin,
  migrateTableSkin,
} from '../data/skins';
import type { WorldTableSkin } from '../data/worldTables';
import { getBallTexture, getCueTexture, getTableTexture } from '../data/skinTextures';
import { renderCarvingCanvas, renderPatternCanvas } from '../data/designPatterns';
import {
  getBallFillTexture,
  getFullBallLatLonTexture,
  type DesignedBallSet,
} from '../data/ballDesigns';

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

function createCanvas(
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

// ============================================================================
// CUE SPRITE CACHE (360 x 34 logical reference: butt 14px -> tip 6px)
// ============================================================================

export const CUE_SPRITE_WIDTH = 360;
export const CUE_SPRITE_HEIGHT = 34;
export const CUE_SPRITE_BUTT_X = 4;
export const CUE_SPRITE_TIP_X = 352;

export const CUE_SEGMENT_BOUNDS: ReadonlyArray<readonly [number, number, number, number]> = [
  [8, 110, 7.0, 6.5],
  [110, 170, 6.5, 6.0],
  [170, 200, 6.0, 5.4],
  [200, 345, 5.4, 3.1],
];

const cueSpriteCache = new Map<string, HTMLCanvasElement>();

function hexToRgba(hex: string, alpha: number): string {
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

function drawCueWoodGrain(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  halfMax: number,
  yCenter: number,
  tex: ReturnType<typeof getCueTexture>,
  grainColor: string,
  rng: () => number
): void {
  const span = x1 - x0;
  const lines = Math.max(2, Math.round(tex.grainScale));
  ctx.strokeStyle = grainColor;
  ctx.lineWidth = 0.45;
  for (let k = 0; k < lines; k++) {
    const yy =
      yCenter - halfMax + (lines === 1 ? 0 : (k / (lines - 1)) * halfMax * 2) +
      (rng() - 0.5) * 1.2;
    const wob = Math.max(0.4, halfMax * 0.9 * tex.grainWobble);
    ctx.globalAlpha = tex.grainContrast * (0.3 + rng() * 0.5);
    ctx.beginPath();
    ctx.moveTo(x0, yy);
    ctx.bezierCurveTo(
      x0 + span / 3,
      yy + (rng() - 0.5) * wob,
      x0 + (2 * span) / 3,
      yy + (rng() - 0.5) * wob,
      x1,
      yy + (rng() - 0.5) * wob * 0.5
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawCueBurl(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  halfMax: number,
  yCenter: number,
  tex: ReturnType<typeof getCueTexture>,
  grainColor: string,
  rng: () => number
): void {
  const span = x1 - x0;
  const scale = tex.patternScale;
  const count = Math.max(12, Math.round(42 * scale));
  ctx.fillStyle = grainColor;
  for (let k = 0; k < count; k++) {
    ctx.globalAlpha = tex.grainContrast * (0.25 + rng() * 0.45);
    ctx.beginPath();
    ctx.ellipse(
      x0 + rng() * span,
      yCenter - halfMax + rng() * halfMax * 2,
      (1 + rng() * 2.1) * scale,
      (0.6 + rng() * 1.1) * scale,
      rng() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCueCarbon(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  halfMax: number,
  yCenter: number,
  tex: ReturnType<typeof getCueTexture>
): void {
  const scale = Math.max(0.4, tex.patternScale);
  const step = Math.max(1.5, 3 / scale);
  const length = 16 * scale;
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.05 + tex.grainContrast * 0.09})`;
  ctx.lineWidth = 0.85;
  for (let k = x0 - length; k < x1; k += step) {
    ctx.beginPath();
    ctx.moveTo(k, yCenter - 8);
    ctx.lineTo(k + length, yCenter + 8);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(0, 0, 0, ${0.08 + tex.grainContrast * 0.08})`;
  for (let k = x0 - length; k < x1; k += step * 2) {
    ctx.beginPath();
    ctx.moveTo(k + length * 0.75, yCenter - 8);
    ctx.lineTo(k, yCenter + 8);
    ctx.stroke();
  }
}

function drawCuePearl(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  halfMax: number,
  yCenter: number,
  tex: ReturnType<typeof getCueTexture>,
  rng: () => number
): void {
  const span = x1 - x0;
  const tints = tex.iridescence
    ? [hexToRgba(tex.iridescence[0], 0.5), hexToRgba(tex.iridescence[1], 0.5), 'rgba(204, 251, 241, 0.45)']
    : ['rgba(199, 210, 254, 0.5)', 'rgba(253, 230, 255, 0.5)', 'rgba(204, 251, 241, 0.5)'];
  const count = Math.max(10, Math.round(25 * tex.patternScale));
  for (let k = 0; k < count; k++) {
    ctx.fillStyle = tints[k % 3];
    ctx.beginPath();
    ctx.ellipse(
      x0 + rng() * span,
      yCenter - halfMax + rng() * halfMax * 2,
      3 + rng() * 5,
      1 + rng() * 2,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
}

function drawCueSegmentPattern(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  halfMax: number,
  yCenter: number,
  pattern: CuePattern,
  tex: ReturnType<typeof getCueTexture>,
  grainColor: string,
  rng: () => number
): void {
  if (pattern === 'wood' || pattern === 'shaft') {
    drawCueWoodGrain(ctx, x0, x1, halfMax, yCenter, tex, grainColor, rng);
  } else if (pattern === 'burl') {
    drawCueBurl(ctx, x0, x1, halfMax, yCenter, tex, grainColor, rng);
  } else if (pattern === 'carbon' || pattern === 'carbonshaft') {
    drawCueCarbon(ctx, x0, x1, halfMax, yCenter, tex);
  } else if (pattern === 'pearl') {
    drawCuePearl(ctx, x0, x1, halfMax, yCenter, tex, rng);
  }
}

function drawCueCylinderShade(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  h0: number,
  h1: number,
  yCenter: number,
  tex: ReturnType<typeof getCueTexture>,
  specular: number
): void {
  const hMax = Math.max(h0, h1);
  const top = yCenter - hMax;
  const bot = yCenter + hMax;
  const height = bot - top;

  const shade = tex.edgeShade;
  const edgeGrad = ctx.createLinearGradient(0, top, 0, bot);
  edgeGrad.addColorStop(0, `rgba(0, 0, 0, ${0.4 * shade})`);
  edgeGrad.addColorStop(0.16, 'rgba(0, 0, 0, 0)');
  edgeGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  edgeGrad.addColorStop(0.82, 'rgba(0, 0, 0, 0)');
  edgeGrad.addColorStop(1, `rgba(0, 0, 0, ${0.62 * shade})`);
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(x0, top, x1 - x0, height);

  const gloss = Math.min(1, tex.gloss * (0.4 + specular) * 1.3);
  if (gloss > 0.03) {
    const bandH = Math.max(0.8, height * tex.glossWidth * 0.55);
    const bandY = top + height * 0.27;
    const bg = ctx.createLinearGradient(0, bandY - bandH * 0.5, 0, bandY + bandH * 0.5);
    bg.addColorStop(0, 'rgba(255, 255, 255, 0)');
    bg.addColorStop(0.5, `rgba(255, 255, 255, ${0.55 * gloss})`);
    bg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(x0, bandY - bandH * 0.5, x1 - x0, bandH);

    if (tex.clearcoat) {
      const cH = bandH * 1.9;
      const cY = top + height * 0.17;
      const cg = ctx.createLinearGradient(0, cY - cH * 0.5, 0, cY + cH * 0.5);
      cg.addColorStop(0, 'rgba(255, 255, 255, 0)');
      cg.addColorStop(0.5, `rgba(255, 255, 255, ${0.18 * gloss})`);
      cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(x0, cY - cH * 0.5, x1 - x0, cH);
    }
  }
}

function drawCueSegmentInlays(
  ctx: CanvasRenderingContext2D,
  skin: Required<CueSkin>,
  y: number,
  detailed: boolean
): void {
  const inlayColor = skin.inlayColor || skin.ringColor;
  ctx.fillStyle = inlayColor;
  const strokeBevel = detailed ? 'rgba(0, 0, 0, 0.36)' : '';

  if (skin.inlay === 'point') {
    for (const side of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(70, y - 6.6 + side * 13.2);
      ctx.lineTo(110, y - 6.5 + side * 13);
      ctx.lineTo(110, y - (side ? -1 : 1) * 1.5);
      ctx.closePath();
      ctx.fill();
      if (detailed) {
        ctx.strokeStyle = strokeBevel;
        ctx.lineWidth = 0.55;
        ctx.stroke();
      }
    }
  } else if (skin.inlay === 'spear') {
    for (let k = 0; k < 3; k++) {
      const cx = 40 + k * 24;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx + 8, y - 3);
      ctx.lineTo(cx + 16, y);
      ctx.lineTo(cx + 8, y + 3);
      ctx.closePath();
      ctx.fill();
      if (detailed) {
        ctx.strokeStyle = strokeBevel;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  } else if (skin.inlay === 'diamond') {
    for (let k = 0; k < 4; k++) {
      const cx = 30 + k * 20;
      ctx.beginPath();
      ctx.moveTo(cx, y - 3.5);
      ctx.lineTo(cx + 3.5, y);
      ctx.lineTo(cx, y + 3.5);
      ctx.lineTo(cx - 3.5, y);
      ctx.closePath();
      ctx.fill();
      if (detailed) {
        ctx.strokeStyle = strokeBevel;
        ctx.lineWidth = 0.45;
        ctx.stroke();
      }
    }
  } else if (skin.inlay === 'dot') {
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(28 + k * 17, y, 2, 0, Math.PI * 2);
      ctx.fill();
      if (detailed) {
        ctx.strokeStyle = strokeBevel;
        ctx.lineWidth = 0.45;
        ctx.stroke();
      }
    }
  } else {
    // ring
    for (const rx of [40, 75]) {
      ctx.fillRect(rx, y - 6.7, 2.2, 13.4);
      if (detailed) {
        ctx.fillStyle = strokeBevel;
        ctx.fillRect(rx - 0.35, y - 6.7, 0.35, 13.4);
        ctx.fillRect(rx + 2.2, y - 6.7, 0.35, 13.4);
        ctx.fillStyle = inlayColor;
      }
    }
  }
}

export function getCueSprite(
  rawSkin: CueSkin,
  dpr?: number,
  quality: RenderQuality = 'high',
  bakedLighting = quality !== 'high'
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const skin = migrateCueSkin(rawSkin);
  const includeLit = quality === 'low' ? false : bakedLighting;
  const key =
    quality === 'low'
      ? `${skin.id}@${d}:low`
      : `${skin.id}@${d}:${quality}:${includeLit ? 'lit' : 'base'}`;
  const cached = cueSpriteCache.get(key);
  if (cached) return cached;

  const supersample = quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2;
  const { canvas, ctx } = createCanvas(CUE_SPRITE_WIDTH, CUE_SPRITE_HEIGHT, d, supersample);
  const y = CUE_SPRITE_HEIGHT / 2;
  const tex = getCueTexture(skin.id);
  const bounds = CUE_SEGMENT_BOUNDS;

  if (quality === 'low') {
    skin.segments.forEach((seg, idx) => {
      const [x0, x1, h0, h1] = bounds[idx];
      ctx.beginPath();
      ctx.moveTo(x0, y - h0);
      ctx.lineTo(x1, y - h1);
      ctx.lineTo(x1, y + h1);
      ctx.lineTo(x0, y + h0);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
    });

    drawCueSegmentInlays(ctx, skin, y, false);

    ctx.fillStyle = skin.ringColor;
    ctx.fillRect(167, y - 6.0, 2.5, 12);

    if (tex.jointRing !== 'none') {
      ctx.fillStyle = tex.jointRing === 'brass' ? '#c9a227' : '#cbd5e1';
      ctx.fillRect(109, y - 6.5, 2.6, 13);
      ctx.fillRect(198.6, y - 5.4, 2.6, 10.8);
    }

    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.roundRect(4, y - 7, 4, 14, [2, 0, 0, 2]);
    ctx.fill();

    ctx.fillStyle = tex.ferruleTint;
    ctx.fillRect(345, y - 3.1, 3.2, 6.2);

    ctx.fillStyle = skin.tipColor || '#3b6ea5';
    ctx.beginPath();
    ctx.roundRect(348, y - 3, 4, 6, [0, 2, 2, 0]);
    ctx.fill();

    cueSpriteCache.set(key, canvas);
    return canvas;
  }

  skin.segments.forEach((seg, idx) => {
    const [x0, x1, h0, h1] = bounds[idx];
    const rng = createSeededRng(hashString(skin.id) + idx * 97 + skin.price * 7 + 3);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y - h0);
    ctx.lineTo(x1, y - h1);
    ctx.lineTo(x1, y + h1);
    ctx.lineTo(x0, y + h0);
    ctx.closePath();
    ctx.fillStyle = seg.color;
    ctx.fill();
    ctx.clip();

    const hMax = Math.max(h0, h1);
    const segmentSpec = skin.segmentPatterns?.[idx] ?? null;

    if (segmentSpec) {
      // Painted 1024x64 strip drawn along the segment, replacing the base wood/gloss texture.
      const strip = renderPatternCanvas(segmentSpec, 1024, 64);
      ctx.drawImage(
        strip as CanvasImageSource,
        0,
        0,
        1024,
        64,
        x0,
        y - hMax,
        x1 - x0,
        hMax * 2
      );
    } else {
      drawCueSegmentPattern(ctx, x0, x1, hMax, y, seg.pattern, tex, seg.grainColor ?? '#000000', rng);

      // Wrap pattern inside wrap zone (segment 1)
      if (idx === 1) {
        const weave = tex.wrapWeave;
        if (skin.wrapStyle === 'linen' || skin.wrapStyle === 'rubber') {
          ctx.strokeStyle =
            skin.wrapStyle === 'rubber'
              ? `rgba(255, 255, 255, ${0.08 + weave * 0.18})`
              : `rgba(255, 255, 255, ${0.05 + weave * 0.14})`;
          ctx.lineWidth = skin.wrapStyle === 'rubber' ? 1 : 0.75;
          const step = Math.max(1.2, (skin.wrapStyle === 'rubber' ? 2.5 : 2) * (1.4 - weave * 0.6));
          for (let k = x0 - 4; k < x1; k += step) {
            ctx.beginPath();
            ctx.moveTo(k, y - 8);
            ctx.lineTo(k + 4, y + 8);
            ctx.stroke();
          }
          if (skin.wrapStyle === 'rubber') {
            // Subtle tactile grip grooves across rubber wrap
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
            ctx.lineWidth = 0.6;
            for (let gx = x0 + 6; gx < x1 - 4; gx += 6) {
              ctx.beginPath();
              ctx.moveTo(gx, y - hMax);
              ctx.lineTo(gx, y + hMax);
              ctx.stroke();
            }
          } else if (skin.wrapStyle === 'linen' && weave > 0.35) {
            ctx.strokeStyle = `rgba(0, 0, 0, ${0.06 + weave * 0.1})`;
            for (let k = x0 - 4; k < x1; k += step * 2) {
              ctx.beginPath();
              ctx.moveTo(k + 4, y - 8);
              ctx.lineTo(k, y + 8);
              ctx.stroke();
            }
          }
        } else if (skin.wrapStyle === 'leather') {
          ctx.strokeStyle = tex.wrapStitch ?? `rgba(255, 255, 255, ${0.1 + weave * 0.28})`;
          ctx.lineWidth = 0.85;
          ctx.setLineDash([2, 2]);
          for (const row of [y - hMax * 0.28, y + hMax * 0.28]) {
            ctx.beginPath();
            ctx.moveTo(x0, row);
            ctx.lineTo(x1, row);
            ctx.stroke();
          }
          ctx.setLineDash([]);
        } else if (skin.wrapStyle === 'irish') {
          ctx.fillStyle = skin.ringColor;
          for (let k = x0; k < x1; k += 7) {
            ctx.beginPath();
            ctx.moveTo(k, y - 8);
            ctx.lineTo(k + 2.5, y - 8);
            ctx.lineTo(k + 6.5, y + 8);
            ctx.lineTo(k + 4, y + 8);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
    }

    // Rotation-invariant subtle wood-to-wrap recessed seam shadows
    if (idx === 1) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(x0, y - hMax, 0.9, hMax * 2);
      ctx.fillRect(x1 - 0.9, y - hMax, 0.9, hMax * 2);
    }

    // Pearl iridescence hue shift across the segment
    if (tex.iridescence && (seg.pattern === 'pearl' || seg.pattern === 'gloss')) {
      const irid = ctx.createLinearGradient(x0, y - hMax, x1, y + hMax);
      irid.addColorStop(0, hexToRgba(tex.iridescence[0], 0.32));
      irid.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
      irid.addColorStop(1, hexToRgba(tex.iridescence[1], 0.32));
      ctx.fillStyle = irid;
      ctx.fillRect(x0, y - hMax, x1 - x0, hMax * 2);
    }

    if (includeLit) {
      // Cylinder edge shading, gloss highlight band and clearcoat (fixed studio top-lit view)
      drawCueCylinderShade(ctx, x0, x1, h0, h1, y, tex, seg.specular ?? 0.5);
    }
    ctx.restore();
  });

  // Forearm / butt inlays (over x = 8..110)
  drawCueSegmentInlays(ctx, skin, y, true);

  // Accent ring at wrap & forearm joint with crisp recessed edges
  ctx.fillStyle = skin.ringColor;
  ctx.fillRect(167, y - 6.0, 2.5, 12);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(166.6, y - 6.0, 0.45, 12);
  ctx.fillRect(169.5, y - 6.0, 0.45, 12);

  // Metallic joint rings (steel / brass) at the primary joints
  if (tex.jointRing !== 'none') {
    const ringColors: [string, string, string] =
      tex.jointRing === 'brass'
        ? ['#6d5314', '#f4df9a', '#8a6b1f']
        : ['#4b5563', '#f1f5f9', '#6b7280'];
    const joints: Array<[number, number, number]> = [
      [109, 6.5, 13],
      [198.6, 5.4, 10.8],
    ];
    ctx.save();
    for (const [rx, hh, wh] of joints) {
      if (includeLit) {
        const g = ctx.createLinearGradient(0, y - hh, 0, y + hh);
        g.addColorStop(0, ringColors[0]);
        g.addColorStop(0.45, ringColors[1]);
        g.addColorStop(1, ringColors[2]);
        ctx.fillStyle = g;
      } else {
        // Base neutral metallic silver/brass tone; dynamic specular glint overlaid in drawCueStick
        ctx.fillStyle = tex.jointRing === 'brass' ? '#c8a03c' : '#9aa5b4';
      }
      ctx.fillRect(rx, y - hh, 2.8, wh);
      // Recessed bevel hairline seams on either side of the collar
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fillRect(rx - 0.4, y - hh, 0.4, wh);
      ctx.fillRect(rx + 2.8, y - hh, 0.4, wh);
    }
    ctx.restore();
  }

  // Rubber butt bumper cap (x = 4..8, height 14px) with trim collar at x = 8
  ctx.fillStyle = '#202226';
  ctx.beginPath();
  ctx.roundRect(4, y - 7, 4, 14, [2.2, 0, 0, 2.2]);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(5.2, y - 6.6, 1.1, 13.2);
  ctx.fillStyle = skin.ringColor;
  ctx.fillRect(7.4, y - 7, 0.9, 14);

  // Warm ivory ferrule (x = 345..348.2) with crisp seam grooves
  ctx.fillStyle = tex.ferruleTint;
  ctx.fillRect(345, y - 3.1, 3.2, 6.2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(344.7, y - 3.1, 0.35, 6.2);

  // Layered leather backing (x = 348.2..349.1) + domed chalked tip (x = 349.1..352)
  ctx.fillStyle = '#3c2516';
  ctx.fillRect(348.2, y - 3.05, 0.95, 6.1);

  ctx.fillStyle = skin.tipColor || '#3b6ea5';
  ctx.beginPath();
  ctx.moveTo(349.1, y - 3.0);
  ctx.lineTo(350.6, y - 2.95);
  ctx.quadraticCurveTo(352.3, y - 2.7, 352.2, y);
  ctx.quadraticCurveTo(352.3, y + 2.7, 350.6, y + 2.95);
  ctx.lineTo(349.1, y + 3.0);
  ctx.closePath();
  ctx.fill();

  if (includeLit) {
    // Baked highlight/shade for ferrule & tip in static studio previews
    const tipLit = ctx.createLinearGradient(0, y - 3.1, 0, y + 3.1);
    tipLit.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    tipLit.addColorStop(0.42, 'rgba(255, 255, 255, 0.04)');
    tipLit.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
    ctx.fillStyle = tipLit;
    ctx.fillRect(345, y - 3.1, 7.3, 6.2);
  }

  cueSpriteCache.set(key, canvas);
  return canvas;
}

// ============================================================================
// TABLE SPRITE CACHE (Full 1112 x 612 table + mini preview)
// ============================================================================

const tableSpriteCache = new Map<string, HTMLCanvasElement>();
const miniTableSpriteCache = new Map<string, HTMLCanvasElement>();

function addQualityGradientStops(
  gradient: CanvasGradient,
  colors: string[],
  quality: RenderQuality
): void {
  const count = quality === 'low' ? Math.min(3, colors.length) : quality === 'medium' ? Math.min(4, colors.length) : colors.length;
  for (let i = 0; i < count; i++) {
    const sourceIndex = Math.round((i / Math.max(1, count - 1)) * (colors.length - 1));
    gradient.addColorStop(i / Math.max(1, count - 1), colors[sourceIndex]);
  }
}

function getPocketMetalColors(railTrim: string): string[] {
  const clean = railTrim.replace('#', '');
  const normalized = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const value = Number.parseInt(normalized, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  const goldTrim = red > green * 1.18 && green > blue * 1.12;
  const silverTrim = Math.max(red, green, blue) - Math.min(red, green, blue) < 30 && (red + green + blue) / 3 > 105;

  if (goldTrim) return ['#58451f', '#f7e5a8', railTrim, '#fff3c9', '#57431e'];
  if (silverTrim) return ['#4b5159', '#f2f5f8', railTrim, '#ffffff', '#424850'];
  return ['#342411', '#c4a15b', '#795a2d', '#ddc17e', '#302111'];
}

interface PocketVisualOptions {
  mouthAngle: number;
  isCorner: boolean;
}

function getPocketMouthAngle(px: number, py: number, isCorner: boolean): number {
  if (!isCorner) {
    return py < TABLE_HEIGHT * 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5;
  }
  const dx = px < TABLE_WIDTH * 0.5 ? 1 : -1;
  const dy = py < TABLE_HEIGHT * 0.5 ? 1 : -1;
  return Math.atan2(dy, dx);
}

function normalizeAngle(angle: number): number {
  let a = angle % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a;
}

function strokeArcIntersection(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  arcStart: number,
  arcEnd: number,
  litStart: number,
  litEnd: number
): void {
  // Clamp highlight/shadow arc segment to the visible rail collar span [arcStart, arcEnd] (clockwise).
  const span = normalizeAngle(arcEnd - arcStart);
  const relLitStart = normalizeAngle(litStart - arcStart);
  const litSpan = normalizeAngle(litEnd - litStart);

  const segs: Array<[number, number]> = [];
  if (relLitStart < span) {
    segs.push([relLitStart, Math.min(span, relLitStart + litSpan)]);
  }
  if (relLitStart + litSpan > Math.PI * 2) {
    const wrapEnd = relLitStart + litSpan - Math.PI * 2;
    if (wrapEnd > 0) segs.push([0, Math.min(span, wrapEnd)]);
  }
  for (const [s0, s1] of segs) {
    if (s1 - s0 <= 0.03) continue;
    ctx.beginPath();
    ctx.arc(x, y, r, arcStart + s0, arcStart + s1);
    ctx.stroke();
  }
}

function drawPocketVisual(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  railTrim: string,
  pocketType: 'drop' | 'net' | undefined,
  quality: RenderQuality,
  options: PocketVisualOptions
): void {
  const detail = quality === 'high';
  const metal = getPocketMetalColors(railTrim);
  const ringOuter = radius * 1.15;
  const ringInner = radius * 0.96;
  const lipOuter = radius * 0.89;
  const throatR = radius * 0.32;

  const { mouthAngle, isCorner } = options;
  // Open entry facing the playing surface; collar wraps the rail/back arc behind cushion jaw tips.
  const mouthHalfArc = isCorner ? Math.PI * 0.27 : Math.PI * 0.41;
  const collarStart = mouthAngle + mouthHalfArc - 0.08;
  const collarEnd = mouthAngle + Math.PI * 2 - mouthHalfArc + 0.08;

  // Inner cavity shifts slightly away from top-left light and slightly toward table center.
  const inwardX = Math.cos(mouthAngle);
  const inwardY = Math.sin(mouthAngle);
  const offsetX = radius * 0.09 * 0.70710678 + inwardX * radius * 0.03;
  const offsetY = radius * 0.09 * 0.70710678 + inwardY * radius * 0.03;
  const throatX = x + offsetX;
  const throatY = y + offsetY;
  const rng = createSeededRng(hashString(`${x.toFixed(1)}:${y.toFixed(1)}:${railTrim}`));

  // 1a. Soft oval/radial felt throat drop-off (no sharp pie-slice corners)
  const entryX = x + inwardX * (radius * 0.52);
  const entryY = y + inwardY * (radius * 0.52);
  const entryGrad = ctx.createRadialGradient(
    entryX - inwardX * (radius * 0.12),
    entryY - inwardY * (radius * 0.12),
    radius * 0.35,
    entryX,
    entryY,
    radius * 1.18
  );
  addQualityGradientStops(
    entryGrad,
    ['rgba(0, 0, 0, 0.34)', 'rgba(0, 0, 0, 0.15)', 'rgba(0, 0, 0, 0.04)', 'rgba(0, 0, 0, 0)'],
    quality
  );
  ctx.beginPath();
  ctx.arc(entryX, entryY, radius * 1.18, 0, Math.PI * 2);
  ctx.fillStyle = entryGrad;
  ctx.fill();

  // 1b. Cut-out contact shadow spreading smoothly onto wood rail & collar perimeter.
  const shadowR = radius * 1.34;
  const shadow = ctx.createRadialGradient(
    x + 2.0,
    y + 2.6,
    radius * 0.76,
    x + 2.0,
    y + 2.6,
    shadowR
  );
  addQualityGradientStops(
    shadow,
    ['rgba(0, 0, 0, 0.54)', 'rgba(0, 0, 0, 0.22)', 'rgba(0, 0, 0, 0)'],
    quality
  );
  ctx.beginPath();
  ctx.arc(x + 2.0, y + 2.6, shadowR, 0, Math.PI * 2);
  ctx.fillStyle = shadow;
  ctx.fill();

  // 2. Rail-side metallic/leather collar wrapping the cutout seamlessly behind curved cushion jaws.
  const metalGrad = ctx.createLinearGradient(
    x - ringOuter,
    y - ringOuter,
    x + ringOuter,
    y + ringOuter
  );
  metalGrad.addColorStop(0, metal[1]);
  metalGrad.addColorStop(0.34, metal[3] ?? metal[2]);
  metalGrad.addColorStop(0.58, metal[2]);
  metalGrad.addColorStop(1, metal[0]);

  ctx.beginPath();
  ctx.arc(x, y, ringOuter, collarStart, collarEnd, false);
  ctx.arc(x, y, ringInner, collarEnd, collarStart, true);
  ctx.closePath();
  ctx.fillStyle = metalGrad;
  ctx.fill();

  // Outer specular highlight (top-left) and bevel shadow (bottom-right) along visible collar span.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1;
  strokeArcIntersection(ctx, x, y, ringOuter - 0.6, collarStart, collarEnd, Math.PI * 1.0, Math.PI * 1.58);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 1;
  strokeArcIntersection(ctx, x, y, ringOuter - 0.6, collarStart, collarEnd, Math.PI * 0.0, Math.PI * 0.58);

  // Subtle 1px highlight on the inner metal edge facing the bottom-right key-lit side.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 0.85;
  strokeArcIntersection(ctx, x, y, ringInner + 0.5, collarStart, collarEnd, Math.PI * 0.08, Math.PI * 0.62);

  // 3. Recessed inner lip: deeper along rail collar, softly feathered into felt on entry side.
  const lip = ctx.createLinearGradient(x - ringInner, y - ringInner, x + ringInner, y + ringInner);
  addQualityGradientStops(lip, ['#050608', '#23262b', '#08090c'], quality);
  ctx.beginPath();
  ctx.arc(x, y, ringInner, collarStart - 0.08, collarEnd + 0.08, false);
  ctx.arc(x, y, lipOuter, collarEnd + 0.08, collarStart - 0.08, true);
  ctx.closePath();
  ctx.fillStyle = lip;
  ctx.fill();

  // Soft beveled slate rim around the entry mouth so felt blends smoothly into the drop.
  const slateLip = ctx.createRadialGradient(x, y, lipOuter * 0.88, x, y, ringInner * 1.03);
  slateLip.addColorStop(0, 'rgba(6, 7, 10, 0.92)');
  slateLip.addColorStop(0.55, 'rgba(10, 12, 16, 0.45)');
  slateLip.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.beginPath();
  ctx.arc(x, y, ringInner * 1.03, 0, Math.PI * 2);
  ctx.fillStyle = slateLip;
  ctx.fill();

  // 4. Deep pocket cavity: smooth multi-stop depth gradient (no concentric stepped bands).
  const cavityGrad = ctx.createRadialGradient(
    throatX,
    throatY,
    throatR * 0.15,
    x + offsetX * 0.25,
    y + offsetY * 0.25,
    lipOuter
  );
  addQualityGradientStops(
    cavityGrad,
    ['#010102', '#040507', '#0a0c0f', '#15181d', '#22262c'],
    quality
  );
  ctx.beginPath();
  ctx.arc(x, y, lipOuter, 0, Math.PI * 2);
  ctx.fillStyle = cavityGrad;
  ctx.fill();

  // Smooth upper-left overhang occlusion + faint inner crescent highlight inside the cavity.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, lipOuter, 0, Math.PI * 2);
  ctx.clip();

  const overhangGrad = ctx.createRadialGradient(
    x + radius * 0.26,
    y + radius * 0.28,
    lipOuter * 0.42,
    x + radius * 0.14,
    y + radius * 0.16,
    lipOuter * 1.15
  );
  overhangGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  overhangGrad.addColorStop(0.62, 'rgba(0, 0, 0, 0.24)');
  overhangGrad.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
  ctx.fillStyle = overhangGrad;
  ctx.fillRect(x - lipOuter - 2, y - lipOuter - 2, lipOuter * 2 + 4, lipOuter * 2 + 4);

  // Subtle reflected rim crescent along lower-right inside wall.
  ctx.beginPath();
  ctx.arc(throatX, throatY, lipOuter * 0.8, Math.PI * 0.12, Math.PI * 0.56);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = Math.max(0.8, radius * 0.045);
  ctx.stroke();

  // 5. Interior lining detail by pocket type (high quality).
  if (detail) {
    if (pocketType === 'net') {
      const cords = 11;
      for (let k = 0; k < cords; k++) {
        const ang = (k / cords) * Math.PI * 2 + 0.18;
        const sx = x + Math.cos(ang) * lipOuter;
        const sy = y + Math.sin(ang) * lipOuter;
        const mx = (sx + throatX) * 0.5 - Math.cos(ang) * radius * 0.05;
        const my = (sy + throatY) * 0.5 - Math.sin(ang) * radius * 0.05;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(mx, my, throatX, throatY);
        ctx.strokeStyle = 'rgba(178, 183, 190, 0.16)';
        ctx.lineWidth = Math.max(0.55, radius * 0.024);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(sx - 0.4, sy - 0.4);
        ctx.quadraticCurveTo(mx - 0.4, my - 0.4, throatX - 0.4, throatY - 0.4);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = Math.max(0.35, radius * 0.012);
        ctx.stroke();
      }
      for (const f of [1.45, 1.9]) {
        ctx.beginPath();
        ctx.arc(throatX, throatY, throatR * f, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(178, 183, 190, 0.11)';
        ctx.lineWidth = Math.max(0.5, radius * 0.018);
        ctx.stroke();
      }
    } else {
      const dots = Math.round(56 + radius * 2.5);
      for (let k = 0; k < dots; k++) {
        const ang = rng() * Math.PI * 2;
        const rr = throatR * 1.1 + Math.sqrt(rng()) * (lipOuter - throatR * 1.1);
        const px = x + Math.cos(ang) * rr;
        const py = y + Math.sin(ang) * rr;
        ctx.fillStyle =
          rng() > 0.5 ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.16)';
        ctx.fillRect(px, py, 1.1, 1.1);
      }
    }
  }
  ctx.restore();

  // 6. Subtle outer collar occlusion where wood frame meets the metal collar.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, ringOuter + radius * 0.02, collarStart, collarEnd, false);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.lineWidth = Math.max(1.1, radius * 0.12);
  ctx.stroke();
  ctx.restore();
}

function drawTablePockets(
  ctx: CanvasRenderingContext2D,
  skin: TableClothSkin | WorldTableSkin,
  quality: RenderQuality
): void {
  for (const pocket of POCKETS) {
    drawPocketVisual(
      ctx,
      pocket.x,
      pocket.y,
      pocket.visualRadius,
      skin.railTrim,
      skin.pocketType,
      quality,
      {
        mouthAngle: getPocketMouthAngle(pocket.x, pocket.y, pocket.isCorner),
        isCorner: pocket.isCorner,
      }
    );
  }
}

/**
 * Single clockwise perimeter enclosing the straight cushion backing (-cushDepth)
 * plus smoothly curved S-fillet cutouts around all 6 recessed pocket collars.
 */
function traceTableBedWithPocketCutouts(
  ctx: CanvasRenderingContext2D,
  cushDepth: number,
  extraPocketR = 0
): void {
  const W = TABLE_WIDTH;
  const H = TABLE_HEIGHT;
  const midX = W * 0.5;

  const tl = POCKETS[0];
  const tm = POCKETS[1];
  const tr = POCKETS[2];
  const bl = POCKETS[3];
  const bm = POCKETS[4];
  const br = POCKETS[5];

  const cornerR = 28.5 + extraPocketR;
  const sideR = 26.2 + extraPocketR;

  const aC = 1.885;  // ~108 deg
  const bC = -0.314; // ~-18 deg
  const cX_a = cornerR * Math.cos(aC); // ~-8.81
  const cY_a = cornerR * Math.sin(aC); // ~+27.11
  const cX_b = cornerR * Math.cos(bC); // ~+27.11
  const cY_b = cornerR * Math.sin(bC); // ~-8.81

  const aS = 3.072; // ~176 deg
  const bS = 0.070; // ~4 deg
  const sX = sideR * Math.cos(bS); // ~26.14
  const sY = sideR * Math.sin(bS); // ~1.83

  ctx.beginPath();
  // Top-Left cutout (from left rail into top rail)
  ctx.moveTo(-cushDepth, 34);
  ctx.bezierCurveTo(-cushDepth, 18, -24, 14, tl.x + cX_a, tl.y + cY_a);
  ctx.arc(tl.x, tl.y, cornerR, aC, bC, false);
  ctx.bezierCurveTo(14, -24, 18, -cushDepth, 34, -cushDepth);

  // Top-Middle cutout
  ctx.lineTo(midX - 38, -cushDepth);
  ctx.bezierCurveTo(midX - 29, -cushDepth, midX - 27, -20, tm.x - sX, tm.y + sY);
  ctx.arc(tm.x, tm.y, sideR, aS, bS, false);
  ctx.bezierCurveTo(midX + 27, -20, midX + 29, -cushDepth, midX + 38, -cushDepth);

  // Top-Right cutout
  ctx.lineTo(W - 34, -cushDepth);
  ctx.bezierCurveTo(W - 18, -cushDepth, W - 14, -24, tr.x - cX_b, tr.y + cY_b);
  ctx.arc(tr.x, tr.y, cornerR, Math.PI - bC, Math.PI - aC, false);
  ctx.bezierCurveTo(W + 24, 14, W + cushDepth, 18, W + cushDepth, 34);

  // Bottom-Right cutout
  ctx.lineTo(W + cushDepth, H - 34);
  ctx.bezierCurveTo(W + cushDepth, H - 18, W + 24, H - 14, br.x - cX_a, br.y - cY_a);
  ctx.arc(br.x, br.y, cornerR, Math.PI + aC, Math.PI + bC, false);
  ctx.bezierCurveTo(W - 14, H + 24, W - 18, H + cushDepth, W - 34, H + cushDepth);

  // Bottom-Middle cutout
  ctx.lineTo(midX + 38, H + cushDepth);
  ctx.bezierCurveTo(midX + 29, H + cushDepth, midX + 27, H + 20, bm.x + sX, bm.y - sY);
  ctx.arc(bm.x, bm.y, sideR, Math.PI + aS, Math.PI + bS, false);
  ctx.bezierCurveTo(midX - 27, H + 20, midX - 29, H + cushDepth, midX - 38, H + cushDepth);

  // Bottom-Left cutout
  ctx.lineTo(34, H + cushDepth);
  ctx.bezierCurveTo(18, H + cushDepth, 14, H + 24, bl.x + cX_b, bl.y - cY_b);
  ctx.arc(bl.x, bl.y, cornerR, -bC, -aC, false);
  ctx.bezierCurveTo(-24, H - 14, -cushDepth, H - 18, -cushDepth, H - 34);

  ctx.closePath();
}

interface CurvedCushionSpec {
  side: 'top' | 'bottom' | 'left' | 'right';
  traceBody: (c: CanvasRenderingContext2D) => void;
  traceNoseEdge: (c: CanvasRenderingContext2D) => void;
}

function buildCurvedCushions(cushDepth: number): CurvedCushionSpec[] {
  const W = TABLE_WIDTH;
  const H = TABLE_HEIGHT;
  const midX = W * 0.5;
  const cornerEndX = 8.1;
  const cornerEndY = -27.8;
  const sideEndX = midX - 26.14;
  const sideEndY = -24.17;

  const makeLongCushion = (
    flipX: boolean,
    flipY: boolean,
    side: 'top' | 'bottom'
  ): CurvedCushionSpec => {
    const tx = (x: number) => (flipX ? W - x : x);
    const ty = (y: number) => (flipY ? H - y : y);
    return {
      side,
      traceBody: (c) => {
        c.beginPath();
        // Start along wood rail edge near corner
        c.moveTo(tx(34), ty(-cushDepth));
        c.lineTo(tx(midX - 38), ty(-cushDepth));
        // Smooth S-curve into side pocket rail cutout
        c.bezierCurveTo(
          tx(midX - 29),
          ty(-cushDepth),
          tx(midX - 27),
          ty(-20),
          tx(sideEndX),
          ty(sideEndY)
        );
        // Smooth curved side jaw into playing surface rail
        c.quadraticCurveTo(tx(477.5), ty(-21.5), tx(475.5), ty(-14));
        c.bezierCurveTo(tx(473.5), ty(-6), tx(472), ty(0), tx(462), ty(0));
        // Straight playing-surface nose
        c.lineTo(tx(CORNER_CUT + 9), ty(0));
        // Smooth curved corner jaw into corner pocket collar
        c.bezierCurveTo(tx(37), ty(0), tx(34), ty(-4), tx(27), ty(-11));
        c.quadraticCurveTo(tx(17), ty(-21), tx(cornerEndX), ty(cornerEndY));
        // Smooth S-curve along corner pocket rail cutout back to wood rail
        c.bezierCurveTo(tx(14), ty(-24), tx(18), ty(-cushDepth), tx(34), ty(-cushDepth));
        c.closePath();
      },
      traceNoseEdge: (c) => {
        c.beginPath();
        c.moveTo(tx(sideEndX), ty(sideEndY));
        c.quadraticCurveTo(tx(477.5), ty(-21.5), tx(475.5), ty(-14));
        c.bezierCurveTo(tx(473.5), ty(-6), tx(472), ty(0), tx(462), ty(0));
        c.lineTo(tx(CORNER_CUT + 9), ty(0));
        c.bezierCurveTo(tx(37), ty(0), tx(34), ty(-4), tx(27), ty(-11));
        c.quadraticCurveTo(tx(17), ty(-21), tx(cornerEndX), ty(cornerEndY));
      },
    };
  };

  const makeShortCushion = (flipX: boolean, side: 'left' | 'right'): CurvedCushionSpec => {
    const tx = (x: number) => (flipX ? W - x : x);
    return {
      side,
      traceBody: (c) => {
        c.beginPath();
        c.moveTo(tx(-cushDepth), 34);
        c.bezierCurveTo(tx(-cushDepth), 18, tx(-24), 14, tx(cornerEndY), 8.1);
        c.quadraticCurveTo(tx(-21), 17, tx(-11), 27);
        c.bezierCurveTo(tx(-4), 34, tx(0), 37, tx(0), CORNER_CUT + 9);
        c.lineTo(tx(0), H - CORNER_CUT - 9);
        c.bezierCurveTo(tx(0), H - 37, tx(-4), H - 34, tx(-11), H - 27);
        c.quadraticCurveTo(tx(-21), H - 17, tx(cornerEndY), H - 8.1);
        c.bezierCurveTo(tx(-24), H - 14, tx(-cushDepth), H - 18, tx(-cushDepth), H - 34);
        c.closePath();
      },
      traceNoseEdge: (c) => {
        c.beginPath();
        c.moveTo(tx(cornerEndY), 8.1);
        c.quadraticCurveTo(tx(-21), 17, tx(-11), 27);
        c.bezierCurveTo(tx(-4), 34, tx(0), 37, tx(0), CORNER_CUT + 9);
        c.lineTo(tx(0), H - CORNER_CUT - 9);
        c.bezierCurveTo(tx(0), H - 37, tx(-4), H - 34, tx(-11), H - 27);
        c.quadraticCurveTo(tx(-21), H - 17, tx(cornerEndY), H - 8.1);
      },
    };
  };

  return [
    makeLongCushion(false, false, 'top'),
    makeLongCushion(true, false, 'top'),
    makeLongCushion(false, true, 'bottom'),
    makeLongCushion(true, true, 'bottom'),
    makeShortCushion(false, 'left'),
    makeShortCushion(true, 'right'),
  ];
}

export function getFullTableSprite(
  rawSkin: TableClothSkin | WorldTableSkin,
  dpr?: number,
  quality: RenderQuality = 'high'
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const isWorld = 'isWorldExclusive' in rawSkin && rawSkin.isWorldExclusive;
  const skin = isWorld ? (rawSkin as WorldTableSkin) : migrateTableSkin(rawSkin);
  const worldSkin = isWorld ? (rawSkin as WorldTableSkin) : undefined;
  const tex = getTableTexture(skin.id);
  const sightColor =
    tex.diamond === 'none' ? null : worldSkin?.diamonds ?? tex.diamondColor;
  const diamondColor = sightColor ?? skin.railTrim;
  const feltPattern = worldSkin?.feltStyle ?? 'plain';
  const railGrain = worldSkin?.railGrain ?? 'walnut';
  const key = `${skin.id}@${d}:${quality}`;
  const cached = tableSpriteCache.get(key);
  if (cached) return cached;

  const { canvas, ctx } = createCanvas(OUTER_WIDTH, OUTER_HEIGHT, d, quality === 'low' ? 1 : 2);
  const rng = createSeededRng(hashString(skin.id) + (skin.price || skin.tierRank * 7) * 13 + 7);
  const cushDepth = 16;
  const curvedCushions = buildCurvedCushions(cushDepth);

  ctx.save();
  ctx.translate(RAIL_THICKNESS, RAIL_THICKNESS);

  if (quality === 'low') {
    // Fast flat 2D table path
    ctx.fillStyle = skin.railWoodDark;
    ctx.beginPath();
    ctx.roundRect(-RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, OUTER_HEIGHT, 24);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    traceTableBedWithPocketCutouts(ctx, cushDepth, -2);
    ctx.clip();
    ctx.fillStyle = skin.feltPrimary;
    ctx.fillRect(-56, -56, OUTER_WIDTH, OUTER_HEIGHT);
    ctx.restore();

    drawTablePockets(ctx, skin, quality);

    // Head / foot spots (the head-string line is intentionally not shown).
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(HEAD_STRING_X, TABLE_HEIGHT * 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(TABLE_WIDTH * 0.75, TABLE_HEIGHT * 0.5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    if (skin.centerLogo) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.font = '600 44px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(skin.centerLogo, TABLE_WIDTH * 0.5, TABLE_HEIGHT * 0.5, TABLE_WIDTH * 0.44);
      ctx.restore();
    }

    ctx.fillStyle = skin.feltSecondary;
    for (const c of curvedCushions) {
      c.traceBody(ctx);
      ctx.fill();
    }

    if (tex.diamond !== 'none') {
      ctx.fillStyle = diamondColor;
      const drawFlatDia = (cx: number, cy: number, s: number) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - s);
        ctx.lineTo(cx + s * 0.72, cy);
        ctx.lineTo(cx, cy + s);
        ctx.lineTo(cx - s * 0.72, cy);
        ctx.closePath();
        ctx.fill();
      };
      const topY = -RAIL_THICKNESS * 0.56;
      const botY = TABLE_HEIGHT + RAIL_THICKNESS * 0.56;
      for (const f of [1 / 8, 2 / 8, 3 / 8, 5 / 8, 6 / 8, 7 / 8]) {
        drawFlatDia(TABLE_WIDTH * f, topY, 3.6);
        drawFlatDia(TABLE_WIDTH * f, botY, 3.6);
      }
      const leftX = -RAIL_THICKNESS * 0.56;
      const rightX = TABLE_WIDTH + RAIL_THICKNESS * 0.56;
      for (const f of [0.33, 0.67]) {
        drawFlatDia(leftX, TABLE_HEIGHT * f, 3.6);
        drawFlatDia(rightX, TABLE_HEIGHT * f, 3.6);
      }
    }

    ctx.restore();
    tableSpriteCache.set(key, canvas);
    return canvas;
  }

  // 1. Beveled Wood Rail Cabinet Frame (Top-Left Light Source)
  ctx.save();
  const woodGrad = ctx.createLinearGradient(
    -RAIL_THICKNESS,
    -RAIL_THICKNESS,
    TABLE_WIDTH + RAIL_THICKNESS,
    TABLE_HEIGHT + RAIL_THICKNESS
  );
  woodGrad.addColorStop(0, skin.railWoodLight);
  woodGrad.addColorStop(0.45, skin.railWoodDark);
  woodGrad.addColorStop(1, skin.railWoodDark);
  ctx.fillStyle = woodGrad;
  ctx.beginPath();
  ctx.roundRect(-RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, OUTER_HEIGHT, 24);
  ctx.fill();
  ctx.clip();

  // Wood grain lines across rails (adapted by railGrain texture)
  const grainAmp = 24 * (tex.railGrainScale / 14);
  ctx.strokeStyle =
    railGrain === 'ash'
      ? 'rgba(110, 90, 60, 0.14)'
      : railGrain === 'ebony'
      ? 'rgba(255, 255, 255, 0.05)'
      : 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = railGrain === 'burl_walnut' ? 1.1 : 1.4;
  const grainLines = Math.round(16 + tex.railGrain * 44);
  for (let k = 0; k < grainLines; k++) {
    const yy = -RAIL_THICKNESS + rng() * OUTER_HEIGHT;
    ctx.beginPath();
    ctx.moveTo(-RAIL_THICKNESS, yy);
    ctx.quadraticCurveTo(
      TABLE_WIDTH * 0.5,
      yy + (rng() - 0.5) * grainAmp,
      TABLE_WIDTH + RAIL_THICKNESS,
      yy + (rng() - 0.5) * grainAmp * 0.4
    );
    ctx.stroke();
  }

  if (railGrain === 'burl_walnut') {
    ctx.fillStyle = 'rgba(25, 10, 4, 0.2)';
    const swirls = Math.round(12 + tex.railGrain * 34);
    for (let k = 0; k < swirls; k++) {
      ctx.beginPath();
      ctx.ellipse(
        -RAIL_THICKNESS + rng() * OUTER_WIDTH,
        -RAIL_THICKNESS + rng() * OUTER_HEIGHT,
        4 + rng() * 8,
        2 + rng() * 3.5,
        rng() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // Carved relief strip (1600x64) tiled along all four rails + directional relief tint
  if (skin.railCarving) {
    const strip = renderCarvingCanvas(skin.railCarving, 1600, 64);
    const src = strip as CanvasImageSource;
    const tileH = RAIL_THICKNESS;
    const drawRail = (tx: number, ty: number, len: number, rot: number) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.drawImage(src, 0, 0, 1600, 64, 0, 0, len, tileH);
      ctx.restore();
    };
    drawRail(-RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, 0);
    drawRail(-RAIL_THICKNESS, TABLE_HEIGHT, OUTER_WIDTH, 0);
    drawRail(0, 0, TABLE_HEIGHT, Math.PI / 2);
    drawRail(TABLE_WIDTH, TABLE_HEIGHT, TABLE_HEIGHT, -Math.PI / 2);
  }

  // Top-left bevel highlight & bottom-right bevel shadow on outer cabinet
  const railBevelGrad = ctx.createLinearGradient(
    -RAIL_THICKNESS,
    -RAIL_THICKNESS,
    TABLE_WIDTH + RAIL_THICKNESS,
    TABLE_HEIGHT + RAIL_THICKNESS
  );
  railBevelGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.1 + tex.railGloss * 0.12).toFixed(3)})`);
  railBevelGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
  railBevelGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
  railBevelGrad.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
  ctx.fillStyle = railBevelGrad;
  ctx.fillRect(-RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, OUTER_HEIGHT);

  // Outer chamfer highlight (top & left) and shadow (bottom & right)
  ctx.lineWidth = 3;
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.14 + tex.railGloss * 0.14).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(-RAIL_THICKNESS + 2, TABLE_HEIGHT + RAIL_THICKNESS - 18);
  ctx.lineTo(-RAIL_THICKNESS + 2, -RAIL_THICKNESS + 18);
  ctx.quadraticCurveTo(-RAIL_THICKNESS + 2, -RAIL_THICKNESS + 2, -RAIL_THICKNESS + 18, -RAIL_THICKNESS + 2);
  ctx.lineTo(TABLE_WIDTH + RAIL_THICKNESS - 18, -RAIL_THICKNESS + 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.moveTo(TABLE_WIDTH + RAIL_THICKNESS - 2, -RAIL_THICKNESS + 18);
  ctx.lineTo(TABLE_WIDTH + RAIL_THICKNESS - 2, TABLE_HEIGHT + RAIL_THICKNESS - 18);
  ctx.quadraticCurveTo(TABLE_WIDTH + RAIL_THICKNESS - 2, TABLE_HEIGHT + RAIL_THICKNESS - 2, TABLE_WIDTH + RAIL_THICKNESS - 18, TABLE_HEIGHT + RAIL_THICKNESS - 2);
  ctx.lineTo(-RAIL_THICKNESS + 18, TABLE_HEIGHT + RAIL_THICKNESS - 2);
  ctx.stroke();

  // Subtle brass/trim hairline inlay along rail frame if desired
  ctx.strokeStyle = hexToRgba(skin.railTrim, 0.22);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-RAIL_THICKNESS + 7, -RAIL_THICKNESS + 7, OUTER_WIDTH - 14, OUTER_HEIGHT - 14, 19);
  ctx.stroke();

  // Inner cabinet lip recess wrapping cushions and curved pocket collar cutouts
  ctx.save();
  traceTableBedWithPocketCutouts(ctx, cushDepth, 0.8);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // 2. Felt playfield base + pocket entry throats + pattern + directional parlor light + AO
  ctx.save();
  traceTableBedWithPocketCutouts(ctx, cushDepth, -2);
  ctx.clip();

  ctx.fillStyle = skin.feltPrimary;
  ctx.fillRect(-56, -56, OUTER_WIDTH, OUTER_HEIGHT);

  // Procedural cloth pattern over feltPrimary (covers bed & pocket throats cleanly)
  if (skin.feltPattern) {
    const cloth = renderPatternCanvas(skin.feltPattern, TABLE_WIDTH, TABLE_HEIGHT);
    const baseOpacity = skin.feltPattern.opacity ?? 0.5;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, baseOpacity * 0.6));
    ctx.drawImage(
      cloth as CanvasImageSource,
      0,
      0,
      TABLE_WIDTH,
      TABLE_HEIGHT,
      -56,
      -56,
      OUTER_WIDTH,
      OUTER_HEIGHT
    );
    ctx.restore();
  }

  // Overhead light pool (slightly biased top-left to unify with directional lighting)
  if (tex.lightPool > 0.01) {
    const pool = ctx.createRadialGradient(
      TABLE_WIDTH * 0.46,
      TABLE_HEIGHT * 0.44,
      0,
      TABLE_WIDTH * 0.5,
      TABLE_HEIGHT * 0.5,
      TABLE_WIDTH * tex.lightRadius * 0.64
    );
    pool.addColorStop(0, `rgba(255, 255, 255, ${tex.lightPool * 0.11})`);
    pool.addColorStop(0.55, `rgba(255, 255, 255, ${tex.lightPool * 0.04})`);
    pool.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(-56, -56, OUTER_WIDTH, OUTER_HEIGHT);
  }

  // Lighter worn lane along the long axis of the table
  if (tex.centerWear > 0.01) {
    const wear = ctx.createLinearGradient(0, 0, 0, TABLE_HEIGHT);
    wear.addColorStop(0, 'rgba(255, 255, 255, 0)');
    wear.addColorStop(0.5, `rgba(255, 255, 255, ${tex.centerWear * 0.22})`);
    wear.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = wear;
    ctx.fillRect(-56, -56, OUTER_WIDTH, OUTER_HEIGHT);
  }

  const vignetteGrad = ctx.createRadialGradient(
    TABLE_WIDTH * 0.5,
    TABLE_HEIGHT * 0.5,
    TABLE_HEIGHT * 0.2,
    TABLE_WIDTH * 0.5,
    TABLE_HEIGHT * 0.5,
    TABLE_WIDTH * 0.65
  );
  vignetteGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignetteGrad.addColorStop(1, `rgba(0, 0, 0, ${skin.vignette})`);
  ctx.fillStyle = vignetteGrad;
  ctx.fillRect(-56, -56, OUTER_WIDTH, OUTER_HEIGHT);

  // Fine cloth weave / nap by feltPattern
  if (feltPattern === 'worsted') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 1;
    for (let x = -TABLE_HEIGHT - 56; x < TABLE_WIDTH + TABLE_HEIGHT + 56; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, -40);
      ctx.lineTo(x + (TABLE_HEIGHT + 80) * 0.45, TABLE_HEIGHT + 40);
      ctx.stroke();
    }
  } else if (feltPattern === 'brushed') {
    for (let k = 0; k < 680; k++) {
      ctx.fillStyle =
        rng() > 0.5 ? 'rgba(255, 255, 255, 0.028)' : 'rgba(0, 0, 0, 0.032)';
      ctx.fillRect(-40 + rng() * (TABLE_WIDTH + 80), -40 + rng() * (TABLE_HEIGHT + 80), 4, 1.2);
    }
  }

  // Cross-hatched cloth weave (threads per 100px)
  const weaveStep = Math.max(1.5, 100 / Math.max(1, tex.weaveDensity));
  const weaveAlpha = 0.012 + tex.nap * 0.02;
  ctx.strokeStyle = `rgba(255, 255, 255, ${weaveAlpha.toFixed(3)})`;
  ctx.lineWidth = 0.6;
  for (let x = -40; x < TABLE_WIDTH + 40; x += weaveStep) {
    ctx.beginPath();
    ctx.moveTo(x, -40);
    ctx.lineTo(x, TABLE_HEIGHT + 40);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(0, 0, 0, ${(weaveAlpha * 0.8).toFixed(3)})`;
  for (let yy = -40; yy < TABLE_HEIGHT + 40; yy += weaveStep) {
    ctx.beginPath();
    ctx.moveTo(-40, yy);
    ctx.lineTo(TABLE_WIDTH + 40, yy);
    ctx.stroke();
  }

  // Nap fuzz noise
  const noiseAmt = (skin.feltNoise ?? 0.05) * (0.7 + tex.nap * 0.9);
  const napDots = Math.round(1450 + tex.nap * 1650);
  for (let k = 0; k < napDots; k++) {
    ctx.fillStyle =
      rng() > 0.5
        ? `rgba(255, 255, 255, ${(noiseAmt * 0.8).toFixed(3)})`
        : `rgba(0, 0, 0, ${noiseAmt.toFixed(3)})`;
    ctx.fillRect(-40 + rng() * (TABLE_WIDTH + 80), -40 + rng() * (TABLE_HEIGHT + 80), 1.5, 1.5);
  }

  // Head / foot spots (the head-string line is intentionally not shown).
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.arc(HEAD_STRING_X, TABLE_HEIGHT * 0.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(TABLE_WIDTH * 0.75, TABLE_HEIGHT * 0.5, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Center table logo (e.g. "MAYOR CUP")
  if (skin.centerLogo) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.font = '600 44px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(skin.centerLogo, TABLE_WIDTH * 0.5, TABLE_HEIGHT * 0.5, TABLE_WIDTH * 0.44);
    ctx.restore();
  }

  // Soft Felt Ambient Occlusion (AO) band along the 4 cushions (stronger top & left under top-left light)
  const aoTop = 0.22 + tex.cushionShade * 0.24;
  const aoBot = 0.12 + tex.cushionShade * 0.14;
  const topAO = ctx.createLinearGradient(0, 0, 0, 18);
  topAO.addColorStop(0, `rgba(0, 0, 0, ${aoTop.toFixed(3)})`);
  topAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, TABLE_WIDTH, 18);

  const leftAO = ctx.createLinearGradient(0, 0, 18, 0);
  leftAO.addColorStop(0, `rgba(0, 0, 0, ${aoTop.toFixed(3)})`);
  leftAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = leftAO;
  ctx.fillRect(0, 0, 18, TABLE_HEIGHT);

  const botAO = ctx.createLinearGradient(0, TABLE_HEIGHT, 0, TABLE_HEIGHT - 12);
  botAO.addColorStop(0, `rgba(0, 0, 0, ${aoBot.toFixed(3)})`);
  botAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = botAO;
  ctx.fillRect(0, TABLE_HEIGHT - 12, TABLE_WIDTH, 12);

  const rightAO = ctx.createLinearGradient(TABLE_WIDTH, 0, TABLE_WIDTH - 12, 0);
  rightAO.addColorStop(0, `rgba(0, 0, 0, ${aoBot.toFixed(3)})`);
  rightAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rightAO;
  ctx.fillRect(TABLE_WIDTH - 12, 0, 12, TABLE_HEIGHT);
  ctx.restore();

  // Pocket cut-outs are baked once into this cached table canvas. Drawing them
  // before the cushion lips lets the cushion tips overlap the metal ring.
  drawTablePockets(ctx, skin, quality);

  // 3. Smoothly curved cushion walls with directional nose gradient + seamless pocket entry creases
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const c of curvedCushions) {
    let grad: CanvasGradient;
    if (c.side === 'top') {
      grad = ctx.createLinearGradient(0, -cushDepth, 0, 0);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.04)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
    } else if (c.side === 'left') {
      grad = ctx.createLinearGradient(-cushDepth, 0, 0, 0);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.04)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
    } else if (c.side === 'bottom') {
      grad = ctx.createLinearGradient(0, TABLE_HEIGHT + cushDepth, 0, TABLE_HEIGHT);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.22)');
      grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.06)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.14)');
    } else {
      grad = ctx.createLinearGradient(TABLE_WIDTH + cushDepth, 0, TABLE_WIDTH, 0);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.22)');
      grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.06)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.14)');
    }

    c.traceBody(ctx);
    ctx.fillStyle = skin.feltSecondary;
    ctx.fill();
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft bevel shading along the curved jaw-to-nose boundary (continuous, no sharp corners)
    const lit = c.side === 'bottom' || c.side === 'right';
    ctx.save();
    c.traceBody(ctx);
    ctx.clip();
    c.traceNoseEdge(ctx);
    ctx.strokeStyle = lit ? 'rgba(0, 0, 0, 0.26)' : 'rgba(0, 0, 0, 0.42)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    c.traceNoseEdge(ctx);
    ctx.strokeStyle = lit ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 4. Embossed diamond rail sights (6 per long rail, 2 per short rail)
  if (tex.diamond !== 'none') {
    ctx.save();
    const drawDiamond = (cx: number, cy: number, size: number) => {
      // Drop shadow cast bottom-right inside recessed mortise
      ctx.beginPath();
      ctx.moveTo(cx + 0.6, cy - size + 0.2);
      ctx.lineTo(cx + size * 0.8 + 0.6, cy + 0.8);
      ctx.lineTo(cx + 0.6, cy + size + 1.2);
      ctx.lineTo(cx - size * 0.8 + 0.6, cy + 0.8);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fill();

      // Main inlay bead
      ctx.beginPath();
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx + size * 0.72, cy);
      ctx.lineTo(cx, cy + size);
      ctx.lineTo(cx - size * 0.72, cy);
      ctx.closePath();
      ctx.fillStyle = diamondColor;
      ctx.fill();

      // Top-left bevel highlight facet
      ctx.beginPath();
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx + size * 0.2, cy - size * 0.15);
      ctx.lineTo(cx - size * 0.15, cy + size * 0.2);
      ctx.lineTo(cx - size * 0.72, cy);
      ctx.closePath();
      ctx.fillStyle =
        tex.diamond === 'brass' ? 'rgba(255, 246, 200, 0.65)' : 'rgba(255, 255, 255, 0.72)';
      ctx.fill();
    };

    const topY = -RAIL_THICKNESS * 0.56;
    const botY = TABLE_HEIGHT + RAIL_THICKNESS * 0.56;
    for (const f of [1 / 8, 2 / 8, 3 / 8, 5 / 8, 6 / 8, 7 / 8]) {
      drawDiamond(TABLE_WIDTH * f, topY, 3.9);
      drawDiamond(TABLE_WIDTH * f, botY, 3.9);
    }
    const leftX = -RAIL_THICKNESS * 0.56;
    const rightX = TABLE_WIDTH + RAIL_THICKNESS * 0.56;
    for (const f of [0.33, 0.67]) {
      drawDiamond(leftX, TABLE_HEIGHT * f, 3.9);
      drawDiamond(rightX, TABLE_HEIGHT * f, 3.9);
    }
    ctx.restore();
  }

  ctx.restore();

  tableSpriteCache.set(key, canvas);
  return canvas;
}

export function getMiniTableSprite(
  rawSkin: TableClothSkin | WorldTableSkin,
  width: number,
  height: number,
  dpr?: number
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const isWorld = 'isWorldExclusive' in rawSkin && rawSkin.isWorldExclusive;
  const skin = isWorld ? (rawSkin as WorldTableSkin) : migrateTableSkin(rawSkin);
  const worldSkin = isWorld ? (rawSkin as WorldTableSkin) : undefined;
  const tex = getTableTexture(skin.id);
  const diamondColor =
    tex.diamond === 'none' ? skin.railTrim : worldSkin?.diamonds ?? tex.diamondColor;
  const w = Math.round(width);
  const h = Math.round(height);
  const key = `${skin.id}:${w}x${h}@${d}`;
  const cached = miniTableSpriteCache.get(key);
  if (cached) return cached;

  const { canvas, ctx } = createCanvas(w, h, d);
  const rng = createSeededRng(hashString(skin.id) + (skin.price || skin.tierRank * 7) * 17 + 11);

  const rail = Math.max(8, Math.round(Math.min(w, h) * 0.12));
  const feltX = rail;
  const feltY = rail;
  const feltW = w - rail * 2;
  const feltH = h - rail * 2;

  // Wood rails + grain + top sheen
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 8);
  ctx.fillStyle = skin.railWoodLight;
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 0.7;
  for (let k = 0; k < 22; k++) {
    const yy = rng() * h;
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.quadraticCurveTo(w * 0.5, yy + rng() * 6 - 3, w, yy);
    ctx.stroke();
  }
  // Carved rail strip tiled around the mini preview rails
  if (skin.railCarving) {
    const strip = renderCarvingCanvas(skin.railCarving, 1600, 64);
    const src = strip as CanvasImageSource;
    const tileH = rail;
    const drawRail = (tx: number, ty: number, len: number, rot: number) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.drawImage(src, 0, 0, 1600, 64, 0, 0, len, tileH);
      ctx.restore();
    };
    drawRail(0, 0, w, 0);
    drawRail(0, h - rail, w, 0);
    drawRail(rail, 0, h, Math.PI / 2);
    drawRail(w - rail, h, h, -Math.PI / 2);
  }

  ctx.fillStyle = `rgba(255, 255, 255, ${0.06 + tex.railGloss * 0.14})`;
  ctx.fillRect(0, 0, w, 2);
  ctx.restore();

  // Felt bed + 3px cushion shadow strips + vignette + noise
  ctx.save();
  ctx.fillStyle = skin.feltPrimary;
  ctx.fillRect(feltX, feltY, feltW, feltH);

  if (skin.feltPattern) {
    const cloth = renderPatternCanvas(skin.feltPattern, TABLE_WIDTH, TABLE_HEIGHT);
    const baseOpacity = skin.feltPattern.opacity ?? 0.5;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, baseOpacity * 0.6));
    ctx.drawImage(cloth as CanvasImageSource, 0, 0, TABLE_WIDTH, TABLE_HEIGHT, feltX, feltY, feltW, feltH);
    ctx.restore();
  }

  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    feltH * 0.18,
    w * 0.5,
    h * 0.5,
    w * 0.62
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(0,0,0,${skin.vignette})`);
  ctx.fillStyle = vig;
  ctx.fillRect(feltX, feltY, feltW, feltH);

  ctx.fillStyle = `rgba(0, 0, 0, ${0.08 + tex.cushionShade * 0.3})`;
  ctx.fillRect(feltX, feltY, feltW, 3);
  ctx.fillRect(feltX, feltY + feltH - 3, feltW, 3);
  ctx.fillRect(feltX, feltY, 3, feltH);
  ctx.fillRect(feltX + feltW - 3, feltY, 3, feltH);

  const previewNoise = skin.feltNoise ?? 0.05;
  for (let k = 0; k < 260; k++) {
    ctx.fillStyle =
      rng() > 0.5
        ? `rgba(255, 255, 255, ${(previewNoise * 0.8).toFixed(3)})`
        : `rgba(0, 0, 0, ${previewNoise.toFixed(3)})`;
    ctx.fillRect(feltX + 3 + rng() * (feltW - 6), feltY + 3 + rng() * (feltH - 6), 1, 1);
  }

  // Head string at 1/4
  const headX = feltX + feltW * 0.25;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(headX, feltY + 3);
  ctx.lineTo(headX, feltY + feltH - 3);
  ctx.stroke();

  if (skin.centerLogo) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.font = `600 ${Math.max(10, Math.round(feltH * 0.15))}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(skin.centerLogo, w * 0.5, h * 0.5 + 0.5, feltW * 0.62);
  }
  ctx.restore();

  // Diamonds: 6 per long rail, 2 per short rail
  ctx.fillStyle = diamondColor;
  const drawMiniDiamond = (dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(dx, dy - 2);
    ctx.lineTo(dx + 2, dy);
    ctx.lineTo(dx, dy + 2);
    ctx.lineTo(dx - 2, dy);
    ctx.closePath();
    ctx.fill();
  };
  for (const f of [1 / 8, 2 / 8, 3 / 8, 5 / 8, 6 / 8, 7 / 8]) {
    drawMiniDiamond(feltX + feltW * f, rail * 0.5);
    drawMiniDiamond(feltX + feltW * f, h - rail * 0.5);
  }
  for (const f of [0.33, 0.67]) {
    drawMiniDiamond(rail * 0.5, feltY + feltH * f);
    drawMiniDiamond(w - rail * 0.5, feltY + feltH * f);
  }

  // 6 pockets
  const pR = Math.max(4.5, Math.round(rail * 0.44));
  const pockets: Array<{ px: number; py: number; mouthAngle: number; isCorner: boolean }> = [
    { px: feltX + 1, py: feltY + 1, mouthAngle: Math.PI * 0.25, isCorner: true },
    { px: w * 0.5, py: feltY - 1, mouthAngle: Math.PI * 0.5, isCorner: false },
    { px: feltX + feltW - 1, py: feltY + 1, mouthAngle: Math.PI * 0.75, isCorner: true },
    { px: feltX + 1, py: feltY + feltH - 1, mouthAngle: -Math.PI * 0.25, isCorner: true },
    { px: w * 0.5, py: feltY + feltH + 1, mouthAngle: -Math.PI * 0.5, isCorner: false },
    { px: feltX + feltW - 1, py: feltY + feltH - 1, mouthAngle: -Math.PI * 0.75, isCorner: true },
  ];
  for (const p of pockets) {
    drawPocketVisual(
      ctx,
      p.px,
      p.py,
      pR,
      skin.railTrim,
      skin.pocketType,
      'high',
      { mouthAngle: p.mouthAngle, isCorner: p.isCorner }
    );
  }

  miniTableSpriteCache.set(key, canvas);
  return canvas;
}

// ============================================================================
// BALL SPRITE CACHES (Face sprite + Fixed lighting overlay + Static preview)
// ============================================================================

const ballFaceCache = new Map<string, HTMLCanvasElement>();
const ballLightingCache = new Map<string, HTMLCanvasElement>();
const ballFullCache = new Map<string, HTMLCanvasElement>();
const ballFillCanvasCache = new Map<string, HTMLCanvasElement>();

function getBallFillCanvas(skinId: string, ballId: number, data: ImageData): HTMLCanvasElement {
  const key = `${skinId}:${ballId}`;
  const cached = ballFillCanvasCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = data.width;
  canvas.height = data.height;
  canvas.getContext('2d')!.putImageData(data, 0, 0);
  ballFillCanvasCache.set(key, canvas);
  return canvas;
}

export function getBallFaceSprite(
  rawSkin: BallSetSkin,
  ballId: number,
  radius = BALL_RADIUS,
  dpr?: number
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const skin = migrateBallSetSkin(rawSkin);
  const tex = getBallTexture(skin.id, skin.finish);
  const rKey = Math.round(radius * 10);
  const key = `${skin.id}:${ballId}:${rKey}@${d}`;
  const cached = ballFaceCache.get(key);
  if (cached) return cached;

  const size = radius * 2 + 4;
  const cx = size / 2;
  const cy = size / 2;
  const { canvas, ctx } = createCanvas(size, size, d);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  const colorIdx = ballId > 8 ? ballId - 8 : ballId;
  const col = ballId === 0 ? skin.cueBallColor : skin.colors[colorIdx] ?? '#18181b';
  const isStripe = ballId >= 9;
  const bandHalf = radius * skin.stripeBandWidth;

  ctx.fillStyle = isStripe || ballId === 0 ? skin.cueBallColor : col;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  if (isStripe) {
    const feather = Math.min(0.45, tex.stripeEdgeSoft * 0.3);
    const bandGrad = ctx.createLinearGradient(0, cy - bandHalf, 0, cy + bandHalf);
    bandGrad.addColorStop(0, hexToRgba(col, 0));
    bandGrad.addColorStop(feather, hexToRgba(col, 1));
    bandGrad.addColorStop(1 - feather, hexToRgba(col, 1));
    bandGrad.addColorStop(1, hexToRgba(col, 0));
    ctx.fillStyle = bandGrad;
    ctx.fillRect(cx - radius - 1, cy - bandHalf, radius * 2 + 2, bandHalf * 2);
  }

  // Procedural ball pattern: fills only the coloured region, at limited opacity.
  if (ballId > 0 && skin.ballPattern) {
    const fill = getBallFillTexture(skin as DesignedBallSet, ballId);
    if (fill) {
      const fillCanvas = getBallFillCanvas(skin.id, ballId, fill);
      ctx.save();
      if (isStripe) {
        ctx.beginPath();
        ctx.rect(cx - radius, cy - bandHalf, radius * 2, bandHalf * 2);
        ctx.clip();
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, skin.ballPattern.opacity));
      // 256x128 (2:1) source tiled in two rows to cover the ball at natural aspect.
      const tileW = radius * 2;
      const tileH = radius;
      ctx.drawImage(fillCanvas, cx - radius, cy - tileH, tileW, tileH);
      ctx.drawImage(fillCanvas, cx - radius, cy, tileW, tileH);
      ctx.restore();
    }
  }

  // Orange-peel micro texture (baked once)
  if (tex.bump > 0.01) {
    const rng = createSeededRng(hashString(skin.id + ballId) + 31);
    const dots = Math.round(60 + tex.bump * 260);
    for (let k = 0; k < dots; k++) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * radius;
      ctx.fillStyle =
        rng() > 0.5
          ? `rgba(255, 255, 255, ${tex.bump * 0.05})`
          : `rgba(0, 0, 0, ${tex.bump * 0.06})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 0.6 + rng() * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (ballId > 0) {
    const badgeR = radius * 0.45;
    if (tex.badgeShadow > 0.01) {
      ctx.save();
      ctx.shadowColor = `rgba(0, 0, 0, ${tex.badgeShadow})`;
      ctx.shadowBlur = radius * 0.28;
      ctx.shadowOffsetY = radius * 0.06;
      ctx.beginPath();
      ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = skin.numberBadgeBg;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = skin.numberBadgeBg;
      ctx.fill();
    }

    if (skin.badgeRing) {
      ctx.strokeStyle = skin.badgeRing;
      ctx.lineWidth = Math.max(0.8, radius * 0.075);
      ctx.stroke();
    }

    ctx.fillStyle = tex.numberInk;
    const fontFamily =
      skin.numberFont === 'mono'
        ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
        : 'Inter, system-ui, sans-serif';
    ctx.font = `700 ${Math.max(7, Math.round(radius * 0.56))}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.font =
      '700 ' +
      Math.round(radius * 0.9) +
      'px ' +
      (skin.numberFont === 'mono' ? 'monospace' : 'sans-serif');
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ballId), cx, cy + 0.5);
  } else if (skin.cueBallMark === 'red-dot') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx + radius * 0.25, cy + radius * 0.12, radius * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ballFaceCache.set(key, canvas);
  return canvas;
}

export function getBallLightingSprite(
  rawSkin: BallSetSkin,
  radius = BALL_RADIUS,
  dpr?: number
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const skin = migrateBallSetSkin(rawSkin);
  const tex = getBallTexture(skin.id, skin.finish);
  const rKey = Math.round(radius * 10);
  const key = `${skin.id}:${rKey}@${d}`;
  const cached = ballLightingCache.get(key);
  if (cached) return cached;

  const size = radius * 2 + 4;
  const cx = size / 2;
  const cy = size / 2;
  const { canvas, ctx } = createCanvas(size, size, d);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  if (skin.finish === 'pearl') {
    ctx.fillStyle = 'rgba(200, 210, 255, 0.18)';
    ctx.beginPath();
    ctx.arc(cx - radius * 0.3, cy + radius * 0.3, radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (skin.finish === 'metallic') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(cx - radius, cy - radius * 0.2, radius * 2, radius * 0.18);
  }

  // Faint environment reflection (upper sky + lower horizon)
  if (tex.reflection > 0.01) {
    const sky = ctx.createLinearGradient(0, cy - radius, 0, cy + radius * 0.2);
    sky.addColorStop(0, `rgba(255, 255, 255, ${0.32 * tex.reflection})`);
    sky.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sky;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 1.2);

    const horizon = ctx.createLinearGradient(0, cy + radius * 0.32, 0, cy + radius * 0.66);
    horizon.addColorStop(0, 'rgba(255, 255, 255, 0)');
    horizon.addColorStop(0.5, `rgba(255, 255, 255, ${0.18 * tex.reflection})`);
    horizon.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = horizon;
    ctx.fillRect(cx - radius, cy + radius * 0.32, radius * 2, radius * 0.34);
  }

  // Offset bottom-right rim shadow crescent (terminator darkening)
  const rimAlpha = tex.shadeDark * 0.6;
  ctx.fillStyle = `rgba(0, 0, 0, ${rimAlpha})`;
  ctx.beginPath();
  ctx.arc(cx + radius * 0.25, cy + radius * 0.25, radius, 0, Math.PI * 2);
  ctx.arc(cx, cy, radius * 1.4, 0, Math.PI * 2, true);
  ctx.fill();

  // Subtle spherical depth vignette
  const grad = ctx.createRadialGradient(
    cx - radius * 0.3,
    cy - radius * 0.3,
    radius * 0.1,
    cx,
    cy,
    radius
  );
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, `rgba(0, 0, 0, ${tex.shadeDark * 0.5})`);
  ctx.fillStyle = grad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Cool rim-light edge reflection
  if (tex.rimLight > 0.01) {
    const rim = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius);
    rim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rim.addColorStop(0.85, `rgba(180, 215, 255, ${0.18 * tex.rimLight})`);
    rim.addColorStop(1, `rgba(160, 200, 255, ${0.4 * tex.rimLight})`);
    ctx.fillStyle = rim;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  // Orange-peel bump speckle
  if (tex.bump > 0.01) {
    const rng = createSeededRng(hashString(skin.id) + 57);
    const dots = Math.round(40 + tex.bump * 220);
    for (let k = 0; k < dots; k++) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * radius;
      ctx.fillStyle =
        rng() > 0.5
          ? `rgba(255, 255, 255, ${tex.bump * 0.06})`
          : `rgba(0, 0, 0, ${tex.bump * 0.07})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 0.6 + rng() * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Specular highlight (strength / size from texture, radial falloff)
  const specR = Math.max(0.5, radius * tex.specularSize);
  const specX = cx - radius * 0.35;
  const specY = cy - radius * 0.38;
  const specGrad = ctx.createRadialGradient(specX, specY, 0, specX, specY, specR);
  specGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * tex.specular})`);
  specGrad.addColorStop(0.45, `rgba(255, 255, 255, ${0.52 * tex.specular})`);
  specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = specGrad;
  ctx.beginPath();
  ctx.arc(specX, specY, specR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ballLightingCache.set(key, canvas);
  return canvas;
}

export function getFullBallSprite(
  rawSkin: BallSetSkin,
  ballId: number,
  radius = BALL_RADIUS,
  dpr?: number
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const skin = migrateBallSetSkin(rawSkin);
  const rKey = Math.round(radius * 10);
  const key = `${skin.id}:${ballId}:${rKey}@${d}`;
  const cached = ballFullCache.get(key);
  if (cached) return cached;

  const size = radius * 2 + 4;
  const { canvas, ctx } = createCanvas(size, size, d);
  const face = getBallFaceSprite(skin, ballId, radius, d);
  const lighting = getBallLightingSprite(skin, radius, d);

  ctx.drawImage(face, 0, 0, size, size);
  ctx.drawImage(lighting, 0, 0, size, size);

  ballFullCache.set(key, canvas);
  return canvas;
}

const ballFlatCache = new Map<string, HTMLCanvasElement>();

/**
 * Crisp flat 2D ball sprite for Low graphics quality mode.
 */
export function getFlatBallSprite(
  rawSkin: BallSetSkin,
  ballId: number,
  radius = BALL_RADIUS,
  dpr?: number
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const skin = migrateBallSetSkin(rawSkin);
  const tex = getBallTexture(skin.id, skin.finish);
  const rKey = Math.round(radius * 10);
  const key = `flat:${skin.id}:${ballId}:${rKey}@${d}`;
  const cached = ballFlatCache.get(key);
  if (cached) return cached;

  const size = radius * 2 + 4;
  const cx = size / 2;
  const cy = size / 2;
  const { canvas, ctx } = createCanvas(size, size, d, 1);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  const colorIdx = ballId > 8 ? ballId - 8 : ballId;
  const col = ballId === 0 ? skin.cueBallColor : skin.colors[colorIdx] ?? '#18181b';
  const isStripe = ballId >= 9;
  const bandHalf = radius * skin.stripeBandWidth;

  ctx.fillStyle = isStripe || ballId === 0 ? skin.cueBallColor : col;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  if (isStripe) {
    ctx.fillStyle = col;
    ctx.fillRect(cx - radius - 1, cy - bandHalf, radius * 2 + 2, bandHalf * 2);
  }

  if (ballId > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = skin.numberBadgeBg;
    ctx.fill();
    ctx.fillStyle = tex.numberInk;
    ctx.font = `700 ${Math.round(radius * 0.86)}px ${skin.numberFont === 'mono' ? 'monospace' : 'sans-serif'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ballId), cx, cy + 0.5);
  } else if (skin.cueBallMark === 'red-dot') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx + radius * 0.25, cy + radius * 0.12, radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ballFlatCache.set(key, canvas);
  return canvas;
}

export function getBallEquirectImageData(rawSkin: BallSetSkin, ballId: number): ImageData {
  const skin = migrateBallSetSkin(rawSkin);
  const tex = getBallTexture(skin.id, skin.finish);
  return getFullBallLatLonTexture(skin, ballId, {
    numberInk: tex.numberInk,
    badgeShadow: tex.badgeShadow,
    stripeEdgeSoft: tex.stripeEdgeSoft,
    bump: tex.bump,
  });
}

export function prewarmCueSprite(
  skin: CueSkin,
  dpr?: number,
  quality: RenderQuality = 'high'
): void {
  getCueSprite(skin, dpr, quality, quality !== 'high');
}

export function prewarmTableSprite(
  skin: TableClothSkin | WorldTableSkin,
  dpr?: number
): void {
  // Bake the heavy procedural layers now (on skin select) so match start only
  // has to composite cached canvases.
  if (skin.feltPattern) renderPatternCanvas(skin.feltPattern, TABLE_WIDTH, TABLE_HEIGHT);
  if (skin.railCarving) renderCarvingCanvas(skin.railCarving, 1600, 64);
  getMiniTableSprite(skin, 340, 186, dpr);
}
