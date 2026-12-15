/**
 * ============================================================================
 * BALL MATERIAL SPECS & 3D SPHERE TEXTURES (`src/data/balls/ballTextures.ts`)
 * ============================================================================
 * Contains:
 *   1. Ball material finishes & per-set specular/bump overrides (`getBallTexture`)
 *   2. Procedural equirectangular (256x128) ball skin texture generator
 *   3. Fast orthographic 3D sphere sampler (`makeSphereRenderer`) driven by
 *      the ball's 3x3 orientation matrix.
 */

import { paintPattern, shade } from '../designPatterns';
import type { BallSetSkin, ToneMode } from '../skinShared';
import type { DesignedBallSet } from './ballCatalog';

export interface BallTexture {
  /** 0-1 highlight strength */
  specular: number;
  /** Highlight radius as fraction of ball radius */
  specularSize: number;
  /** 0-1 cool edge reflection */
  rimLight: number;
  /** 0-1 faint environment reflection */
  reflection: number;
  /** 0-1 orange-peel micro texture */
  bump: number;
  /** Numeral ink color inside the white medallion */
  numberInk: string;
  /** 0-1 soft shadow under number medallion */
  badgeShadow: number;
  /** 0-1 stripe edge anti-alias softness */
  stripeEdgeSoft: number;
  /** 0-1 terminator darkening on the lower side */
  shadeDark: number;
}

const BALL_BY_FINISH: Record<'gloss' | 'matte' | 'pearl' | 'metallic', BallTexture> = {
  gloss: { specular: 0.9, specularSize: 0.28, rimLight: 0.3, reflection: 0.18, bump: 0.04, numberInk: '#111111', badgeShadow: 0.25, stripeEdgeSoft: 0.5, shadeDark: 0.5 },
  matte: { specular: 0.25, specularSize: 0.55, rimLight: 0.1, reflection: 0.03, bump: 0.12, numberInk: '#1a1a1a', badgeShadow: 0.15, stripeEdgeSoft: 0.7, shadeDark: 0.42 },
  pearl: { specular: 0.95, specularSize: 0.32, rimLight: 0.45, reflection: 0.3, bump: 0.02, numberInk: '#1a1a24', badgeShadow: 0.3, stripeEdgeSoft: 0.5, shadeDark: 0.45 },
  metallic: { specular: 1, specularSize: 0.22, rimLight: 0.6, reflection: 0.45, bump: 0.02, numberInk: '#0b0b0f', badgeShadow: 0.35, stripeEdgeSoft: 0.4, shadeDark: 0.6 },
};

export const BALL_TEXTURES: Record<string, Partial<BallTexture>> = {
  balls_classic: {},
  balls_tv_pro: { specular: 1, reflection: 0.22 },
  balls_pastel: { numberInk: '#2b2b33' },
  balls_matte_studio: { bump: 0.16 },
  balls_vintage: { specular: 0.4, bump: 0.18, numberInk: '#2a2118' },
  balls_pearl_gala: { reflection: 0.35 },
  balls_chrome_elite: {},
};

export const BALL_TEXTURE_OVERRIDES: Record<string, Partial<BallTexture>> = {
  balls_marble: { specular: 0.85, bump: 0.02 },
  balls_nebula: { reflection: 0.4, rimLight: 0.55 },
  balls_magma: { specular: 0.8, bump: 0.1 },
  balls_steel: { specular: 1, reflection: 0.5, bump: 0 },
  balls_dragon: { specular: 0.9, bump: 0.08 },
  balls_deco: { reflection: 0.35 },
};

export function getBallTexture(
  skinId: string,
  finish: 'gloss' | 'matte' | 'pearl' | 'metallic' = 'gloss'
): BallTexture {
  return {
    ...BALL_BY_FINISH[finish],
    ...(BALL_TEXTURES[skinId] ?? {}),
    ...(BALL_TEXTURE_OVERRIDES[skinId] ?? {}),
  };
}

// ============================================================================
// EQUIRECTANGULAR TEXTURE GENERATION & 3D SPHERE SAMPLER
// ============================================================================

