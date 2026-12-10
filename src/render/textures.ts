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
  return Math.max(1, Math.min(3, raw));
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

function drawPocketVisual(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  railTrim: string,
  pocketType: 'drop' | 'net' | undefined,
  quality: RenderQuality,
  ringClip: { x: number; y: number; width: number; height: number }
): void {
  const bandCount = quality === 'high' ? 6 : quality === 'medium' ? 3 : 0;
  const detail = quality === 'high';
  const metal = getPocketMetalColors(railTrim);
  const ringOuter = radius * 1.1;
  const ringInner = radius * 0.97;
  const lipOuter = radius * 0.91;
  const throatR = radius * 0.3;

  // Inner circles shift toward the bottom-right (away from the top-left light)
  // and slightly toward the table centre so the funnel reads as a real tube.
  const inwardX = TABLE_WIDTH * 0.5 - x;
  const inwardY = TABLE_HEIGHT * 0.5 - y;
  const inwardLen = Math.hypot(inwardX, inwardY) || 1;
  const offsetX = radius * 0.1 * 0.70710678 + (inwardX / inwardLen) * radius * 0.02;
  const offsetY = radius * 0.1 * 0.70710678 + (inwardY / inwardLen) * radius * 0.02;
  const throatX = x + offsetX;
  const throatY = y + offsetY;
  const rng = createSeededRng(hashString(`${x.toFixed(1)}:${y.toFixed(1)}:${railTrim}`));

  // 1. Contact shadow offset toward bottom-right so the pocket sits cut into the table.
  const shadowR = radius * 1.34;
  const shadow = ctx.createRadialGradient(
    x + 3.6,
    y + 4.2,
    radius * 0.72,
    x + 3.6,
    y + 4.2,
    shadowR
  );
  addQualityGradientStops(
    shadow,
    ['rgba(0, 0, 0, 0.62)', 'rgba(0, 0, 0, 0.3)', 'rgba(0, 0, 0, 0)'],
    quality
  );
  ctx.beginPath();
  ctx.arc(x + 3.6, y + 4.2, shadowR, 0, Math.PI * 2);
  ctx.fillStyle = shadow;
  ctx.fill();

  // 2. Outer metal ring with a light top-left edge and dark bottom-right edge.
  ctx.save();
  ctx.beginPath();
  ctx.rect(ringClip.x, ringClip.y, ringClip.width, ringClip.height);
  ctx.clip();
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
  ctx.arc(x, y, ringOuter, 0, Math.PI * 2);
  ctx.arc(x, y, ringInner, 0, Math.PI * 2, true);
  ctx.fillStyle = metalGrad;
  ctx.fill('evenodd');

  // 1px specular line along the lit top-left of the ring.
  ctx.beginPath();
  ctx.arc(x, y, ringOuter - 0.6, Math.PI * 1.02, Math.PI * 1.56);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Dark bottom-right bevel counterpart.
  ctx.beginPath();
  ctx.arc(x, y, ringOuter - 0.6, Math.PI * 0.02, Math.PI * 0.56);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Recessed lip / bevel between the ring and the funnel mouth.
  const lip = ctx.createLinearGradient(x - lipOuter, y - lipOuter, x + lipOuter, y + lipOuter);
  addQualityGradientStops(lip, ['#050607', '#2f3237', '#0a0b0d'], quality);
  ctx.beginPath();
  ctx.arc(x, y, ringInner, 0, Math.PI * 2);
  ctx.arc(x, y, lipOuter, 0, Math.PI * 2, true);
  ctx.fillStyle = lip;
  ctx.fill('evenodd');

  if (bandCount === 0) {
    // Low: a single flat gradient tube.
    const flat = ctx.createRadialGradient(
      throatX - radius * 0.12,
      throatY - radius * 0.14,
      radius * 0.02,
      throatX,
      throatY,
      lipOuter
    );
    addQualityGradientStops(flat, ['#030405', '#111318', '#25282d'], quality);
    ctx.beginPath();
    ctx.arc(x, y, lipOuter, 0, Math.PI * 2);
    ctx.fillStyle = flat;
    ctx.fill();
  } else {
    // 3. Funnel walls: nested offset circles leave visible crescent bands that
    //    shrink and darken toward the throat.
    for (let i = 0; i < bandCount; i++) {
      const t = i / bandCount;
      const rr = lipOuter + (throatR - lipOuter) * t;
      const bx = x + offsetX * t;
      const by = y + offsetY * t;
      const lum = Math.round(46 - t * 40);
      ctx.beginPath();
      ctx.arc(bx, by, rr, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${lum}, ${lum + 2}, ${lum + 4})`;
      ctx.fill();

      // Bottom-right wall faces the light: lighter and a little wider.
      ctx.beginPath();
      ctx.arc(bx, by, rr, Math.PI * 0.03, Math.PI * 0.55);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.06 + (1 - t) * 0.06).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, radius * 0.045);
      ctx.stroke();

      // Top-left wall is in shadow: darker and thinner.
      ctx.beginPath();
      ctx.arc(bx, by, rr, Math.PI * 1.02, Math.PI * 1.5);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = Math.max(0.6, radius * 0.022);
      ctx.stroke();
    }

    // 4. Throat: near-black deepest circle with reflected light on the lower-right.
    const throat = ctx.createRadialGradient(
      throatX - radius * 0.05,
      throatY - radius * 0.06,
      radius * 0.01,
      throatX,
      throatY,
      throatR
    );
    addQualityGradientStops(throat, ['#010102', '#060709', '#14171b'], quality);
    ctx.beginPath();
    ctx.arc(throatX, throatY, throatR, 0, Math.PI * 2);
    ctx.fillStyle = throat;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(throatX, throatY, throatR * 0.72, Math.PI * 0.18, Math.PI * 0.52);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
    ctx.lineWidth = Math.max(0.8, throatR * 0.2);
    ctx.stroke();
  }

  // 5. Interior lining detail by pocket type.
  if (detail) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, lipOuter * 0.99, 0, Math.PI * 2);
    ctx.clip();

    if (pocketType === 'net') {
      // Woven cords sagging toward the throat, with a light edge on the lit side.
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
        ctx.strokeStyle = 'rgba(178, 183, 190, 0.2)';
        ctx.lineWidth = Math.max(0.55, radius * 0.025);
        ctx.stroke();
        // Highlight favouring the top-left light.
        ctx.beginPath();
        ctx.moveTo(sx - 0.4, sy - 0.4);
        ctx.quadraticCurveTo(mx - 0.4, my - 0.4, throatX - 0.4, throatY - 0.4);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = Math.max(0.35, radius * 0.012);
        ctx.stroke();
      }
      for (const f of [1.45, 1.9]) {
        ctx.beginPath();
        ctx.arc(throatX, throatY, throatR * f, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(178, 183, 190, 0.14)';
        ctx.lineWidth = Math.max(0.5, radius * 0.02);
        ctx.stroke();
      }
    } else {
      // Leather / rubber lining: fine grain plus a thin seam on the walls.
      const dots = Math.round(70 + radius * 3);
      for (let k = 0; k < dots; k++) {
        const ang = rng() * Math.PI * 2;
        const rr = throatR + Math.sqrt(rng()) * (lipOuter - throatR);
        const px = x + Math.cos(ang) * rr;
        const py = y + Math.sin(ang) * rr;
        ctx.fillStyle =
          rng() > 0.5 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.18)';
        ctx.fillRect(px, py, 1.2, 1.2);
      }
      ctx.beginPath();
      ctx.arc(x, y, lipOuter * 0.78, Math.PI * 0.15, Math.PI * 1.55);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = Math.max(0.7, radius * 0.02);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Reflected-light crescent across the lower-right throat edge.
  ctx.beginPath();
  ctx.arc(x + offsetX * 0.6, y + offsetY * 0.6, lipOuter * 0.82, Math.PI * 0.3, Math.PI * 0.72);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = Math.max(0.8, radius * 0.03);
  ctx.stroke();

  // 6. Edge occlusion: soft ambient shadow where frame and cushions meet the ring.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, ringOuter + radius * 0.03, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.lineWidth = Math.max(1.2, radius * 0.16);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = radius * 0.24;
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
      { x: 0, y: 0, width: TABLE_WIDTH, height: TABLE_HEIGHT }
    );
  }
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
  const midX = TABLE_WIDTH / 2;
  const cushDepth = 15;

  const cushionPolys: Array<{ pts: [number, number][]; side: 'top' | 'bottom' | 'left' | 'right' }> = [
    {
      side: 'top',
      pts: [
        [CORNER_CUT - 12, -cushDepth],
        [midX - SIDE_CUT + 5, -cushDepth],
        [midX - SIDE_CUT, 0],
        [CORNER_CUT, 0],
      ],
    },
    {
      side: 'top',
      pts: [
        [midX + SIDE_CUT - 5, -cushDepth],
        [TABLE_WIDTH - CORNER_CUT + 12, -cushDepth],
        [TABLE_WIDTH - CORNER_CUT, 0],
        [midX + SIDE_CUT, 0],
      ],
    },
    {
      side: 'bottom',
      pts: [
        [CORNER_CUT, TABLE_HEIGHT],
        [midX - SIDE_CUT, TABLE_HEIGHT],
        [midX - SIDE_CUT + 5, TABLE_HEIGHT + cushDepth],
        [CORNER_CUT - 12, TABLE_HEIGHT + cushDepth],
      ],
    },
    {
      side: 'bottom',
      pts: [
        [midX + SIDE_CUT, TABLE_HEIGHT],
        [TABLE_WIDTH - CORNER_CUT, TABLE_HEIGHT],
        [TABLE_WIDTH - CORNER_CUT + 12, TABLE_HEIGHT + cushDepth],
        [midX + SIDE_CUT - 5, TABLE_HEIGHT + cushDepth],
      ],
    },
    {
      side: 'left',
      pts: [
        [-cushDepth, CORNER_CUT - 12],
        [0, CORNER_CUT],
        [0, TABLE_HEIGHT - CORNER_CUT],
        [-cushDepth, TABLE_HEIGHT - CORNER_CUT + 12],
      ],
    },
    {
      side: 'right',
      pts: [
        [TABLE_WIDTH, CORNER_CUT],
        [TABLE_WIDTH + cushDepth, CORNER_CUT - 12],
        [TABLE_WIDTH + cushDepth, TABLE_HEIGHT - CORNER_CUT + 12],
        [TABLE_WIDTH, TABLE_HEIGHT - CORNER_CUT],
      ],
    },
  ];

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

    ctx.fillStyle = skin.feltPrimary;
    ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
    drawTablePockets(ctx, skin, quality);

    // Head string + spots
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(HEAD_STRING_X, 0);
    ctx.lineTo(HEAD_STRING_X, TABLE_HEIGHT);
    ctx.stroke();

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
    for (const c of cushionPolys) {
      ctx.beginPath();
      ctx.moveTo(c.pts[0][0], c.pts[0][1]);
      for (let i = 1; i < c.pts.length; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]);
      ctx.closePath();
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

  // Inner cabinet lip recess around cushion backing (-15px inset)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-cushDepth - 1, -cushDepth - 1, TABLE_WIDTH + cushDepth * 2 + 2, TABLE_HEIGHT + cushDepth * 2 + 2);
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.08 + tex.railGloss * 0.08).toFixed(3)})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-cushDepth - 2, TABLE_HEIGHT + cushDepth + 2);
  ctx.lineTo(TABLE_WIDTH + cushDepth + 2, TABLE_HEIGHT + cushDepth + 2);
  ctx.lineTo(TABLE_WIDTH + cushDepth + 2, -cushDepth - 2);
  ctx.stroke();
  ctx.restore();

  // 2. Felt playfield base + pattern + directional parlor light + AO
  ctx.save();
  ctx.beginPath();
  ctx.rect(-cushDepth, -cushDepth, TABLE_WIDTH + cushDepth * 2, TABLE_HEIGHT + cushDepth * 2);
  ctx.clip();

  ctx.fillStyle = skin.feltPrimary;
  ctx.fillRect(-cushDepth, -cushDepth, TABLE_WIDTH + cushDepth * 2, TABLE_HEIGHT + cushDepth * 2);

  // Procedural cloth pattern over feltPrimary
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
      0,
      0,
      TABLE_WIDTH,
      TABLE_HEIGHT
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
    ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
  }

  // Lighter worn lane along the long axis of the table
  if (tex.centerWear > 0.01) {
    const wear = ctx.createLinearGradient(0, 0, 0, TABLE_HEIGHT);
    wear.addColorStop(0, 'rgba(255, 255, 255, 0)');
    wear.addColorStop(0.5, `rgba(255, 255, 255, ${tex.centerWear * 0.22})`);
    wear.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = wear;
    ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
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
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // Fine cloth weave / nap by feltPattern
  if (feltPattern === 'worsted') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 1;
    for (let x = -TABLE_HEIGHT; x < TABLE_WIDTH + TABLE_HEIGHT; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + TABLE_HEIGHT * 0.45, TABLE_HEIGHT);
      ctx.stroke();
    }
  } else if (feltPattern === 'brushed') {
    for (let k = 0; k < 650; k++) {
      ctx.fillStyle =
        rng() > 0.5 ? 'rgba(255, 255, 255, 0.028)' : 'rgba(0, 0, 0, 0.032)';
      ctx.fillRect(rng() * TABLE_WIDTH, rng() * TABLE_HEIGHT, 4, 1.2);
    }
  }

  // Cross-hatched cloth weave (threads per 100px)
  const weaveStep = Math.max(1.5, 100 / Math.max(1, tex.weaveDensity));
  const weaveAlpha = 0.012 + tex.nap * 0.02;
  ctx.strokeStyle = `rgba(255, 255, 255, ${weaveAlpha.toFixed(3)})`;
  ctx.lineWidth = 0.6;
  for (let x = 0; x < TABLE_WIDTH; x += weaveStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, TABLE_HEIGHT);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(0, 0, 0, ${(weaveAlpha * 0.8).toFixed(3)})`;
  for (let yy = 0; yy < TABLE_HEIGHT; yy += weaveStep) {
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(TABLE_WIDTH, yy);
    ctx.stroke();
  }

  // Nap fuzz noise
  const noiseAmt = (skin.feltNoise ?? 0.05) * (0.7 + tex.nap * 0.9);
  const napDots = Math.round(1400 + tex.nap * 1600);
  for (let k = 0; k < napDots; k++) {
    ctx.fillStyle =
      rng() > 0.5
        ? `rgba(255, 255, 255, ${(noiseAmt * 0.8).toFixed(3)})`
        : `rgba(0, 0, 0, ${noiseAmt.toFixed(3)})`;
    ctx.fillRect(rng() * TABLE_WIDTH, rng() * TABLE_HEIGHT, 1.5, 1.5);
  }

  // Head string (1/4) + head/foot spots
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(HEAD_STRING_X, 0);
  ctx.lineTo(HEAD_STRING_X, TABLE_HEIGHT);
  ctx.stroke();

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

  // 3. Cushion walls with directional nose gradient + darker felt contact line
  ctx.save();
  for (const c of cushionPolys) {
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

    ctx.beginPath();
    ctx.moveTo(c.pts[0][0], c.pts[0][1]);
    for (let i = 1; i < c.pts.length; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = skin.feltSecondary;
    ctx.fill();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Crisp felt-cushion contact crease + directional nose highlight
  const edgeSegments: Array<[number, number, number, number, 'lit' | 'shaded']> = [
    [CORNER_CUT, 0, midX - SIDE_CUT, 0, 'shaded'],
    [midX + SIDE_CUT, 0, TABLE_WIDTH - CORNER_CUT, 0, 'shaded'],
    [CORNER_CUT, TABLE_HEIGHT, midX - SIDE_CUT, TABLE_HEIGHT, 'lit'],
    [midX + SIDE_CUT, TABLE_HEIGHT, TABLE_WIDTH - CORNER_CUT, TABLE_HEIGHT, 'lit'],
    [0, CORNER_CUT, 0, TABLE_HEIGHT - CORNER_CUT, 'shaded'],
    [TABLE_WIDTH, CORNER_CUT, TABLE_WIDTH, TABLE_HEIGHT - CORNER_CUT, 'lit'],
  ];
  for (const [x1, y1, x2, y2, mode] of edgeSegments) {
    ctx.strokeStyle = mode === 'shaded' ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = mode === 'lit' ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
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
  const pockets: Array<[number, number]> = [
    [feltX + 1, feltY + 1],
    [w * 0.5, feltY - 1],
    [feltX + feltW - 1, feltY + 1],
    [feltX + 1, feltY + feltH - 1],
    [w * 0.5, feltY + feltH + 1],
    [feltX + feltW - 1, feltY + feltH - 1],
  ];
  for (const [px, py] of pockets) {
    drawPocketVisual(
      ctx,
      px,
      py,
      pR,
      skin.railTrim,
      skin.pocketType,
      'high',
      { x: feltX, y: feltY, width: feltW, height: feltH }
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
