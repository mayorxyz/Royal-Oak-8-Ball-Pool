/**
 * ============================================================================
 * TABLE SPRITE RENDERER (`src/render/tableSprites.ts`)
 * ============================================================================
 * Builds and caches full 1112x612 table sprites & mini preview sprites:
 *   - Beveled rail wood cabinet frame, rail grain & carved relief strips
 *   - Baize cloth base, procedural `feltPattern`, nap fuzz & light pool
 *   - Smoothly curved cushion walls & ambient occlusion
 *   - Diamond rail sights & center logo watermark
 *   - Delegates all 6 pocket cutouts/visuals to `src/render/pockets.ts`
 *
 * Table designs live in `src/data/tables/`, `worldTables.ts`, and `tournaments/data.ts`.
 */

import {
  CORNER_CUT,
  HEAD_STRING_X,
  OUTER_HEIGHT,
  OUTER_WIDTH,
  RAIL_THICKNESS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from '../engine/constants';
import { renderCarvingCanvas, renderPatternCanvas } from '../data/designPatterns';
import { getTableTexture, migrateTableSkin, type TableClothSkin } from '../data/tables';
import type { WorldTableSkin } from '../data/worldTables';
import { drawCenterLogoWatermark } from './centerLogo';
import { drawPocketVisual, drawTablePockets, traceTableBedWithPocketCutouts } from './pockets';
import {
  createCanvas,
  createSeededRng,
  getSafeDpr,
  hashString,
  hexToRgba,
  type RenderQuality,
} from './renderUtils';

/* [line colour, line width, waviness, line count, knots] for each wood */
const WOOD_GRAIN: Record<string, [string, number, number, number, number]> = {
  oak: ['rgba(40,20,5,0.3)', 1.6, 1, 1, 0],
  walnut: ['rgba(0,0,0,0.28)', 2.2, 2.2, 0.7, 2],
  teak: ['rgba(30,15,0,0.34)', 1, 0.3, 1.5, 0],
  cherry: ['rgba(80,15,5,0.3)', 3.2, 0.8, 0.45, 0],
  ebony: ['rgba(255,255,255,0.08)', 0.8, 0.4, 0.8, 0],
  mesquite: ['rgba(20,8,0,0.34)', 1.8, 3.4, 0.8, 9],
  rosewood: ['rgba(10,0,0,0.42)', 4.5, 2.6, 0.45, 0],
  ash: ['rgba(110,90,60,0.26)', 2.6, 1.6, 0.6, 0],
  smoked_oak: ['rgba(0,0,0,0.45)', 1.4, 1.2, 1.4, 4],
  burl_walnut: ['rgba(25,10,4,0.3)', 1.1, 3, 0.6, 46],
  maple: ['rgba(120,70,20,0.22)', 0.8, 0.6, 1.1, 14],
  wenge: ['rgba(0,0,0,0.5)', 0.7, 0.2, 2.4, 0],
  olive: ['rgba(45,30,0,0.4)', 3, 4.2, 0.55, 6],
  driftwood: ['rgba(30,25,20,0.4)', 2, 1.4, 1, 12],
  purpleheart: ['rgba(75,20,90,0.42)', 2.4, 0.5, 0.9, 0],
  zebrawood: ['rgba(20,8,0,0.6)', 5.5, 1.1, 0.55, 0],
  birch: ['rgba(120,100,70,0.3)', 1.2, 0.8, 0.5, 22],
  mahogany: ['rgba(60,5,0,0.34)', 1.3, 1.8, 1.2, 0],
  padauk: ['rgba(255,110,40,0.24)', 1.8, 2, 1, 3],
  hickory: ['rgba(70,35,5,0.4)', 3.8, 3, 0.35, 8],
};

const MAX_FULL_TABLE_CACHE = 6;
const MAX_CARD_TABLE_CACHE = 12;
const MAX_MINI_TABLE_CACHE = 20;

const tableSpriteCache = new Map<string, HTMLCanvasElement>();
const cardTableSpriteCache = new Map<string, HTMLCanvasElement>();
const miniTableSpriteCache = new Map<string, HTMLCanvasElement>();

let fontCacheEpoch = 0;
if (typeof document !== 'undefined' && document.fonts?.ready) {
  document.fonts.ready
    .then(() => {
      fontCacheEpoch += 1;
      tableSpriteCache.clear();
      cardTableSpriteCache.clear();
      miniTableSpriteCache.clear();
    })
    .catch(() => {
      // Offline / unsupported font loading — system fallbacks already rendered cleanly
    });
}

function lruGet(cache: Map<string, HTMLCanvasElement>, key: string): HTMLCanvasElement | undefined {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
  }
  return hit;
}