function tones(mode: ToneMode, c: string, accent = '#d4af37'): string[] {
  switch (mode) {
    case 'marble': return [c, accent, shade(c, -0.3)];
    case 'nebula': return ['#05060f', shade(c, -0.35), c, shade(c, 0.55)];
    case 'lava': return [shade(c, -0.85), c, shade(c, 0.6)];
    case 'steel': return [shade(c, -0.55), shade(c, -0.1), shade(c, 0.5), shade(c, -0.3)];
    case 'scales': return [c, shade(c, 0.18), shade(c, -0.22)];
    case 'chevron': return [c, shade(c, -0.45), shade(c, 0.45)];
    case 'croc': return [shade(c, -0.35), c];
    case 'deco': return [shade(c, -0.65), accent, shade(c, 0.3)];
  }
}

const texCache = new Map<string, ImageData>();
const fullLatLonCache = new Map<string, ImageData>();
const fillCanvasCache = new Map<string, HTMLCanvasElement | OffscreenCanvas>();

function makeTexCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
} {
  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(w, h)
      : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D;
  return { canvas, ctx };
}

function getFillCanvas(key: string, img: ImageData): HTMLCanvasElement | OffscreenCanvas {
  const hit = fillCanvasCache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeTexCanvas(img.width, img.height);
  ctx.putImageData(img, 0, 0);
  fillCanvasCache.set(key, canvas);
  return canvas;
}

