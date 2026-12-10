// Designed ball sets + texture helpers. Numbers, stripes and the cue ball stay readable:
// the pattern only fills the coloured region, at limited opacity, under the normal badge and highlights.
import type { BallSetSkin } from './skins';
import { paintPattern, shade, type PatternId } from './designPatterns';
import type { BallTexture } from './skinTextures';

export type ToneMode = 'marble' | 'nebula' | 'lava' | 'steel' | 'scales' | 'chevron' | 'croc' | 'deco';

export interface BallPatternDef {
  id: PatternId;
  mode: ToneMode;
  accent?: string; // vein / gold line colour where the mode uses one
  scale?: number;
  opacity: number; // 0.45-0.7 keeps the ball colour recognisable
}

export interface BallDesignFields {
  ballPattern?: BallPatternDef;
  glow?: { color: string; blur: number }; // soft halo drawn around each ball
}

export type DesignedBallSet = Omit<BallSetSkin, 'price'> & BallDesignFields;

const set = (colors: [string, string, string, string, string, string, string, string]): Record<number, string> =>
  Object.fromEntries(colors.map((c, i) => [i + 1, c]));

export const DESIGNED_BALL_SETS: DesignedBallSet[] = [
  { id: 'balls_marble', name: 'Carrara Stone', description: 'Polished stone balls with fine gold-white veining.', rarity: 'epic', tierRank: 2,
    finish: 'gloss', numberFont: 'sans', cueBallMark: 'none', cueBallColor: '#f4f1ea', numberBadgeBg: '#f4f1ea', stripeBandWidth: 0.56,
    colors: set(['#c8a24a', '#3d5a9a', '#a63a3a', '#6b4c9a', '#c0702c', '#3a8a5a', '#7a3a30', '#1f1f24']),
    ballPattern: { id: 'marble', mode: 'marble', accent: '#f3e4a6', scale: 0.55, opacity: 0.6 } },
  { id: 'balls_nebula', name: 'Nebula Core', description: 'Each ball holds a swirling nebula in its own colour, with scattered stars.', rarity: 'legendary', tierRank: 2,
    finish: 'pearl', numberFont: 'sans', cueBallMark: 'none', cueBallColor: '#f5f7ff', numberBadgeBg: '#f5f7ff', stripeBandWidth: 0.56, badgeRing: '#59d8ff',
    colors: set(['#f2b705', '#2563eb', '#e11d48', '#7c3aed', '#f97316', '#10b981', '#9f1239', '#0b0b12']),
    ballPattern: { id: 'galaxy', mode: 'nebula', scale: 0.45, opacity: 0.7 } },
  { id: 'balls_magma', name: 'Magma Stone', description: 'Cooled lava crust with glowing seams, tinted per ball.', rarity: 'legendary', tierRank: 3,
    finish: 'gloss', numberFont: 'mono', cueBallMark: 'red-dot', cueBallColor: '#f6efe6', numberBadgeBg: '#f6efe6', stripeBandWidth: 0.56,
    colors: set(['#e8a317', '#3b6fd6', '#e0302e', '#8a4fd0', '#f07a1a', '#2fa36b', '#a23a2a', '#1a1210']),
    ballPattern: { id: 'lava', mode: 'lava', scale: 0.5, opacity: 0.6 },
    glow: { color: '#ff7a2a', blur: 6 } },
  { id: 'balls_steel', name: 'Damascus Steel', description: 'Pattern-welded metal flow in each ball colour.', rarity: 'epic', tierRank: 3,
    finish: 'metallic', numberFont: 'mono', cueBallMark: 'none', cueBallColor: '#eceff3', numberBadgeBg: '#eceff3', stripeBandWidth: 0.56,
    colors: set(['#c9a227', '#2e5aa8', '#b8323a', '#6a3fa0', '#c9692a', '#2a8550', '#80322a', '#101014']),
    ballPattern: { id: 'damascus', mode: 'steel', scale: 0.5, opacity: 0.65 } },
  { id: 'balls_dragon', name: 'Dragon Egg', description: 'Overlapping scales cover each ball like a dragon egg.', rarity: 'epic', tierRank: 4,
    finish: 'gloss', numberFont: 'sans', cueBallMark: 'none', cueBallColor: '#f8f3e6', numberBadgeBg: '#f8f3e6', stripeBandWidth: 0.56, badgeRing: '#c9a227',
    colors: set(['#e0a916', '#2f5fd0', '#d12c35', '#7a3fc4', '#e2671c', '#1f9a56', '#8a2c28', '#16161a']),
    ballPattern: { id: 'scales', mode: 'scales', scale: 0.4, opacity: 0.55 } },
  { id: 'balls_tribal', name: 'Tribal Band', description: 'Bold zig-zag banding in each ball colour.', rarity: 'rare', tierRank: 5,
    finish: 'matte', numberFont: 'sans', cueBallMark: 'none', cueBallColor: '#f2eee2', numberBadgeBg: '#f2eee2', stripeBandWidth: 0.56,
    colors: set(['#d9a520', '#3a5ba8', '#c0392b', '#6b4c9a', '#d0702c', '#2f8a57', '#8a3a2a', '#222222']),
    ballPattern: { id: 'chevron', mode: 'chevron', scale: 0.45, opacity: 0.5 } },
  { id: 'balls_croc', name: 'Crocodile Hide', description: 'Embossed hide texture in muted jewel tones.', rarity: 'rare', tierRank: 6,
    finish: 'matte', numberFont: 'sans', cueBallMark: 'none', cueBallColor: '#efe9d8', numberBadgeBg: '#efe9d8', stripeBandWidth: 0.56,
    colors: set(['#b8892a', '#2b4c7e', '#9e2a2b', '#5a3d6b', '#b85c28', '#2d6a4f', '#6b2d26', '#1c1a18']),
    ballPattern: { id: 'croc', mode: 'croc', scale: 0.4, opacity: 0.5 } },
  { id: 'balls_deco', name: 'Gold Deco', description: 'Black-lacquer balls with gold art deco fans in the colour fields.', rarity: 'legendary', tierRank: 4,
    finish: 'pearl', numberFont: 'mono', cueBallMark: 'none', cueBallColor: '#fbf6e8', numberBadgeBg: '#fbf6e8', stripeBandWidth: 0.56, badgeRing: '#d4af37',
    colors: set(['#e8b94a', '#3558b8', '#cf3a47', '#7b4cc0', '#e8803a', '#2f9b63', '#903a30', '#0b0b0f']),
    ballPattern: { id: 'deco', mode: 'deco', accent: '#d4af37', scale: 0.45, opacity: 0.6 } },
  { id: 'balls_neon', name: 'Neon Arcade', description: 'Plain glossy balls with a soft neon halo.', rarity: 'rare', tierRank: 7,
    finish: 'gloss', numberFont: 'mono', cueBallMark: 'none', cueBallColor: '#ffffff', numberBadgeBg: '#ffffff', stripeBandWidth: 0.56,
    colors: set(['#ffe600', '#2f7bff', '#ff2d55', '#b04dff', '#ff8a00', '#00e08a', '#ff4d6d', '#14141c']),
    glow: { color: '#ffffff', blur: 8 } },
];

