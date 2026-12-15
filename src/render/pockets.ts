/**
 * ============================================================================
 * POCKET VISUALS & TABLE BED CUTOUTS (`src/render/pockets.ts`)
 * ============================================================================
 * Dedicated module for rendering table pocket openings and pocket cutouts:
 *   - `getPocketMetalColors`             — Brass/silver/bronze collar finishes from railTrim
 *   - `drawPocketVisual`                 — Felt throat shadow, rail collar bevel,
 *                                          recessed inner lip, deep cavity & net cords
 *   - `drawTablePockets`                 — Draws all 6 corner & side pockets
 *   - `traceTableBedWithPocketCutouts`   — Smooth S-fillet perimeter enclosing the bed
 *                                          around all 6 pocket mouths
 *
 * Physics pocket coordinates & jaws live in `src/core/pockets.ts` (`src/engine/pockets.ts`).
 * Full table rails, cushions & felt sprite baking live in `src/render/tableSprites.ts`.
 */

import { TABLE_HEIGHT, TABLE_WIDTH } from '../engine/constants';
import { POCKETS } from '../engine/pockets';
import type { TableClothSkin } from '../data/tables';
import type { WorldTableSkin } from '../data/worldTables';
import {
  addQualityGradientStops,
  createSeededRng,
  hashString,
  type RenderQuality,
} from './renderUtils';

export interface PocketVisualOptions {
  mouthAngle: number;
  isCorner: boolean;
}

export function getPocketMetalColors(railTrim: string): string[] {
  const clean = railTrim.replace('#', '');
  const normalized = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const value = Number.parseInt(normalized, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  const goldTrim = red > green * 1.18 && green > blue * 1.12;
  const silverTrim =
    Math.max(red, green, blue) - Math.min(red, green, blue) < 30 && (red + green + blue) / 3 > 105;

  if (goldTrim) return ['#58451f', '#f7e5a8', railTrim, '#fff3c9', '#57431e'];
  if (silverTrim) return ['#4b5159', '#f2f5f8', railTrim, '#ffffff', '#424850'];
  return ['#342411', '#c4a15b', '#795a2d', '#ddc17e', '#302111'];
}

export function getPocketMouthAngle(px: number, py: number, isCorner: boolean): number {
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

export function drawPocketVisual(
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
  const mouthHalfArc = isCorner ? Math.PI * 0.27 : Math.PI * 0.41;
  const collarStart = mouthAngle + mouthHalfArc - 0.08;
  const collarEnd = mouthAngle + Math.PI * 2 - mouthHalfArc + 0.08;

  const inwardX = Math.cos(mouthAngle);
  const inwardY = Math.sin(mouthAngle);
  const offsetX = radius * 0.09 * 0.70710678 + inwardX * radius * 0.03;
  const offsetY = radius * 0.09 * 0.70710678 + inwardY * radius * 0.03;
  const throatX = x + offsetX;
  const throatY = y + offsetY;
  const rng = createSeededRng(hashString(`${x.toFixed(1)}:${y.toFixed(1)}:${railTrim}`));

  // 1a. Soft radial felt throat drop-off facing table center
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

  // 1b. Cut-out contact shadow spreading smoothly onto wood rail & collar perimeter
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

  // 2. Rail-side metallic/leather collar wrapping behind curved cushion jaws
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

  // Specular & bevel strokes on collar
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1;
  strokeArcIntersection(ctx, x, y, ringOuter - 0.6, collarStart, collarEnd, Math.PI * 1.0, Math.PI * 1.58);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 1;
  strokeArcIntersection(ctx, x, y, ringOuter - 0.6, collarStart, collarEnd, Math.PI * 0.0, Math.PI * 0.58);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 0.85;
  strokeArcIntersection(ctx, x, y, ringInner + 0.5, collarStart, collarEnd, Math.PI * 0.08, Math.PI * 0.62);

  // 3. Recessed inner lip & slate feather
  const lip = ctx.createLinearGradient(x - ringInner, y - ringInner, x + ringInner, y + ringInner);
  addQualityGradientStops(lip, ['#050608', '#23262b', '#08090c'], quality);
  ctx.beginPath();
  ctx.arc(x, y, ringInner, collarStart - 0.08, collarEnd + 0.08, false);
  ctx.arc(x, y, lipOuter, collarEnd + 0.08, collarStart - 0.08, true);
  ctx.closePath();
  ctx.fillStyle = lip;
  ctx.fill();

  const slateLip = ctx.createRadialGradient(x, y, lipOuter * 0.88, x, y, ringInner * 1.03);
  slateLip.addColorStop(0, 'rgba(6, 7, 10, 0.92)');
  slateLip.addColorStop(0.55, 'rgba(10, 12, 16, 0.45)');
  slateLip.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.beginPath();
  ctx.arc(x, y, ringInner * 1.03, 0, Math.PI * 2);
  ctx.fillStyle = slateLip;
  ctx.fill();

  // 4. Deep pocket cavity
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

  ctx.beginPath();
  ctx.arc(throatX, throatY, lipOuter * 0.8, Math.PI * 0.12, Math.PI * 0.56);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = Math.max(0.8, radius * 0.045);
  ctx.stroke();

  // 5. Interior lining detail: braided cord net vs solid drop leather grain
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
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.16)';
        ctx.fillRect(px, py, 1.1, 1.1);
      }
    }
  }
  ctx.restore();

  // 6. Outer collar occlusion where wood meets collar
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, ringOuter + radius * 0.02, collarStart, collarEnd, false);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.lineWidth = Math.max(1.1, radius * 0.12);
  ctx.stroke();
  ctx.restore();
}

export function drawTablePockets(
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
export function traceTableBedWithPocketCutouts(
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

  const aC = 1.885;
  const bC = -0.314;
  const cX_a = cornerR * Math.cos(aC);
  const cY_a = cornerR * Math.sin(aC);
  const cX_b = cornerR * Math.cos(bC);
  const cY_b = cornerR * Math.sin(bC);

  const aS = 3.072;
  const bS = 0.070;
  const sX = sideR * Math.cos(bS);
  const sY = sideR * Math.sin(bS);

  ctx.beginPath();
  // Top-Left cutout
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
