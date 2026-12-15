/**
 * ============================================================================
 * CUE SPRITE RENDERER (`src/render/cueSprites.ts`)
 * ============================================================================
 * Builds and caches 360x34 logical cue stick sprites (butt 14px -> tip 6px):
 *   - Procedural segment finishes (wood grain, burl figure, carbon weave, pearl)
 *   - Custom painted pattern strips (`segmentPatterns`)
 *   - Grip wraps (linen, leather stitching, Irish wrap, grooved rubber)
 *   - Butt inlays (point, spear, diamond, dot, ring) & metallic joint collars
 *   - Ferrule, leather backing, and domed chalked tip
 *
 * Cue design data lives in `src/data/cues/cueCatalog.ts` & `cueTextures.ts`.
 * In-game world-lit overlay & cue shadows live in `src/render/cue.ts`.
 */

import {
  getCueTexture,
  migrateCueSkin,
  type CuePattern,
  type CueSkin,
  type CueTexture,
} from '../data/cues';
import { renderPatternCanvas } from '../data/designPatterns';
import {
  createCanvas,
  createSeededRng,
  getSafeDpr,
  hashString,
  hexToRgba,
  type RenderQuality,
} from './renderUtils';

export const CUE_SPRITE_WIDTH = 360;
export const CUE_SPRITE_HEIGHT = 34;
export const CUE_SPRITE_BUTT_X = 4;
export const CUE_SPRITE_TIP_X = 352;

export const CUE_SEGMENT_BOUNDS: ReadonlyArray<readonly [number, number, number, number]> = [
  [8, 110, 7.0, 6.5],   // Butt / rear sleeve
  [110, 170, 6.5, 6.0], // Wrap / grip zone
  [170, 200, 6.0, 5.4], // Forearm / joint collar lead-in
  [200, 345, 5.4, 3.1], // Tapered shaft
];

const cueSpriteCache = new Map<string, HTMLCanvasElement>();

function drawCueWoodGrain(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  halfMax: number,
  yCenter: number,
  tex: CueTexture,
  grainColor: string,
  rng: () => number
): void {
  const span = x1 - x0;
  const lines = Math.max(2, Math.round(tex.grainScale));
  ctx.strokeStyle = grainColor;
  ctx.lineWidth = 0.45;
  for (let k = 0; k < lines; k++) {
    const yy =
      yCenter -
      halfMax +
      (lines === 1 ? 0 : (k / (lines - 1)) * halfMax * 2) +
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
  tex: CueTexture,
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
  yCenter: number,
  tex: CueTexture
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
  tex: CueTexture,
  rng: () => number
): void {
  const span = x1 - x0;
  const tints = tex.iridescence
    ? [
        hexToRgba(tex.iridescence[0], 0.5),
        hexToRgba(tex.iridescence[1], 0.5),
        'rgba(204, 251, 241, 0.45)',
      ]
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
  tex: CueTexture,
  grainColor: string,
  rng: () => number
): void {
  if (pattern === 'wood' || pattern === 'shaft') {
    drawCueWoodGrain(ctx, x0, x1, halfMax, yCenter, tex, grainColor, rng);
  } else if (pattern === 'burl') {
    drawCueBurl(ctx, x0, x1, halfMax, yCenter, tex, grainColor, rng);
  } else if (pattern === 'carbon' || pattern === 'carbonshaft') {
    drawCueCarbon(ctx, x0, x1, yCenter, tex);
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
  tex: CueTexture,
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

      if (idx === 1) {
        const weave = tex.wrapWeave;
        if (skin.wrapStyle === 'linen' || skin.wrapStyle === 'rubber') {
          ctx.strokeStyle =
            skin.wrapStyle === 'rubber'
              ? `rgba(255, 255, 255, ${0.08 + weave * 0.18})`
              : `rgba(255, 255, 255, ${0.05 + weave * 0.14})`;
          ctx.lineWidth = skin.wrapStyle === 'rubber' ? 1 : 0.75;
          const step = Math.max(
            1.2,
            (skin.wrapStyle === 'rubber' ? 2.5 : 2) * (1.4 - weave * 0.6)
          );
          for (let k = x0 - 4; k < x1; k += step) {
            ctx.beginPath();
            ctx.moveTo(k, y - 8);
            ctx.lineTo(k + 4, y + 8);
            ctx.stroke();
          }
          if (skin.wrapStyle === 'rubber') {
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

    if (idx === 1) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(x0, y - hMax, 0.9, hMax * 2);
      ctx.fillRect(x1 - 0.9, y - hMax, 0.9, hMax * 2);
    }

    if (tex.iridescence && (seg.pattern === 'pearl' || seg.pattern === 'gloss')) {
      const irid = ctx.createLinearGradient(x0, y - hMax, x1, y + hMax);
      irid.addColorStop(0, hexToRgba(tex.iridescence[0], 0.32));
      irid.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
      irid.addColorStop(1, hexToRgba(tex.iridescence[1], 0.32));
      ctx.fillStyle = irid;
      ctx.fillRect(x0, y - hMax, x1 - x0, hMax * 2);
    }

    if (includeLit) {
      drawCueCylinderShade(ctx, x0, x1, h0, h1, y, tex, seg.specular ?? 0.5);
    }
    ctx.restore();
  });

  drawCueSegmentInlays(ctx, skin, y, true);

  ctx.fillStyle = skin.ringColor;
  ctx.fillRect(167, y - 6.0, 2.5, 12);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(166.6, y - 6.0, 0.45, 12);
  ctx.fillRect(169.5, y - 6.0, 0.45, 12);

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
        ctx.fillStyle = tex.jointRing === 'brass' ? '#c8a03c' : '#9aa5b4';
      }
      ctx.fillRect(rx, y - hh, 2.8, wh);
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

  // Ivory ferrule (x = 345..348.2)
  ctx.fillStyle = tex.ferruleTint;
  ctx.fillRect(345, y - 3.1, 3.2, 6.2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(344.7, y - 3.1, 0.35, 6.2);

  // Leather pad (x = 348.2..349.1) + domed chalked tip (x = 349.1..352)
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

export function prewarmCueSprite(
  skin: CueSkin,
  dpr?: number,
  quality: RenderQuality = 'high'
): void {
  getCueSprite(skin, dpr, quality, quality !== 'high');
}
