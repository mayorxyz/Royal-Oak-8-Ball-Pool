/**
 * ============================================================================
 * BALL MATERIAL SPECS & 3D SPHERE TEXTURES (`src/data/balls/ballTextures.ts`)
 * ============================================================================
 */

import { paintPattern, shade } from '../designPatterns';
import type { BallSetSkin, ToneMode } from '../skinShared';

export interface BallTexture {
  specular: number;
  specularSize: number;
  rimLight: number;
  reflection: number;
  bump: number;
  numberInk: string;
  badgeShadow: number;
  stripeEdgeSoft: number;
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
  balls_nebula: { reflection: 0.6, rimLight: 0.7 },
  balls_magma: { specular: 0.9, bump: 0.08 },
  balls_steel: { specular: 1, reflection: 0.7, bump: 0 },
  balls_dragon: { specular: 0.9, bump: 0.1 },
  balls_tribal: { bump: 0.05 },
  balls_croc: { bump: 0.25, specular: 0.2 },
  balls_deco: { reflection: 0.5, specular: 0.95 },
};

export function getBallTexture(skinId: string, finish: 'gloss' | 'matte' | 'pearl' | 'metallic' = 'gloss'): BallTexture {
  return { ...BALL_BY_FINISH[finish], ...(BALL_TEXTURES[skinId] ?? {}), ...(BALL_TEXTURE_OVERRIDES[skinId] ?? {}) };
}

// ============================================================================
// EQUIRECTANGULAR TEXTURE GENERATION & 3D SPHERE SAMPLER
// ============================================================================

function tones(mode: ToneMode, c: string, accent = '#d4af37'): string[] {
  switch (mode) {
    case 'marble': return [c, '#ffffff', shade(c, -0.8), shade(c, 0.3)];
    case 'nebula': return ['#050510', shade(c, -0.6), c, '#00f0ff', '#ff00aa'];
    case 'lava': return ['#110505', '#330a0a', c, '#ff4500', '#ffcc00'];
    case 'steel': return [shade(c, -0.8), shade(c, -0.4), '#e2e8f0', shade(c, 0.2)];
    case 'scales': return [c, shade(c, -0.6), shade(c, 0.4), '#ffffff'];
    case 'chevron': return [c, '#000000', '#ffffff', shade(c, 0.5)];
    case 'croc': return [shade(c, -0.7), shade(c, -0.3), c];
    case 'deco': return ['#0a0a0a', '#d4af37', shade(c, -0.5), '#ffffff'];
  }
}

function getPatternBlendMode(id: string): GlobalCompositeOperation {
  switch (id) {
    case 'marble': return 'overlay';
    case 'nebula': return 'screen';
    case 'lava': return 'color-dodge';
    case 'steel': return 'hard-light';
    case 'scales': return 'multiply';
    case 'chevron': return 'exclusion';
    case 'croc': return 'soft-light';
    case 'deco': return 'color-dodge';
    default: return 'source-over';
  }
}

const texCache = new Map<string, ImageData>();
const fullLatLonCache = new Map<string, ImageData>();
const fillCanvasCache = new Map<string, HTMLCanvasElement | OffscreenCanvas>();

function makeTexCanvas(w: number, h: number) {
  const canvas = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  return { canvas, ctx };
}

function getFillCanvas(key: string, img: ImageData) {
  const hit = fillCanvasCache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeTexCanvas(img.width, img.height);
  ctx.putImageData(img, 0, 0);
  fillCanvasCache.set(key, canvas);
  return canvas;
}