function hexAlpha(color: string, alpha: number): string {
  const clean = color.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Flat 256x128 (longitude x latitude) pattern fill texture for ball number `n` (1-15). Cached. */
export function getBallFillTexture(
  skin: DesignedBallSet | BallSetSkin,
  n: number,
  w = 256,
  h = 128
): ImageData | null {
  if (!skin.ballPattern) return null;
  const key = `${skin.id}:${n}:${w}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const base = skin.colors[n > 8 ? n - 8 : n] ?? skin.colors[1];
  const p = skin.ballPattern;
  const { ctx } = makeTexCanvas(w, h);
  paintPattern(ctx, w, h, {
    id: p.id,
    colors: tones(p.mode, base, p.accent),
    scale: p.scale ?? 0.5,
    seed: 30 + n,
  });
  const data = ctx.getImageData(0, 0, w, h);
  texCache.set(key, data);
  return data;
}

export interface LatLonTextureOptions {
  numberInk?: string;
  badgeShadow?: number;
  stripeEdgeSoft?: number;
  bump?: number;
}

/**
 * Builds and caches a 256x128 equirectangular (lon x lat) texture for ANY ball
 * (0 = cue ball, 1..15 = solids, 8-ball, stripes) of ANY ball set skin.
 */
export function getFullBallLatLonTexture(
  skin: BallSetSkin,
  ballId: number,
  opts: LatLonTextureOptions = {},
  w = 256,
  h = 128
): ImageData {
  const numberInk = opts.numberInk ?? '#111111';
  const badgeShadow = opts.badgeShadow ?? 0.25;
  const stripeEdgeSoft = opts.stripeEdgeSoft ?? 0.5;
  const bump = opts.bump ?? 0.04;

  const key = `${skin.id}:${ballId}:${numberInk}:${w}x${h}`;
  const cached = fullLatLonCache.get(key);
  if (cached) return cached;

  const { ctx } = makeTexCanvas(w, h);
  const cy = h * 0.5;

  if (ballId === 0) {
    ctx.fillStyle = skin.cueBallColor;
    ctx.fillRect(0, 0, w, h);

    if (bump > 0.02) {
      let s = 177 + skin.id.length * 31;
      const rand = () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
      };
      const dots = Math.round(60 + bump * 220);
      for (let k = 0; k < dots; k++) {
        ctx.fillStyle =
          rand() > 0.5 ? `rgba(255,255,255,${bump * 0.06})` : `rgba(0,0,0,${bump * 0.06})`;
        ctx.fillRect(rand() * w, rand() * h, 1.4, 1.4);
      }
    }

    if (skin.cueBallMark === 'red-dot') {
      const dotR = 0.145 * (h / Math.PI);
      ctx.fillStyle = '#dc2626';
      for (const [dx, dy, rx] of [
        [w * 0.25, cy, dotR],
        [w * 0.75, cy, dotR],
        [w * 0.5, cy - h * 0.25, dotR * 1.35],
        [w * 0.5, cy + h * 0.25, dotR * 1.35],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(dx, dy, rx, dotR, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const img = ctx.getImageData(0, 0, w, h);
    fullLatLonCache.set(key, img);
    return img;
  }

  const colorIdx = ballId > 8 ? ballId - 8 : ballId;
  const col = skin.colors[colorIdx] ?? '#18181b';
  const isStripe = ballId >= 9;
  const bw = Math.max(0.25, Math.min(0.92, skin.stripeBandWidth || 0.56));
  const maxLat = Math.asin(bw);
  const bandHalfV = (maxLat / Math.PI) * h;

  ctx.fillStyle = isStripe ? skin.cueBallColor : col;
  ctx.fillRect(0, 0, w, h);

  if (isStripe) {
    const softPx = Math.max(1, stripeEdgeSoft * 2.2);
    const bandTop = cy - bandHalfV;
    const bandBot = cy + bandHalfV;
    const g = ctx.createLinearGradient(0, bandTop - softPx, 0, bandBot + softPx);
    const edgeStop = Math.min(0.15, softPx / Math.max(8, bandHalfV * 2));
    g.addColorStop(0, hexAlpha(col, 0));
    g.addColorStop(edgeStop, col);
    g.addColorStop(1 - edgeStop, col);
    g.addColorStop(1, hexAlpha(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, bandTop - softPx, w, bandHalfV * 2 + softPx * 2);
  }

  if (skin.ballPattern) {
    const fill = getBallFillTexture(skin, ballId, w, h);
    if (fill) {
      const fillCanvas = getFillCanvas(`${skin.id}:${ballId}:${w}`, fill);
      ctx.save();
      if (isStripe) {
        ctx.beginPath();
        ctx.rect(0, cy - bandHalfV, w, bandHalfV * 2);
        ctx.clip();
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, skin.ballPattern.opacity));
      ctx.drawImage(fillCanvas as CanvasImageSource, 0, 0, w, h);
      ctx.restore();
    }
  }

  if (bump > 0.01) {
    let s = 211 + ballId * 97 + skin.id.length * 19;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const dots = Math.round(90 + bump * 280);
    for (let k = 0; k < dots; k++) {
      ctx.fillStyle =
        rand() > 0.5 ? `rgba(255,255,255,${bump * 0.05})` : `rgba(0,0,0,${bump * 0.06})`;
      ctx.fillRect(rand() * w, rand() * h, 1.3, 1.3);
    }
  }

  const pxPerRad = h / Math.PI;
  const badgeAngularR = Math.asin(0.45);
  const badgeR = badgeAngularR * pxPerRad;
  const fontPx = Math.round(ballId >= 10 ? badgeR * 0.98 : badgeR * 1.12);
  const fontFamily =
    skin.numberFont === 'mono'
      ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
      : 'Inter, system-ui, sans-serif';

  for (const bx of [w * 0.25, w * 0.75]) {
    ctx.save();
    if (badgeShadow > 0.01) {
      ctx.beginPath();
      ctx.arc(bx, cy + 1.2, badgeR + 1.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 0, 0, ${(badgeShadow * 0.45).toFixed(3)})`;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(bx, cy, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = skin.numberBadgeBg;
    ctx.fill();

    if (skin.badgeRing) {
      ctx.strokeStyle = skin.badgeRing;
      ctx.lineWidth = Math.max(1.5, badgeR * 0.14);
      ctx.stroke();
    }

    ctx.fillStyle = numberInk;
    ctx.font = `700 ${fontPx}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ballId), bx, cy + 0.8);
    ctx.restore();
  }

  const img = ctx.getImageData(0, 0, w, h);
  fullLatLonCache.set(key, img);
  return img;
}

export interface SphereRenderer {
  readonly imageData: ImageData;
  readonly diameter: number;
  render(rotMat9: ArrayLike<number>): ImageData;
}

/**
 * Orthographic sphere sampler: maps a 256x128 equirectangular texture onto a sphere
 * using the ball's full 3x3 orientation matrix.
 */
export function makeSphereRenderer(src: ImageData, diameter: number): SphereRenderer {
  const D = Math.max(8, Math.round(diameter));
  const out =
    typeof ImageData !== 'undefined'
      ? new ImageData(D, D)
      : ({ width: D, height: D, data: new Uint8ClampedArray(D * D * 4) } as unknown as ImageData);
  const r = D / 2;

  const tempIndices: number[] = [];
  const tempNx: number[] = [];
  const tempNy: number[] = [];
  const tempNz: number[] = [];
  const tempAlpha: number[] = [];

  for (let y = 0; y < D; y++) {
    for (let x = 0; x < D; x++) {
      const px = (x + 0.5 - r) / r;
      const py = (y + 0.5 - r) / r;
      const dSq = px * px + py * py;
      const distPx = Math.sqrt(dSq) * r;
      if (distPx <= r + 0.6) {
        const idx = y * D + x;
        tempIndices.push(idx);
        if (dSq >= 1) {
          const invLen = 1 / Math.sqrt(dSq);
          tempNx.push(px * invLen);
          tempNy.push(py * invLen);
          tempNz.push(0);
        } else {
          tempNx.push(px);
          tempNy.push(py);
          tempNz.push(Math.sqrt(1 - dSq));
        }
        const a =
          distPx <= r - 0.55
            ? 255
            : Math.max(0, Math.min(255, Math.round((r + 0.6 - distPx) * 222)));
        tempAlpha.push(a);
      }
    }
  }

  const count = tempIndices.length;
  const activeIdx = new Int32Array(tempIndices);
  const nxArr = new Float32Array(tempNx);
  const nyArr = new Float32Array(tempNy);
  const nzArr = new Float32Array(tempNz);
  const alphaArr = new Uint8Array(tempAlpha);

  const sw = src.width;
  const sh = src.height;
  const swMask = (sw & (sw - 1)) === 0 ? sw - 1 : -1;
  const sd = src.data;
  const od = out.data;

  const INV_TWO_PI = 1 / (Math.PI * 2);
  const INV_PI = 1 / Math.PI;

  return {
    imageData: out,
    diameter: D,
    render(m: ArrayLike<number>): ImageData {
      const m0 = m[0], m1 = m[1], m2 = m[2];
      const m3 = m[3], m4 = m[4], m5 = m[5];
      const m6 = m[6], m7 = m[7], m8 = m[8];

      for (let k = 0; k < count; k++) {
        const nx = nxArr[k];
        const ny = nyArr[k];
        const nz = nzArr[k];

        const lx = m0 * nx + m3 * ny + m6 * nz;
        const ly = m1 * nx + m4 * ny + m7 * nz;
        const lz = m2 * nx + m5 * ny + m8 * nz;

        const lon = Math.atan2(lx, lz);
        const clampedY = ly < -1 ? -1 : ly > 1 ? 1 : ly;
        const lat = Math.asin(clampedY);

        const fu = (lon * INV_TWO_PI + 0.5) * sw - 0.5;
        const fv = (lat * INV_PI + 0.5) * sh - 0.5;

        const u0Base = Math.floor(fu);
        const v0Raw = Math.floor(fv);
        const tx = fu - u0Base;
        const ty = fv - v0Raw;

        const u0 = swMask >= 0 ? u0Base & swMask : ((u0Base % sw) + sw) % sw;
        const u1 = swMask >= 0 ? (u0Base + 1) & swMask : (u0 + 1) % sw;
        const v0 = v0Raw < 0 ? 0 : v0Raw >= sh ? sh - 1 : v0Raw;
        const v1 = v0 + 1 < sh ? v0 + 1 : sh - 1;

        const row0 = v0 * sw;
        const row1 = v1 * sw;
        const s00 = (row0 + u0) * 4;
        const s10 = (row0 + u1) * 4;
        const s01 = (row1 + u0) * 4;
        const s11 = (row1 + u1) * 4;

        const w00 = (1 - tx) * (1 - ty);
        const w10 = tx * (1 - ty);
        const w01 = (1 - tx) * ty;
        const w11 = tx * ty;

        const o = activeIdx[k] * 4;
        od[o] = sd[s00] * w00 + sd[s10] * w10 + sd[s01] * w01 + sd[s11] * w11;
        od[o + 1] = sd[s00 + 1] * w00 + sd[s10 + 1] * w10 + sd[s01 + 1] * w01 + sd[s11 + 1] * w11;
        od[o + 2] = sd[s00 + 2] * w00 + sd[s10 + 2] * w10 + sd[s01 + 2] * w01 + sd[s11 + 2] * w11;
        od[o + 3] = alphaArr[k];
      }
      return out;
    },
  };
}