export const BALL_TEXTURE_OVERRIDES: Record<string, Partial<BallTexture>> = {
  balls_marble: { specular: 0.85, bump: 0.02 },
  balls_nebula: { reflection: 0.4, rimLight: 0.55 },
  balls_magma: { specular: 0.8, bump: 0.1 },
  balls_steel: { specular: 1, reflection: 0.5, bump: 0 },
  balls_dragon: { specular: 0.9, bump: 0.08 },
  balls_deco: { reflection: 0.35 },
};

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

// Flat 256x128 (longitude x latitude) texture for ball number n (1-15). Cached.
export function getBallFillTexture(skin: DesignedBallSet, n: number, w = 256, h = 128): ImageData | null {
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

/**
 * Builds and caches a 256x128 equirectangular (lon x lat) texture for ANY ball
 * (0 = cue ball, 1..15 = solids, 8-ball, stripes) of ANY ball set skin.
 * Striped balls carry an equatorial stripe sized from `skin.stripeBandWidth`,
 * patterned balls paint their pattern first, and object balls stamp crisp number
 * badges at two opposite equatorial poles (u = w*0.25 and u = w*0.75) so rotation
 * naturally spins both badges and stripes without polar distortion.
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
      let s = 177 + (skin.id.length * 31);
      const rand = () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
      };
      const dots = Math.round(60 + bump * 220);
      for (let k = 0; k < dots; k++) {
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${bump * 0.06})` : `rgba(0,0,0,${bump * 0.06})`;
        ctx.fillRect(rand() * w, rand() * h, 1.4, 1.4);
      }
    }

    if (skin.cueBallMark === 'red-dot') {
      const dotR = 0.145 * (h / Math.PI); // matches visual ~0.15R radius at equator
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

  // Base resin coat
  ctx.fillStyle = isStripe ? skin.cueBallColor : col;
  ctx.fillRect(0, 0, w, h);

  // Equatorial colored stripe for balls 9..15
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

  // Patterned skins paint into the colored region before stamping badges
  if (skin.ballPattern) {
    const fill = getBallFillTexture(skin as DesignedBallSet, ballId, w, h);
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

  // Micro texture speckle
  if (bump > 0.01) {
    let s = 211 + ballId * 97 + skin.id.length * 19;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const dots = Math.round(90 + bump * 280);
    for (let k = 0; k < dots; k++) {
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${bump * 0.05})` : `rgba(0,0,0,${bump * 0.06})`;
      ctx.fillRect(rand() * w, rand() * h, 1.3, 1.3);
    }
  }

  // Two opposite pole number badges along equator (u = 0.25*w and u = 0.75*w, lat = 0)
  // At equator (cos(lat) = 1), du/dtheta == dv/dphi == h/PI, so circles map distortion-free!
  const pxPerRad = h / Math.PI;
  const badgeAngularR = Math.asin(0.45);
  const badgeR = badgeAngularR * pxPerRad; // ~19px on 256x128
  const fontPx = Math.round(ballId >= 10 ? badgeR * 0.98 : badgeR * 1.12);
  const fontFamily = skin.numberFont === 'mono' ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'Inter, system-ui, sans-serif';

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
 * using the ball's full 3x3 orientation matrix (rotating each surface normal by M^T),
 * with precomputed active pixels, smooth outer edge anti-aliasing, and bilinear sampling.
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

        // Local normal = M^T * worldNormal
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