export function getBallFillTexture(skin: any, n: number, w = 256, h = 128): ImageData | null {
  if (!skin.ballPattern) return null;
  const key = `${skin.id}:${n}:${w}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const base = skin.colors[n > 8 ? n - 8 : n] ?? skin.colors[1];
  const p = skin.ballPattern;
  const { ctx } = makeTexCanvas(w, h);
  paintPattern(ctx, w, h, { id: p.id, colors: tones(p.mode, base, p.accent), scale: p.scale ?? 0.5, seed: 30 + n });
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

export function getFullBallLatLonTexture(skin: any, ballId: number, opts: LatLonTextureOptions = {}, w = 256, h = 128): ImageData {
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
      const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      for (let k = 0; k < Math.round(60 + bump * 220); k++) {
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${bump * 0.06})` : `rgba(0,0,0,${bump * 0.06})`;
        ctx.fillRect(rand() * w, rand() * h, 1.4, 1.4);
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
    g.addColorStop(0, `rgba(0,0,0,0)`); g.addColorStop(edgeStop, col);
    g.addColorStop(1 - edgeStop, col); g.addColorStop(1, `rgba(0,0,0,0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, bandTop - softPx, w, bandHalfV * 2 + softPx * 2);
  }

  if (skin.ballPattern) {
    const fill = getBallFillTexture(skin, ballId, w, h);
    if (fill) {
      const fillCanvas = getFillCanvas(`${skin.id}:${ballId}:${w}`, fill);
      ctx.save();
      if (isStripe) { ctx.beginPath(); ctx.rect(0, cy - bandHalfV, w, bandHalfV * 2); ctx.clip(); }
      ctx.globalCompositeOperation = getPatternBlendMode(skin.ballPattern.id);
      ctx.globalAlpha = Math.max(0.65, Math.min(1, skin.ballPattern.opacity));
      ctx.drawImage(fillCanvas as CanvasImageSource, 0, 0, w, h);
      ctx.restore();
    }
  }

  if (bump > 0.01) {
    let s = 211 + ballId * 97 + skin.id.length * 19;
    const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (let k = 0; k < Math.round(90 + bump * 280); k++) {
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${bump * 0.05})` : `rgba(0,0,0,${bump * 0.06})`;
      ctx.fillRect(rand() * w, rand() * h, 1.3, 1.3);
    }
  }

  const pxPerRad = h / Math.PI;
  const badgeR = Math.asin(0.45) * pxPerRad;
  const fontPx = Math.round(ballId >= 10 ? badgeR * 0.98 : badgeR * 1.12);
  const fontFamily = skin.numberFont === 'mono' ? 'ui-monospace, monospace' : 'Inter, system-ui, sans-serif';

  for (const bx of [w * 0.25, w * 0.75]) {
    ctx.save();
    if (badgeShadow > 0.01) {
      ctx.beginPath(); ctx.arc(bx, cy + 1.2, badgeR + 1.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 0, 0, ${(badgeShadow * 0.45).toFixed(3)})`; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(bx, cy, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = skin.numberBadgeBg; ctx.fill();
    if (skin.badgeRing) { ctx.strokeStyle = skin.badgeRing; ctx.lineWidth = Math.max(1.5, badgeR * 0.14); ctx.stroke(); }
    ctx.fillStyle = numberInk; ctx.font = `700 ${fontPx}px ${fontFamily}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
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

export function makeSphereRenderer(src: ImageData, diameter: number): SphereRenderer {
  const D = Math.max(8, Math.round(diameter));
  const out = typeof ImageData !== 'undefined'
    ? new ImageData(D, D)
    : ({ width: D, height: D, data: new Uint8ClampedArray(D * D * 4) } as unknown as ImageData);
  const r = D / 2;
  const tempIndices: number[] = [], tempNx: number[] = [], tempNy: number[] = [], tempNz: number[] = [], tempAlpha: number[] = [];

  for (let y = 0; y < D; y++) {
    for (let x = 0; x < D; x++) {
      const px = (x + 0.5 - r) / r, py = (y + 0.5 - r) / r;
      const dSq = px * px + py * py, distPx = Math.sqrt(dSq) * r;
      if (distPx <= r + 0.6) {
        tempIndices.push(y * D + x);
        if (dSq >= 1) { const inv = 1 / Math.sqrt(dSq); tempNx.push(px * inv); tempNy.push(py * inv); tempNz.push(0); }
        else { tempNx.push(px); tempNy.push(py); tempNz.push(Math.sqrt(1 - dSq)); }
        tempAlpha.push(distPx <= r - 0.55 ? 255 : Math.max(0, Math.min(255, Math.round((r + 0.6 - distPx) * 222))));
      }
    }
  }

  const count = tempIndices.length;
  const activeIdx = new Int32Array(tempIndices);
  const nxArr = new Float32Array(tempNx), nyArr = new Float32Array(tempNy), nzArr = new Float32Array(tempNz), alphaArr = new Uint8Array(tempAlpha);
  const sw = src.width, sh = src.height, swMask = (sw & (sw - 1)) === 0 ? sw - 1 : -1, sd = src.data, od = out.data;
  const INV_TWO_PI = 1 / (Math.PI * 2), INV_PI = 1 / Math.PI;

  return {
    imageData: out, diameter: D,
    render(m: ArrayLike<number>): ImageData {
      const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8];
      for (let k = 0; k < count; k++) {
        const nx = nxArr[k], ny = nyArr[k], nz = nzArr[k];
        const lx = m0 * nx + m3 * ny + m6 * nz, ly = m1 * nx + m4 * ny + m7 * nz, lz = m2 * nx + m5 * ny + m8 * nz;
        const lon = Math.atan2(lx, lz), lat = Math.asin(ly < -1 ? -1 : ly > 1 ? 1 : ly);
        const fu = (lon * INV_TWO_PI + 0.5) * sw - 0.5, fv = (lat * INV_PI + 0.5) * sh - 0.5;
        const u0Base = Math.floor(fu), v0Raw = Math.floor(fv), tx = fu - u0Base, ty = fv - v0Raw;
        const u0 = swMask >= 0 ? u0Base & swMask : ((u0Base % sw) + sw) % sw;
        const u1 = swMask >= 0 ? (u0Base + 1) & swMask : (u0 + 1) % sw;
        const v0 = v0Raw < 0 ? 0 : v0Raw >= sh ? sh - 1 : v0Raw;
        const v1 = v0 + 1 < sh ? v0 + 1 : sh - 1;
        const row0 = v0 * sw, row1 = v1 * sw;
        const s00 = (row0 + u0) * 4, s10 = (row0 + u1) * 4, s01 = (row1 + u0) * 4, s11 = (row1 + u1) * 4;
        const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
        const o = activeIdx[k] * 4;
        od[o] = sd[s00] * w00 + sd[s10] * w10 + sd[s01] * w01 + sd[s11] * w11;
        od[o + 1] = sd[s00 + 1] * w00 + sd[s10 + 1] * w10 + sd[s01 + 1] * w01 + sd[s11 + 1] * w11;
        od[o + 2] = sd[s00 + 2] * w00 + sd[s10 + 2] * w10 + sd[s01 + 2] * w01 + sd[s11 + 2] * w11;
        od[o + 3] = alphaArr[k];
      }
      return out;
    }
  };
}