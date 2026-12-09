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

// Flat 256x128 (longitude x latitude) texture for ball number n (1-15). Cached.
export function getBallFillTexture(skin: DesignedBallSet, n: number, w = 256, h = 128): ImageData | null {
  if (!skin.ballPattern) return null;
  const key = `${skin.id}:${n}:${w}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const base = skin.colors[n > 8 ? n - 8 : n] ?? skin.colors[1];
  const p = skin.ballPattern;
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
  paintPattern(ctx, w, h, { id: p.id, colors: tones(p.mode, base, p.accent), scale: p.scale ?? 0.5, seed: 30 + n });
  const data = ctx.getImageData(0, 0, w, h);
  texCache.set(key, data);
  return data;
}

// Orthographic sphere sampler: maps the flat texture onto a ball and supports real rolling via yaw (spin) and pitch.
export function makeSphereRenderer(src: ImageData, diameter: number) {
  const D = diameter, out = new ImageData(D, D), r = D / 2;
  const nx = new Float32Array(D * D), ny = new Float32Array(D * D), nz = new Float32Array(D * D), inside = new Uint8Array(D * D);
  for (let y = 0; y < D; y++) {
    for (let x = 0; x < D; x++) {
      const px = (x + 0.5 - r) / r, py = (y + 0.5 - r) / r, d = px * px + py * py, i = y * D + x;
      if (d <= 1) { inside[i] = 1; nx[i] = px; ny[i] = py; nz[i] = Math.sqrt(1 - d); }
    }
  }
  const sw = src.width, sh = src.height, sd = src.data, od = out.data;
  return {
    imageData: out,
    render(yaw: number, pitch: number): ImageData {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      for (let i = 0; i < D * D; i++) {
        const o = i * 4;
        if (!inside[i]) { od[o + 3] = 0; continue; }
        const x1 = nx[i] * cy + nz[i] * sy, z1 = -nx[i] * sy + nz[i] * cy;
        const y2 = ny[i] * cp - z1 * sp, z2 = ny[i] * sp + z1 * cp;
        const lon = Math.atan2(x1, z2), lat = Math.asin(Math.max(-1, Math.min(1, y2)));
        const u = Math.min(sw - 1, Math.max(0, Math.floor((lon / (2 * Math.PI) + 0.5) * sw)));
        const v = Math.min(sh - 1, Math.max(0, Math.floor((lat / Math.PI + 0.5) * sh)));
        const s = (v * sw + u) * 4;
        od[o] = sd[s]; od[o + 1] = sd[s + 1]; od[o + 2] = sd[s + 2]; od[o + 3] = 255;
      }
      return out;
    },
  };
}
