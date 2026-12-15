/**
 * ============================================================================
 * BALL SPRITE RENDERER (`src/render/ballSprites.ts`)
 * ============================================================================
 * Builds and caches 2D ball sprites, spherical lighting overlays, flat Low-mode
 * sprites, and equirectangular ImageData inputs for 3D ball rotation:
 *   - `getBallFaceSprite`          — Ball base colors, stripe, pattern & number medallion
 *   - `getBallLightingSprite`      — Fixed overhead specular, pearl/metallic sheen & rim shadow
 *   - `getFullBallSprite`          — Composited static ball sprite (previews & HUD)
 *   - `getFlatBallSprite`          — Fast crisp sprite for Low graphics mode
 *   - `getBallEquirectImageData`   — 256x128 lat-lon texture consumed by 3D sphere rotation
 *
 * Ball set designs live in `src/data/balls/ballCatalog.ts`.
 * 3D sphere sampler & finishes live in `src/data/balls/ballTextures.ts`.
 * Live table ball & pocketing animation rendering lives in `src/render/balls.ts`.
 */

import { BALL_RADIUS } from '../engine/constants';
import {
  getBallFillTexture,
  getBallTexture,
  getFullBallLatLonTexture,
  migrateBallSetSkin,
  type BallSetSkin,
  type DesignedBallSet,
} from '../data/balls';
import {
  createCanvas,
  createSeededRng,
  getSafeDpr,
  hashString,
  hexToRgba,
} from './renderUtils';

const ballFaceCache = new Map<string, HTMLCanvasElement>();
const ballLightingCache = new Map<string, HTMLCanvasElement>();
const ballFullCache = new Map<string, HTMLCanvasElement>();
const ballFillCanvasCache = new Map<string, HTMLCanvasElement>();
const ballFlatCache = new Map<string, HTMLCanvasElement>();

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
      const tileW = radius * 2;
      const tileH = radius;
      ctx.drawImage(fillCanvas, cx - radius, cy - tileH, tileW, tileH);
      ctx.drawImage(fillCanvas, cx - radius, cy, tileW, tileH);
      ctx.restore();
    }
  }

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

  const rimAlpha = tex.shadeDark * 0.6;
  ctx.fillStyle = `rgba(0, 0, 0, ${rimAlpha})`;
  ctx.beginPath();
  ctx.arc(cx + radius * 0.25, cy + radius * 0.25, radius, 0, Math.PI * 2);
  ctx.arc(cx, cy, radius * 1.4, 0, Math.PI * 2, true);
  ctx.fill();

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

  if (tex.rimLight > 0.01) {
    const rim = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius);
    rim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rim.addColorStop(0.85, `rgba(180, 215, 255, ${0.18 * tex.rimLight})`);
    rim.addColorStop(1, `rgba(160, 200, 255, ${0.4 * tex.rimLight})`);
    ctx.fillStyle = rim;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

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

/** Crisp flat 2D ball sprite for Low graphics quality mode. */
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
    ctx.font = `700 ${Math.round(radius * 0.86)}px ${
      skin.numberFont === 'mono' ? 'monospace' : 'sans-serif'
    }`;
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