function lruSet(
  cache: Map<string, HTMLCanvasElement>,
  key: string,
  canvas: HTMLCanvasElement,
  maxSize: number
): void {
  cache.set(key, canvas);
  while (cache.size > maxSize) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    const evicted = cache.get(oldestKey);
    cache.delete(oldestKey);
    if (evicted) {
      evicted.width = 0;
      evicted.height = 0;
    }
  }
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
        c.moveTo(tx(34), ty(-cushDepth));
        c.lineTo(tx(midX - 38), ty(-cushDepth));
        c.bezierCurveTo(
          tx(midX - 29),
          ty(-cushDepth),
          tx(midX - 27),
          ty(-20),
          tx(sideEndX),
          ty(sideEndY)
        );
        c.quadraticCurveTo(tx(477.5), ty(-21.5), tx(475.5), ty(-14));
        c.bezierCurveTo(tx(473.5), ty(-6), tx(472), ty(0), tx(462), ty(0));
        c.lineTo(tx(CORNER_CUT + 9), ty(0));
        c.bezierCurveTo(tx(37), ty(0), tx(34), ty(-4), tx(27), ty(-11));
        c.quadraticCurveTo(tx(17), ty(-21), tx(cornerEndX), ty(cornerEndY));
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

function buildTableSpriteInternal(
  rawSkin: TableClothSkin | WorldTableSkin,
  effectiveScale: number,
  quality: RenderQuality,
  isCardPreview: boolean,
  cache: Map<string, HTMLCanvasElement>,
  cacheKey: string,
  maxCacheSize: number
): HTMLCanvasElement {
  const cached = lruGet(cache, cacheKey);
  if (cached) return cached;

  const isWorld = 'isWorldExclusive' in rawSkin && rawSkin.isWorldExclusive;
  const skin = isWorld ? (rawSkin as WorldTableSkin) : migrateTableSkin(rawSkin);
  const worldSkin = isWorld ? (rawSkin as WorldTableSkin) : undefined;
  const tex = getTableTexture(skin.id);
  const sightColor =
    tex.diamond === 'none' ? null : worldSkin?.diamonds ?? tex.diamondColor;
  const diamondColor = sightColor ?? skin.railTrim;
  const feltPattern = worldSkin?.feltStyle ?? 'plain';
  const railGrain = worldSkin?.railGrain ?? 'walnut';

  const { canvas, ctx } = createCanvas(OUTER_WIDTH, OUTER_HEIGHT, effectiveScale, 1);
  const rng = createSeededRng(hashString(skin.id) + (skin.price || skin.tierRank * 7) * 13 + 7);
  const cushDepth = 16;
  const curvedCushions = buildCurvedCushions(cushDepth);

  ctx.save();
  ctx.translate(RAIL_THICKNESS, RAIL_THICKNESS);

  if (quality === 'low') {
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

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(HEAD_STRING_X, TABLE_HEIGHT * 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(TABLE_WIDTH * 0.75, TABLE_HEIGHT * 0.5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    if (skin.centerLogo) {
      drawCenterLogoWatermark(
        ctx,
        skin.centerLogo,
        skin.id,
        skin.centerLogoStyle,
        TABLE_WIDTH * 0.5,
        TABLE_HEIGHT * 0.5,
        TABLE_WIDTH * 0.44,
        TABLE_HEIGHT * 0.34
      );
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
    lruSet(cache, cacheKey, canvas, maxCacheSize);
    return canvas;
  }

  // 1. Beveled Wood Rail Cabinet Frame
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

  const [grainColor, grainWidth, waviness, density, knots] = WOOD_GRAIN[railGrain] ?? WOOD_GRAIN.walnut;
  const grainAmp = 24 * (tex.railGrainScale / 14) * waviness;
  ctx.strokeStyle = grainColor;
  ctx.lineWidth = grainWidth;
  const grainLines = Math.round((16 + tex.railGrain * 44) * density);
  for (let k = 0; k < grainLines; k++) {
    const yy = -RAIL_THICKNESS + rng() * OUTER_HEIGHT;
    ctx.beginPath();
    ctx.moveTo(-RAIL_THICKNESS, yy);
    ctx.bezierCurveTo(
      TABLE_WIDTH * 0.3,
      yy + (rng() - 0.5) * grainAmp,
      TABLE_WIDTH * 0.7,
      yy + (rng() - 0.5) * grainAmp,
      TABLE_WIDTH + RAIL_THICKNESS,
      yy + (rng() - 0.5) * grainAmp * 0.4
    );
    ctx.stroke();
  }

  ctx.fillStyle = grainColor;
  for (let k = 0; k < knots * 4; k++) {
    ctx.beginPath();
    ctx.ellipse(
      -RAIL_THICKNESS + rng() * OUTER_WIDTH,
      -RAIL_THICKNESS + rng() * OUTER_HEIGHT,
      3 + rng() * 7,
      1.5 + rng() * 3,
      rng() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  if (skin.railCarving) {
    const carveW = isCardPreview ? 800 : 1600;
    const carveH = isCardPreview ? 32 : 64;
    const strip = renderCarvingCanvas(skin.railCarving, carveW, carveH);
    const src = strip as CanvasImageSource;
    const tileH = RAIL_THICKNESS;
    const drawRail = (tx: number, ty: number, len: number, rot: number) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.drawImage(src, 0, 0, carveW, carveH, 0, 0, len, tileH);
      ctx.restore();
    };
    drawRail(-RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, 0);
    drawRail(-RAIL_THICKNESS, TABLE_HEIGHT, OUTER_WIDTH, 0);
    drawRail(0, 0, TABLE_HEIGHT, Math.PI / 2);
    drawRail(TABLE_WIDTH, TABLE_HEIGHT, TABLE_HEIGHT, -Math.PI / 2);
  }

  for (const [inset, color, width] of [
    [-22, 'rgba(0,0,0,0.55)', 4],
    [-19, 'rgba(255,255,255,0.22)', 1.5],
  ] as Array<[number, string, number]>) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.roundRect(inset, inset, TABLE_WIDTH - inset * 2, TABLE_HEIGHT - inset * 2, 14);
    ctx.stroke();
  }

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

  ctx.lineWidth = 3;
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.14 + tex.railGloss * 0.14).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(-RAIL_THICKNESS + 2, TABLE_HEIGHT + RAIL_THICKNESS - 18);
  ctx.lineTo(-RAIL_THICKNESS + 2, -RAIL_THICKNESS + 18);
  ctx.quadraticCurveTo(
    -RAIL_THICKNESS + 2,
    -RAIL_THICKNESS + 2,
    -RAIL_THICKNESS + 18,
    -RAIL_THICKNESS + 2
  );
  ctx.lineTo(TABLE_WIDTH + RAIL_THICKNESS - 18, -RAIL_THICKNESS + 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.moveTo(TABLE_WIDTH + RAIL_THICKNESS - 2, -RAIL_THICKNESS + 18);
  ctx.lineTo(TABLE_WIDTH + RAIL_THICKNESS - 2, TABLE_HEIGHT + RAIL_THICKNESS - 18);
  ctx.quadraticCurveTo(
    TABLE_WIDTH + RAIL_THICKNESS - 2,
    TABLE_HEIGHT + RAIL_THICKNESS - 2,
    TABLE_WIDTH + RAIL_THICKNESS - 18,
    TABLE_HEIGHT + RAIL_THICKNESS - 2
  );
  ctx.lineTo(-RAIL_THICKNESS + 18, TABLE_HEIGHT + RAIL_THICKNESS - 2);
  ctx.stroke();

  ctx.strokeStyle = hexToRgba(skin.railTrim, 0.22);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-RAIL_THICKNESS + 7, -RAIL_THICKNESS + 7, OUTER_WIDTH - 14, OUTER_HEIGHT - 14, 19);
  ctx.stroke();

  ctx.save();
  traceTableBedWithPocketCutouts(ctx, cushDepth, 0.8);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // 2. Felt Playfield Base + Procedural Cloth Pattern + Lighting + AO
  ctx.save();
  traceTableBedWithPocketCutouts(ctx, cushDepth, -2);
  ctx.clip();

  ctx.fillStyle = skin.feltPrimary;
  ctx.fillRect(-56, -56, OUTER_WIDTH, OUTER_HEIGHT);

  if (skin.feltPattern) {
    const patW = isCardPreview ? Math.round(TABLE_WIDTH * 0.5) : TABLE_WIDTH;
    const patH = isCardPreview ? Math.round(TABLE_HEIGHT * 0.5) : TABLE_HEIGHT;
    const cloth = renderPatternCanvas(skin.feltPattern, patW, patH);
    const baseOpacity = skin.feltPattern.opacity ?? 0.5;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, baseOpacity * 0.6));
    ctx.drawImage(
      cloth as CanvasImageSource,
      0,
      0,
      patW,
      patH,
      0,
      0,
      TABLE_WIDTH,
      TABLE_HEIGHT
    );
    ctx.restore();
  }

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
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.028)' : 'rgba(0, 0, 0, 0.032)';
      ctx.fillRect(
        -40 + rng() * (TABLE_WIDTH + 80),
        -40 + rng() * (TABLE_HEIGHT + 80),
        4,
        1.2
      );
    }
  }

  if (!isCardPreview) {
    const weaveStep = Math.max(2.5, 100 / Math.max(1, tex.weaveDensity));
    const weaveAlpha = 0.012 + tex.nap * 0.02;
    ctx.strokeStyle = `rgba(255, 255, 255, ${weaveAlpha.toFixed(3)})`;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let x = -40; x < TABLE_WIDTH + 40; x += weaveStep) {
      ctx.moveTo(x, -40);
      ctx.lineTo(x, TABLE_HEIGHT + 40);
    }
    ctx.stroke();

    ctx.strokeStyle = `rgba(0, 0, 0, ${(weaveAlpha * 0.8).toFixed(3)})`;
    ctx.beginPath();
    for (let yy = -40; yy < TABLE_HEIGHT + 40; yy += weaveStep) {
      ctx.moveTo(-40, yy);
      ctx.lineTo(TABLE_WIDTH + 40, yy);
    }
    ctx.stroke();
  }

  const noiseAmt = (skin.feltNoise ?? 0.05) * (0.7 + tex.nap * 0.9);
  const napDots = isCardPreview ? 320 : Math.round(900 + tex.nap * 900);
  const halfDots = Math.floor(napDots / 2);
  ctx.fillStyle = `rgba(255, 255, 255, ${(noiseAmt * 0.8).toFixed(3)})`;
  for (let k = 0; k < halfDots; k++) {
    ctx.fillRect(-40 + rng() * (TABLE_WIDTH + 80), -40 + rng() * (TABLE_HEIGHT + 80), 1.5, 1.5);
  }
  ctx.fillStyle = `rgba(0, 0, 0, ${noiseAmt.toFixed(3)})`;
  for (let k = 0; k < halfDots; k++) {
    ctx.fillRect(-40 + rng() * (TABLE_WIDTH + 80), -40 + rng() * (TABLE_HEIGHT + 80), 1.5, 1.5);
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.arc(HEAD_STRING_X, TABLE_HEIGHT * 0.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(TABLE_WIDTH * 0.75, TABLE_HEIGHT * 0.5, 3.5, 0, Math.PI * 2);
  ctx.fill();

  if (skin.centerLogo) {
    drawCenterLogoWatermark(
      ctx,
      skin.centerLogo,
      skin.id,
      skin.centerLogoStyle,
      TABLE_WIDTH * 0.5,
      TABLE_HEIGHT * 0.5,
      TABLE_WIDTH * 0.44,
      TABLE_HEIGHT * 0.34
    );
  }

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

  // 3. Pockets (baked before cushion noses so jaw tips overlap collars cleanly)
  drawTablePockets(ctx, skin, quality);

  // 4. Smoothly Curved Cushion Walls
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
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 9 * effectiveScale;
    ctx.shadowOffsetX = 4 * effectiveScale;
    ctx.shadowOffsetY = 5 * effectiveScale;
    ctx.fillStyle = skin.feltSecondary;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = grad;
    ctx.fill();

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

  // 5. Diamond Rail Sights
  if (tex.diamond !== 'none') {
    ctx.save();
    const drawDiamond = (cx: number, cy: number, size: number) => {
      ctx.beginPath();
      ctx.moveTo(cx + 0.6, cy - size + 0.2);
      ctx.lineTo(cx + size * 0.8 + 0.6, cy + 0.8);
      ctx.lineTo(cx + 0.6, cy + size + 1.2);
      ctx.lineTo(cx - size * 0.8 + 0.6, cy + 0.8);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx + size * 0.72, cy);
      ctx.lineTo(cx, cy + size);
      ctx.lineTo(cx - size * 0.72, cy);
      ctx.closePath();
      ctx.fillStyle = diamondColor;
      ctx.fill();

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

  lruSet(cache, cacheKey, canvas, maxCacheSize);
  return canvas;
}

export function getFullTableSprite(
  rawSkin: TableClothSkin | WorldTableSkin,
  dpr?: number,
  quality: RenderQuality = 'high'
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  // Cap effective sprite scale at 2x (2224x1224) instead of 4x (4448x2448 = 43MB!)
  // so mobile WebViews never hit VRAM pressure while staying razor-sharp on Retina screens.
  const effectiveScale =
    quality === 'low' ? Math.min(1.25, d) : Math.min(2, Math.max(1.25, d));
  const key = `${rawSkin.id}@${effectiveScale.toFixed(2)}:${quality}:f${fontCacheEpoch}`;
  return buildTableSpriteInternal(
    rawSkin,
    effectiveScale,
    quality,
    false,
    tableSpriteCache,
    key,
    MAX_FULL_TABLE_CACHE
  );
}

export function getCardTableSprite(
  rawSkin: TableClothSkin | WorldTableSkin,
  targetLongEdgePx: number
): HTMLCanvasElement {
  // Quantize card sprite scale into compact buckets (0.55 or 0.8) so carousel cards
  // use ~1-2 MB instead of 43.5 MB and paint in ~2ms on mobile phones.
  const rawScale = targetLongEdgePx / OUTER_WIDTH;
  const quantizedScale = rawScale <= 0.62 ? 0.55 : 0.82;
  const key = `card:${rawSkin.id}@${quantizedScale}:f${fontCacheEpoch}`;
  return buildTableSpriteInternal(
    rawSkin,
    quantizedScale,
    'medium',
    true,
    cardTableSpriteCache,
    key,
    MAX_CARD_TABLE_CACHE
  );
}

export function getMiniTableSprite(
  rawSkin: TableClothSkin | WorldTableSkin,
  width: number,
  height: number,
  dpr?: number
): HTMLCanvasElement {
  const d = Math.min(1.5, getSafeDpr(dpr));
  const isWorld = 'isWorldExclusive' in rawSkin && rawSkin.isWorldExclusive;
  const skin = isWorld ? (rawSkin as WorldTableSkin) : migrateTableSkin(rawSkin);
  const worldSkin = isWorld ? (rawSkin as WorldTableSkin) : undefined;
  const tex = getTableTexture(skin.id);
  const diamondColor =
    tex.diamond === 'none' ? skin.railTrim : worldSkin?.diamonds ?? tex.diamondColor;
  const w = Math.round(width);
  const h = Math.round(height);
  const key = `${skin.id}:${w}x${h}@${d}:f${fontCacheEpoch}`;
  const cached = lruGet(miniTableSpriteCache, key);
  if (cached) return cached;

  const { canvas, ctx } = createCanvas(w, h, d, 1);
  const rng = createSeededRng(hashString(skin.id) + (skin.price || skin.tierRank * 7) * 17 + 11);

  const rail = Math.max(8, Math.round(Math.min(w, h) * 0.12));
  const feltX = rail;
  const feltY = rail;
  const feltW = w - rail * 2;
  const feltH = h - rail * 2;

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

  ctx.save();
  ctx.fillStyle = skin.feltPrimary;
  ctx.fillRect(feltX, feltY, feltW, feltH);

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
      feltX,
      feltY,
      feltW,
      feltH
    );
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

  const headX = feltX + feltW * 0.25;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(headX, feltY + 3);
  ctx.lineTo(headX, feltY + feltH - 3);
  ctx.stroke();

  if (skin.centerLogo) {
    drawCenterLogoWatermark(
      ctx,
      skin.centerLogo,
      skin.id,
      skin.centerLogoStyle,
      w * 0.5,
      h * 0.5 + 0.5,
      feltW * 0.62,
      feltH * 0.52
    );
  }
  ctx.restore();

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
    // Pocket rendering handled directly by `src/render/pockets.ts`
    drawPocketVisual(ctx, p.px, p.py, pR, skin.railTrim, skin.pocketType, 'high', {
      mouthAngle: p.mouthAngle,
      isCorner: p.isCorner,
    });
  }

  lruSet(miniTableSpriteCache, key, canvas, MAX_MINI_TABLE_CACHE);
  return canvas;
}

export function prewarmTableSprite(
  skin: TableClothSkin | WorldTableSkin,
  dpr?: number
): void {
  if (skin.feltPattern) renderPatternCanvas(skin.feltPattern, TABLE_WIDTH, TABLE_HEIGHT);
  if (skin.railCarving) renderCarvingCanvas(skin.railCarving, 1600, 64);
  getMiniTableSprite(skin, 340, 186, dpr);
}
