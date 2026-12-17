// Procedural pattern and carving painters for cue segments, table cloth and table rails.
// Draw once into an offscreen canvas per skin (renderPatternCanvas caches it), then reuse every frame.

import {
  isWorldCarving,
  paintWorldCarving,
  paintWorldFelt,
  type WorldCarvingKind,
  type WorldFeltId,
} from './worldTableArt';

export type PatternId =
  | WorldFeltId
  | 'scales' | 'snake' | 'croc' | 'braid' | 'greekKey' | 'deco' | 'damascus' | 'marble'
  | 'chevron' | 'rug' | 'tartan' | 'quilt' | 'galaxy' | 'lava' | 'rune'
  | 'brushedSteel' | 'herringbone' | 'frost' | 'circuit' | 'filigree'
  | 'baizeBorder' | 'parlorDamask' | 'cashmereWeave' | 'grandMedallion'
  | 'arcadeGrid' | 'alpineTimber' | 'canopyLeaf' | 'copperHammered';

export type CarvingKind =
  | WorldCarvingKind
  | 'vine' | 'celtic' | 'greekKey' | 'rope' | 'dragonScale'
  | 'riveted' | 'circuit' | 'fluted' | 'inlaidBand' | 'marquetry' | 'hammered';

export interface PatternSpec {
  id: PatternId;
  colors: string[]; // meaning per pattern is noted at each painter
  scale?: number; // 1 = default size
  seed?: number;
  opacity?: number; // used by the compositor, not by the painter
}

export interface CarvingSpec {
  kind: CarvingKind;
  wood: string; // base rail wood colour
  accent?: string; // carved highlight colour
  scale?: number;
  seed?: number;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type RGB = [number, number, number];

const rgb = (h: string): RGB => {
  const c = h.replace('#', '');
  const f = c.length === 3 ? c.split('').map((x) => x + x).join('') : c;
  const n = parseInt(f, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (r: number, g: number, b: number) => {
  const k = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + ((1 << 24) + (k(r) << 16) + (k(g) << 8) + k(b)).toString(16).slice(1);
};
export const shade = (c: string, a: number) => {
  const [r, g, b] = rgb(c);
  const t = a < 0 ? 0 : 255;
  const p = Math.abs(a);
  return toHex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
};
const mixHex = (a: string, b: string, t: number) => {
  const x = rgb(a), y = rgb(b);
  return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
};
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ramp = (cols: RGB[], t: number): RGB => {
  const x = Math.max(0, Math.min(0.9999, t)) * (cols.length - 1);
  const i = Math.floor(x);
  return mixRgb(cols[i], cols[i + 1], x - i);
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(ix: number, iy: number, seed: number) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, seed: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, seed: number, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += amp * vnoise(x * f, y * f, seed + i * 17); f *= 2; amp *= 0.5; }
  return s;
}

function field(c: Ctx, w: number, h: number, fn: (x: number, y: number) => RGB) {
  const img = c.createImageData(w, h);
  const d = img.data;
  const step = w * h > 160000 ? 2 : 1;
  if (step === 1) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const [r, g, b] = fn(x, y);
        const i = (y * w + x) * 4;
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
      }
    }
  } else {
    for (let y = 0; y < h; y += 2) {
      const y1 = y + 1 < h ? y + 1 : y;
      for (let x = 0; x < w; x += 2) {
        const [r, g, b] = fn(x, y);
        const x1 = x + 1 < w ? x + 1 : x;
        const i00 = (y * w + x) * 4;
        const i01 = (y * w + x1) * 4;
        const i10 = (y1 * w + x) * 4;
        const i11 = (y1 * w + x1) * 4;
        d[i00] = r; d[i00 + 1] = g; d[i00 + 2] = b; d[i00 + 3] = 255;
        d[i01] = r; d[i01 + 1] = g; d[i01 + 2] = b; d[i01 + 3] = 255;
        d[i10] = r; d[i10 + 1] = g; d[i10 + 2] = b; d[i10 + 3] = 255;
        d[i11] = r; d[i11 + 1] = g; d[i11 + 2] = b; d[i11 + 3] = 255;
      }
    }
  }
  c.putImageData(img, 0, 0);
}

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function diamond(c: Ctx, cx: number, cy: number, rx: number, ry: number) {
  c.beginPath();
  c.moveTo(cx, cy - ry); c.lineTo(cx + rx, cy); c.lineTo(cx, cy + ry); c.lineTo(cx - rx, cy);
  c.closePath();
}

// Stroke helper. carve=true gives a relief look (dark shadow edge, light edge, base); false gives an inlay look.
function inker(c: Ctx, carve: boolean) {
  return (path: () => void, wd: number, col: string) => {
    const run = (ox: number, oy: number, w2: number, s: string) => {
      c.save(); c.translate(ox, oy); c.beginPath(); path();
      c.lineWidth = w2; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = s; c.stroke(); c.restore();
    };
    if (carve) { run(2.6, 2.6, wd, shade(col, -0.7)); run(-1.8, -1.8, wd, shade(col, 0.45)); run(0, 0, wd * 0.86, col); }
    else { run(0, 0, wd + 3, shade(col, -0.6)); run(0, 0, wd, col); run(-0.8, -0.8, wd * 0.35, shade(col, 0.4)); }
  };
}

// colors: [base, ...tones]. Overlapping dragon/fish scales.
function scales(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const sz = 30 * s;
  c.fillStyle = shade(cols[0], -0.5); c.fillRect(0, 0, w, h);
  for (let row = 0; row * sz * 0.5 < h + sz; row++) {
    const y = row * sz * 0.5;
    for (let i = -1; i * sz < w + sz; i++) {
      const cx = i * sz + (row % 2 ? sz / 2 : 0);
      const col = cols[(i + row + cols.length * 1000) % cols.length];
      const g = c.createRadialGradient(cx, y + sz * 0.1, sz * 0.05, cx, y, sz * 0.55);
      g.addColorStop(0, shade(col, 0.35)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.45));
      c.fillStyle = g; c.beginPath(); c.arc(cx, y, sz * 0.5, 0, Math.PI); c.closePath(); c.fill();
      c.strokeStyle = shade(col, -0.65); c.lineWidth = 1.2; c.stroke();
    }
  }
}

// colors: [light skin, dark skin, belly marking]. Diamond-back snake skin.
function snake(c: Ctx, w: number, h: number, s: number, cols: string[], r: () => number) {
  const sz = 26 * s;
  c.fillStyle = shade(cols[0], -0.55); c.fillRect(0, 0, w, h);
  for (let row = 0; row * sz * 0.5 < h + sz; row++) {
    const y = row * sz * 0.5;
    for (let i = -1; i * sz < w + sz; i++) {
      const cx = i * sz + (row % 2 ? sz / 2 : 0);
      const band = 0.5 + 0.5 * Math.sin(y / (sz * 2.2) + i * 0.15);
      const col = mixHex(cols[0], cols[1], band);
      const g = c.createLinearGradient(cx - sz * 0.5, y - sz * 0.5, cx + sz * 0.5, y + sz * 0.5);
      g.addColorStop(0, shade(col, 0.3)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.45));
      c.fillStyle = g; diamond(c, cx, y, sz * 0.48, sz * 0.48); c.fill();
      c.strokeStyle = shade(col, -0.7); c.lineWidth = 1; c.stroke();
      c.fillStyle = cols[2] ?? shade(col, -0.5); c.globalAlpha = 0.7;
      diamond(c, cx, y, sz * 0.14, sz * 0.14); c.fill(); c.globalAlpha = 1;
    }
  }
  for (let k = 0; k < (w * h) / 40; k++) { c.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; c.fillRect(r() * w, r() * h, 1.4, 1.4); }
}

// colors: [tone A, tone B]. Crocodile scutes.
function croc(c: Ctx, w: number, h: number, s: number, cols: string[], r: () => number) {
  c.fillStyle = shade(cols[0], -0.6); c.fillRect(0, 0, w, h);
  const rh = 22 * s;
  for (let y = 0; y < h + rh; y += rh) {
    let x = -r() * 30 * s;
    while (x < w) {
      const cw = (20 + r() * 22) * s, ch = rh * (0.82 + r() * 0.2);
      const col = mixHex(cols[0], cols[1] ?? cols[0], r());
      const g = c.createLinearGradient(x, y, x + cw, y + ch);
      g.addColorStop(0, shade(col, 0.3)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.45));
      c.fillStyle = g; rr(c, x + 1, y + 1, cw - 2, ch - 2, 5 * s); c.fill();
      c.strokeStyle = shade(col, -0.7); c.lineWidth = 1.2; c.stroke();
      c.fillStyle = shade(col, -0.55);
      for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + cw * (0.25 + r() * 0.5), y + ch * (0.25 + r() * 0.5), 0.9 * s, 0, 6.28); c.fill(); }
      x += cw;
    }
  }
}

// colors: [background, strand A, strand B]. Over-under interlace.
function braid(c: Ctx, w: number, h: number, s: number, cols: string[], carve: boolean) {
  c.fillStyle = cols[0]; c.fillRect(0, 0, w, h);
  const ink = inker(c, carve);
  const amp = h * 0.26, per = 64 * s, mid = h / 2, lw = Math.max(4, h * 0.17);
  const yy = (x: number, ph: number) => mid + Math.sin((x / per) * Math.PI * 2 + ph) * amp;
  const strand = (ph: number, col: string, x0: number, x1: number) =>
    ink(() => { c.moveTo(x0, yy(x0, ph)); for (let x = x0; x <= x1; x += 2) c.lineTo(x, yy(x, ph)); }, lw, col);
  const a = cols[1], b = cols[2] ?? cols[1];
  strand(0, a, -4, w + 4); strand(Math.PI, b, -4, w + 4);
  for (let k = 0; (k * per) / 2 < w + per; k++) {
    const x = (k * per) / 2;
    if (k % 2 === 0) strand(0, a, x - per * 0.12, x + per * 0.12);
    else strand(Math.PI, b, x - per * 0.12, x + per * 0.12);
  }
}

// colors: [background, key line]. Meander border.
function greekKey(c: Ctx, w: number, h: number, s: number, cols: string[], carve: boolean) {
  c.fillStyle = cols[0]; c.fillRect(0, 0, w, h);
  const ink = inker(c, carve);
  const u = Math.min(h * 0.7, 44 * s), y0 = (h - u) / 2;
  for (let x = 0; x < w + u; x += u * 1.35) {
    ink(() => {
      c.moveTo(x, y0 + u); c.lineTo(x, y0); c.lineTo(x + u, y0); c.lineTo(x + u, y0 + u * 0.66);
      c.lineTo(x + u * 0.33, y0 + u * 0.66); c.lineTo(x + u * 0.33, y0 + u * 0.33); c.lineTo(x + u * 0.66, y0 + u * 0.33);
    }, Math.max(2, u * 0.12), cols[1]);
  }
  ink(() => { c.moveTo(0, y0 - u * 0.15); c.lineTo(w, y0 - u * 0.15); }, Math.max(1.5, u * 0.05), cols[1]);
  ink(() => { c.moveTo(0, y0 + u * 1.15); c.lineTo(w, y0 + u * 1.15); }, Math.max(1.5, u * 0.05), cols[1]);
}

// colors: [background, ring A, ring B, ...]. Art deco fans.
function deco(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  c.fillStyle = cols[0]; c.fillRect(0, 0, w, h);
  const cell = 36 * s;
  for (let row = 0; row * cell * 0.5 < h + cell; row++) {
    const y = row * cell * 0.5 + cell * 0.5;
    for (let i = -1; i * cell < w + cell; i++) {
      const cx = i * cell + (row % 2 ? cell / 2 : 0);
      for (let k = 0; k < 4; k++) {
        const rad = cell * 0.5 * (1 - k / 4);
        c.fillStyle = k % 2 ? cols[0] : cols[1 + (k % Math.max(1, cols.length - 1))] ?? cols[1];
        c.beginPath(); c.arc(cx, y, rad, Math.PI, 0); c.closePath(); c.fill();
        c.strokeStyle = cols[1]; c.lineWidth = 1; c.stroke();
      }
    }
  }
}

// colors: [dark steel, mid, light, accent]. Pattern-welded steel.
function damascus(c: Ctx, w: number, h: number, s: number, cols: string[], seed: number) {
  const ramps = cols.map(rgb);
  field(c, w, h, (x, y) => {
    const warp = fbm(x / (90 * s), y / (18 * s), seed, 4) * 14;
    const t = 0.5 + 0.5 * Math.sin(y / (3.2 * s) + warp + Math.sin(x / (40 * s)) * 1.5);
    return ramp(ramps, t);
  });
}

// colors: [base stone, vein, tint]. Veined marble.
function marble(c: Ctx, w: number, h: number, s: number, cols: string[], seed: number) {
  const base = rgb(cols[0]), vein = rgb(cols[1]), tint = rgb(cols[2] ?? cols[0]);
  field(c, w, h, (x, y) => {
    const n = fbm(x / (120 * s), y / (120 * s), seed, 5);
    const v = Math.pow(1 - Math.abs(2 * fbm(x / (90 * s) + 9, y / (90 * s), seed + 3, 5) - 1), 9);
    return mixRgb(mixRgb(base, tint, n), vein, Math.min(1, v * 1.2));
  });
}

// colors: [void, mid nebula, bright nebula, highlight]. Nebula with stars.
function galaxy(c: Ctx, w: number, h: number, s: number, cols: string[], seed: number) {
  const ramps = cols.map(rgb);
  field(c, w, h, (x, y) => {
    const n = fbm(x / (110 * s), y / (110 * s), seed, 5);
    const col = ramp(ramps, Math.pow(n, 1.4) * 1.5 - 0.1);
    if (hash(x, y, seed) > 0.9985) return [255, 255, 255];
    return col;
  });
}

// colors: [rock, crack glow, hot core]. Cooled lava crust.
function lava(c: Ctx, w: number, h: number, s: number, cols: string[], seed: number) {
  const rock = rgb(cols[0]), glow = rgb(cols[1]), hot = rgb(cols[2] ?? cols[1]);
  field(c, w, h, (x, y) => {
    const v = fbm(x / (70 * s), y / (70 * s), seed, 5);
    const d = Math.abs(v - 0.5);
    const crust = mixRgb(rock, [rock[0] * 1.7 + 10, rock[1] * 1.5 + 6, rock[2] * 1.4 + 4], fbm(x / (9 * s), y / (9 * s), seed + 5, 2));
    if (d < 0.025) return mixRgb(glow, hot, 1 - d / 0.025);
    const g = Math.max(0, 1 - d / 0.14);
    return mixRgb(crust, glow, g * g * 0.7);
  });
}

// colors: [row A, row B, row C...]. Tribal zig-zag bands.
function chevron(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const rowh = 16 * s, step = 16 * s, amp = 8 * s;
  c.fillStyle = cols[0]; c.fillRect(0, 0, w, h);
  let idx = 0;
  for (let y = -rowh; y < h + rowh; y += rowh) {
    c.fillStyle = cols[idx++ % cols.length];
    c.beginPath(); c.moveTo(0, y);
    for (let x = 0, up = false; x <= w + step; x += step, up = !up) c.lineTo(x, y + (up ? -amp : amp));
    c.lineTo(w + step, h + rowh * 2); c.lineTo(0, h + rowh * 2); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.2; c.stroke();
  }
}

// colors: [field, border, accent, accent2]. Persian rug with medallion, spandrels and bordered edge.
function rug(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [fieldC, border, a1, a2] = [cols[0], cols[1], cols[2] ?? cols[1], cols[3] ?? cols[2] ?? cols[1]];
  c.fillStyle = fieldC; c.fillRect(0, 0, w, h);
  const b = Math.min(w, h) * 0.09;
  const frame = (inset: number, lw: number, col: string) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(inset, inset, w - inset * 2, h - inset * 2); };
  c.fillStyle = border; c.fillRect(0, 0, w, h);
  c.fillStyle = fieldC; c.fillRect(b * 2.1, b * 2.1, w - b * 4.2, h - b * 4.2);
  frame(b * 0.4, b * 0.18, a1); frame(b * 1.7, b * 0.18, a1); frame(b * 2.05, b * 0.08, a2);
  for (let x = b * 0.6; x < w - b * 0.6; x += b * 0.9) {
    c.fillStyle = a1; diamond(c, x, b * 1.05, b * 0.34, b * 0.34); c.fill();
    diamond(c, x, h - b * 1.05, b * 0.34, b * 0.34); c.fill();
    c.fillStyle = a2; diamond(c, x, b * 1.05, b * 0.12, b * 0.12); c.fill();
    diamond(c, x, h - b * 1.05, b * 0.12, b * 0.12); c.fill();
  }
  for (let y = b * 0.6; y < h - b * 0.6; y += b * 0.9) {
    c.fillStyle = a1; diamond(c, b * 1.05, y, b * 0.34, b * 0.34); c.fill();
    diamond(c, w - b * 1.05, y, b * 0.34, b * 0.34); c.fill();
  }
  const m = b * 2.4, sp = 26 * s, cx = w / 2, cy = h / 2, mr = Math.min(h * 0.38, w * 0.2);
  for (let y = m; y < h - m; y += sp) {
    for (let x = m; x < w - m; x += sp) {
      const off = (Math.round((y - m) / sp) % 2) * sp * 0.5;
      const px = x + off;
      if (Math.abs(px - cx) / (mr * 1.7) + Math.abs(y - cy) / mr < 1.15) continue;
      c.globalAlpha = 0.5; c.fillStyle = a1; diamond(c, px, y, sp * 0.36, sp * 0.36); c.fill();
      c.fillStyle = a2; diamond(c, px, y, sp * 0.14, sp * 0.14); c.fill(); c.globalAlpha = 1;
    }
  }
  const mc = [border, fieldC, a1, a2, border];
  for (let k = 0; k < 5; k++) {
    const f = 1 - k * 0.19;
    c.fillStyle = mc[k]; diamond(c, cx, cy, mr * 1.7 * f, mr * f); c.fill();
    c.strokeStyle = a2; c.lineWidth = 1.5; c.stroke();
  }
  for (const [qx, qy] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]) {
    c.fillStyle = a1; c.globalAlpha = 0.55; diamond(c, qx, qy, mr * 0.55, mr * 0.4); c.fill(); c.globalAlpha = 1;
  }
}

// colors: [base, stripe 1, stripe 2, stripe 3]. Woven twill tartan.
function tartan(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  c.fillStyle = cols[0]; c.fillRect(0, 0, w, h);
  const seq = [24, 6, 8, 6, 24, 3, 6, 3].map((v) => v * s);
  const total = seq.reduce((a, b) => a + b, 0);
  const colAt = (i: number) => cols[1 + (i % Math.max(1, cols.length - 1))];
  for (let pass = 0; pass < 2; pass++) {
    c.globalAlpha = 0.55;
    for (let o = 0; o < (pass ? h : w) + total; o += total) {
      let p = o;
      seq.forEach((len, i) => {
        if (i % 2 === 1 || i === 4) { c.fillStyle = colAt(i); pass ? c.fillRect(0, p, w, len) : c.fillRect(p, 0, len, h); }
        p += len;
      });
    }
  }
  c.globalAlpha = 0.1; c.strokeStyle = '#000'; c.lineWidth = 1;
  for (let d = -h; d < w; d += 3) { c.beginPath(); c.moveTo(d, 0); c.lineTo(d + h, h); c.stroke(); }
  c.globalAlpha = 1;
}

// colors: [leather, button]. Tufted Chesterfield leather.
function quilt(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const sp = 34 * s;
  c.fillStyle = shade(cols[0], -0.5); c.fillRect(0, 0, w, h);
  for (let row = -1; row * sp * 0.5 < h + sp; row++) {
    const y = row * sp * 0.5;
    for (let i = -1; i * sp < w + sp; i++) {
      const cx = i * sp + (row % 2 ? sp / 2 : 0);
      const g = c.createRadialGradient(cx, y, 0, cx, y, sp * 0.5);
      g.addColorStop(0, shade(cols[0], 0.2)); g.addColorStop(0.7, cols[0]); g.addColorStop(1, shade(cols[0], -0.5));
      c.fillStyle = g; diamond(c, cx, y, sp * 0.5, sp * 0.5); c.fill();
      c.strokeStyle = shade(cols[0], -0.7); c.lineWidth = 1.6; c.stroke();
    }
  }
  for (let row = -1; row * sp * 0.5 < h + sp; row++) {
    const y = row * sp * 0.5;
    for (let i = -1; i * sp < w + sp; i++) {
      const bx = i * sp + (row % 2 ? sp / 2 : 0) + sp * 0.5;
      const g = c.createRadialGradient(bx - 1, y - 1, 0.5, bx, y, 4 * s);
      g.addColorStop(0, shade(cols[1] ?? cols[0], 0.5)); g.addColorStop(1, shade(cols[1] ?? cols[0], -0.4));
      c.fillStyle = g; c.beginPath(); c.arc(bx, y, 3.6 * s, 0, 6.28); c.fill();
    }
  }
}

// colors: [background, glyph, glow]. Glowing runes.
function rune(c: Ctx, w: number, h: number, s: number, cols: string[], r: () => number) {
  c.fillStyle = cols[0]; c.fillRect(0, 0, w, h);
  const cell = 34 * s;
  const px = [0.25, 0.5, 0.75], py = [0.15, 0.5, 0.85];
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      if (r() < 0.2) continue;
      c.shadowBlur = 8 * s; c.shadowColor = cols[2] ?? cols[1]; c.strokeStyle = cols[1]; c.lineWidth = 2 * s;
      c.beginPath(); c.moveTo(x + cell * 0.5, y + cell * 0.1); c.lineTo(x + cell * 0.5, y + cell * 0.9);
      for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) {
        c.moveTo(x + px[Math.floor(r() * 3)] * cell, y + py[Math.floor(r() * 3)] * cell);
        c.lineTo(x + px[Math.floor(r() * 3)] * cell, y + py[Math.floor(r() * 3)] * cell);
      }
      c.stroke();
    }
  }
  c.shadowBlur = 0;
}

function woodBase(c: Ctx, w: number, h: number, wood: string, r: () => number) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, shade(wood, 0.12)); g.addColorStop(0.5, wood); g.addColorStop(1, shade(wood, -0.35));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < h * 1.2; i++) {
    c.strokeStyle = `rgba(0,0,0,${0.03 + r() * 0.06})`; c.lineWidth = 0.6 + r();
    const y = r() * h; c.beginPath(); c.moveTo(0, y);
    c.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 6, w * 0.7, y + (r() - 0.5) * 6, w, y + (r() - 0.5) * 4); c.stroke();
  }
}

function vine(c: Ctx, w: number, h: number, s: number, acc: string, ink: ReturnType<typeof inker>) {
  const mid = h / 2, amp = h * 0.2, per = 120 * s;
  const y = (x: number) => mid + Math.sin((x / per) * Math.PI * 2) * amp;
  ink(() => { c.moveTo(-5, y(-5)); for (let x = -5; x <= w + 5; x += 3) c.lineTo(x, y(x)); }, h * 0.07, acc);
  for (let x = per * 0.2, n = 0; x < w; x += per * 0.5, n++) {
    const up = n % 2 ? 1 : -1, yy = y(x), L = h * 0.32;
    ink(() => {
      c.moveTo(x, yy); c.quadraticCurveTo(x + L * 0.4, yy + up * L * 0.95, x + L, yy + up * L * 0.3);
      c.quadraticCurveTo(x + L * 0.45, yy + up * L * 0.1, x, yy);
    }, h * 0.035, acc);
    ink(() => { c.moveTo(x, yy); c.lineTo(x + L * 0.75, yy + up * L * 0.32); }, h * 0.018, acc);
    ink(() => { c.arc(x + L * 0.1, yy - up * h * 0.14, h * 0.05, 0, Math.PI * 1.6); }, h * 0.03, acc);
    ink(() => { c.arc(x + per * 0.25, yy + up * h * 0.1, h * 0.028, 0, 6.28); }, h * 0.03, acc);
  }
}

function rope(c: Ctx, w: number, h: number, s: number, acc: string, ink: ReturnType<typeof inker>) {
  const step = 14 * s;
  for (let x = -h; x < w + h; x += step) ink(() => { c.moveTo(x, h * 0.85); c.lineTo(x + h * 0.55, h * 0.15); }, h * 0.16, acc);
  ink(() => { c.moveTo(0, h * 0.08); c.lineTo(w, h * 0.08); }, h * 0.05, acc);
  ink(() => { c.moveTo(0, h * 0.92); c.lineTo(w, h * 0.92); }, h * 0.05, acc);
}

// colors: [baseSteel, darkBand, borderAccent, highlight]. Anisotropic brushed steel with chamfered tournament frame.
function brushedSteel(c: Ctx, w: number, h: number, s: number, cols: string[], seed: number) {
  const base = rgb(cols[0]), dark = rgb(cols[1] ?? cols[0]), hi = rgb(cols[3] ?? cols[2] ?? '#cbd5e1');
  const r = rng(seed);
  field(c, w, h, (x, y) => {
    const streak = fbm(x / (95 * s), y / (3.2 * s), seed, 3);
    const cross = fbm(x / (24 * s), y / (24 * s), seed + 13, 2);
    const t = Math.max(0, Math.min(1, streak * 0.72 + cross * 0.28));
    return t < 0.5 ? mixRgb(dark, base, t * 2) : mixRgb(base, hi, (t - 0.5) * 1.1);
  });

  // Subtle metallic hairline scratches & octagonal tournament pinstripe frame
  c.save();
  for (let i = 0; i < (w * h) / 900; i++) {
    c.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
    c.lineWidth = 0.8;
    const x = r() * w, y = r() * h, len = (24 + r() * 64) * s;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + (r() - 0.5) * 3); c.stroke();
  }
  const acc = cols[2] ?? '#94a3b8';
  const m = Math.min(w, h) * 0.08, ch = m * 1.1;
  c.strokeStyle = acc; c.lineWidth = 2; c.globalAlpha = 0.65;
  c.beginPath();
  c.moveTo(m + ch, m); c.lineTo(w - m - ch, m); c.lineTo(w - m, m + ch);
  c.lineTo(w - m, h - m - ch); c.lineTo(w - m - ch, h - m); c.lineTo(m + ch, h - m);
  c.lineTo(m, h - m - ch); c.lineTo(m, m + ch); c.closePath(); c.stroke();
  c.globalAlpha = 0.35; c.lineWidth = 1;
  c.strokeRect(m * 1.35, m * 1.35, w - m * 2.7, h - m * 2.7);
  c.restore();
}

// colors: [base, darkTwill, lightTwill, trimLine]. Classic tailored herringbone weave with double border frame.
function herringbone(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, dark, light, accent] = [cols[0], cols[1] ?? cols[0], cols[2] ?? cols[0], cols[3] ?? '#d4af37'];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const colW = 14 * s, rowH = 10 * s;
  c.lineWidth = 1.6 * s;
  for (let cx = 0; cx < w + colW; cx += colW) {
    const flip = Math.round(cx / colW) % 2 === 0;
    for (let y = -rowH; y < h + rowH; y += rowH) {
      c.strokeStyle = flip ? dark : light;
      c.globalAlpha = 0.42;
      c.beginPath();
      if (flip) { c.moveTo(cx, y); c.lineTo(cx + colW, y + rowH); }
      else { c.moveTo(cx, y + rowH); c.lineTo(cx + colW, y); }
      c.stroke();
    }
  }
  c.globalAlpha = 0.72;
  const m = Math.min(w, h) * 0.085;
  c.strokeStyle = accent; c.lineWidth = 2.2; c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.globalAlpha = 0.38; c.lineWidth = 1; c.strokeRect(m * 1.4, m * 1.4, w - m * 2.8, h - m * 2.8);
  for (const [dx, dy] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]) {
    c.globalAlpha = 0.8; c.fillStyle = accent; diamond(c, dx, dy, 6 * s, 6 * s); c.fill();
  }
  c.globalAlpha = 1;
}

// colors: [deepIce, glacierMid, frostHighlight]. Crystalline Arctic frost shards & glacial veining.
function frost(c: Ctx, w: number, h: number, s: number, cols: string[], seed: number) {
  const deep = rgb(cols[0]), mid = rgb(cols[1] ?? cols[0]), hi = rgb(cols[2] ?? '#e0f2fe');
  const r = rng(seed + 19);
  field(c, w, h, (x, y) => {
    const baseN = fbm(x / (105 * s), y / (105 * s), seed, 4);
    const vein = Math.pow(1 - Math.abs(2 * fbm(x / (68 * s), y / (68 * s), seed + 7, 4) - 1), 7);
    return mixRgb(mixRgb(deep, mid, baseN), hi, Math.min(1, vein * 0.95));
  });
  c.save();
  for (let k = 0; k < 44; k++) {
    const cx = r() * w, cy = r() * h, rad = (14 + r() * 24) * s;
    c.strokeStyle = cols[2] ?? '#e0f2fe';
    c.globalAlpha = 0.16 + r() * 0.2;
    c.lineWidth = 1;
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3 + r() * 0.08;
      const ex = cx + Math.cos(ang) * rad, ey = cy + Math.sin(ang) * rad;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
      const bx = cx + Math.cos(ang) * rad * 0.55, by = cy + Math.sin(ang) * rad * 0.55;
      c.beginPath();
      c.moveTo(bx, by); c.lineTo(bx + Math.cos(ang + 0.65) * rad * 0.28, by + Math.sin(ang + 0.65) * rad * 0.28);
      c.moveTo(bx, by); c.lineTo(bx + Math.cos(ang - 0.65) * rad * 0.28, by + Math.sin(ang - 0.65) * rad * 0.28);
      c.stroke();
    }
  }
  c.restore();
}

// colors: [base, traceLine, nodeGlow]. Precision chamfered tournament circuit traces.
function circuit(c: Ctx, w: number, h: number, s: number, cols: string[], seed: number) {
  const [base, trace, glow] = [cols[0], cols[1] ?? '#94a3b8', cols[2] ?? '#7dd3fc'];
  const r = rng(seed + 31);
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const g = 28 * s;
  c.save();
  // Faint tech grid
  c.strokeStyle = trace; c.globalAlpha = 0.14; c.lineWidth = 0.8;
  for (let x = 0; x < w; x += g) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 0; y < h; y += g) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }

  // Corner & rail circuit bus lines leaving center crisp
  const m = Math.min(w, h) * 0.09;
  c.globalAlpha = 0.55; c.strokeStyle = trace; c.lineWidth = 1.6;
  for (let lane = 0; lane < 3; lane++) {
    const off = m * (0.65 + lane * 0.35);
    c.strokeRect(off, off, w - off * 2, h - off * 2);
  }
  for (let k = 0; k < 28; k++) {
    const horiz = r() > 0.5;
    const x0 = Math.round((r() * w) / g) * g, y0 = Math.round((r() * h) / g) * g;
    const distFromCenter = Math.hypot((x0 - w * 0.5) / w, (y0 - h * 0.5) / h);
    const alpha = distFromCenter < 0.24 ? 0.22 : 0.68;
    const seg = (2 + Math.floor(r() * 4)) * g;
    const d45 = g * (r() > 0.5 ? 1 : -1);
    const x1 = horiz ? x0 + seg : x0 + d45;
    const y1 = horiz ? y0 : y0 + seg;
    const x2 = x1 + (horiz ? g : 0);
    const y2 = y1 + (horiz ? d45 : g);
    c.globalAlpha = alpha; c.strokeStyle = r() > 0.65 ? glow : trace; c.lineWidth = 1.7;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.fillStyle = glow;
    c.beginPath(); c.arc(x0, y0, 2.4 * s, 0, 6.28); c.arc(x2, y2, 2.4 * s, 0, 6.28); c.fill();
  }
  c.restore();
}

// colors: [feltBase, darkTone, accentGold, highlight]. Ornate championship filigree border & crest frame.
function filigree(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, dark, acc, hi] = [cols[0], cols[1] ?? shade(cols[0], -0.35), cols[2] ?? '#d4af37', cols[3] ?? '#fde68a'];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  // Subtle quilted diamond undertone across field
  const sp = 36 * s;
  c.strokeStyle = dark; c.globalAlpha = 0.35; c.lineWidth = 1.2;
  for (let y = -sp; y < h + sp; y += sp) {
    for (let x = -sp; x < w + sp; x += sp) {
      const px = x + ((Math.round(y / sp) % 2) * sp) / 2;
      diamond(c, px, y, sp * 0.45, sp * 0.45); c.stroke();
    }
  }

  // Ornate double gilded frame + corner filigree rosettes
  const m = Math.min(w, h) * 0.085;
  c.globalAlpha = 0.78; c.strokeStyle = acc; c.lineWidth = 2.4;
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.globalAlpha = 0.45; c.lineWidth = 1.1; c.strokeStyle = hi;
  c.strokeRect(m * 1.45, m * 1.45, w - m * 2.9, h - m * 2.9);

  const cornerRosette = (cx: number, cy: number, sx: number, sy: number) => {
    c.save(); c.translate(cx, cy); c.scale(sx, sy);
    c.strokeStyle = acc; c.lineWidth = 2; c.globalAlpha = 0.82;
    c.beginPath(); c.arc(0, 0, m * 0.52, 0, Math.PI * 0.5); c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(m * 0.65, m * 0.15, m * 0.9, m * 0.9);
    c.quadraticCurveTo(m * 0.15, m * 0.65, 0, 0); c.stroke();
    c.fillStyle = hi; diamond(c, m * 0.34, m * 0.34, 4 * s, 4 * s); c.fill();
    c.restore();
  };
  cornerRosette(m, m, 1, 1);
  cornerRosette(w - m, m, -1, 1);
  cornerRosette(m, h - m, 1, -1);
  cornerRosette(w - m, h - m, -1, -1);

  // Subtle central halo framing centerLogo
  c.globalAlpha = 0.35; c.strokeStyle = acc; c.lineWidth = 1.8;
  c.beginPath(); c.ellipse(w * 0.5, h * 0.5, Math.min(w * 0.2, h * 0.36), Math.min(h * 0.25, w * 0.14), 0, 0, 6.28); c.stroke();
  c.restore();
}

function riveted(c: Ctx, w: number, h: number, s: number, acc: string, wood: string, ink: ReturnType<typeof inker>) {
  ink(() => { c.moveTo(0, h * 0.16); c.lineTo(w, h * 0.16); }, h * 0.05, acc);
  ink(() => { c.moveTo(0, h * 0.84); c.lineTo(w, h * 0.84); }, h * 0.05, acc);
  // Recessed center plate
  c.fillStyle = shade(wood, -0.22);
  c.fillRect(0, h * 0.24, w, h * 0.52);
  const step = 48 * s;
  for (let x = step * 0.5; x < w; x += step) {
    for (const ry of [h * 0.32, h * 0.68]) {
      const g = c.createRadialGradient(x - 1, ry - 1, 0.5, x, ry, h * 0.085);
      g.addColorStop(0, shade(acc, 0.45));
      g.addColorStop(0.65, acc);
      g.addColorStop(1, shade(acc, -0.55));
      c.fillStyle = g;
      c.beginPath(); c.arc(x, ry, h * 0.075, 0, 6.28); c.fill();
    }
  }
}

function railCircuit(c: Ctx, w: number, h: number, s: number, acc: string, ink: ReturnType<typeof inker>) {
  const per = 96 * s;
  ink(() => { c.moveTo(0, h * 0.14); c.lineTo(w, h * 0.14); }, h * 0.04, acc);
  ink(() => { c.moveTo(0, h * 0.86); c.lineTo(w, h * 0.86); }, h * 0.04, acc);
  for (let x = 0; x < w + per; x += per) {
    ink(() => {
      c.moveTo(x, h * 0.34); c.lineTo(x + per * 0.35, h * 0.34);
      c.lineTo(x + per * 0.52, h * 0.66); c.lineTo(x + per * 0.88, h * 0.66);
    }, h * 0.06, acc);
    ink(() => { c.arc(x + per * 0.35, h * 0.34, h * 0.045, 0, 6.28); }, h * 0.03, acc);
    ink(() => { c.arc(x + per * 0.88, h * 0.66, h * 0.045, 0, 6.28); }, h * 0.03, acc);
  }
}

// colors: [base, darkStripe, accentTrim, lightTone]. Classic tournament baize with corner brackets & tailored border.
function baizeBorder(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, dark, acc, light] = [cols[0], cols[1] ?? shade(cols[0], -0.25), cols[2] ?? '#d4af37', cols[3] ?? shade(cols[0], 0.15)];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  // Subtle directional worsted nap sheen bands
  const band = 18 * s;
  for (let x = 0; x < w; x += band * 2) {
    c.fillStyle = dark; c.globalAlpha = 0.14; c.fillRect(x, 0, band, h);
    c.fillStyle = light; c.globalAlpha = 0.08; c.fillRect(x + band, 0, band, h);
  }
  const m = Math.min(w, h) * 0.078;
  // Double championship pinstripe border
  c.globalAlpha = 0.72; c.strokeStyle = acc; c.lineWidth = 2.2;
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.globalAlpha = 0.36; c.lineWidth = 1;
  c.strokeRect(m * 1.4, m * 1.4, w - m * 2.8, h - m * 2.8);
  // Corner L-brackets & center circle sight
  const arm = m * 0.9;
  c.globalAlpha = 0.88; c.strokeStyle = acc; c.lineWidth = 2.6;
  for (const [cx, cy, sx, sy] of [[m * 1.4, m * 1.4, 1, 1], [w - m * 1.4, m * 1.4, -1, 1], [m * 1.4, h - m * 1.4, 1, -1], [w - m * 1.4, h - m * 1.4, -1, -1]]) {
    c.beginPath();
    c.moveTo(cx, cy + sy * arm); c.lineTo(cx, cy); c.lineTo(cx + sx * arm, cy);
    c.stroke();
    c.fillStyle = acc; diamond(c, cx + sx * 6 * s, cy + sy * 6 * s, 3.6 * s, 3.6 * s); c.fill();
  }
  c.globalAlpha = 0.25; c.lineWidth = 1.5;
  c.beginPath(); c.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.16, 0, 6.28); c.stroke();
  c.restore();
}

// colors: [base, darkMotif, goldTrim, lightMotif]. Woven Victorian parlor jacquard damask.
function parlorDamask(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, dark, acc, light] = [cols[0], cols[1] ?? shade(cols[0], -0.3), cols[2] ?? '#d4af37', cols[3] ?? shade(cols[0], 0.2)];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  const sp = 42 * s;
  for (let row = -1; row * sp * 0.5 < h + sp; row++) {
    const y = row * sp * 0.5;
    for (let i = -1; i * sp < w + sp; i++) {
      const cx = i * sp + (row % 2 ? sp * 0.5 : 0);
      c.globalAlpha = 0.28;
      c.fillStyle = (i + row) % 2 ? dark : light;
      diamond(c, cx, y, sp * 0.34, sp * 0.42); c.fill();
      c.globalAlpha = 0.32;
      c.strokeStyle = acc; c.lineWidth = 0.9;
      diamond(c, cx, y, sp * 0.2, sp * 0.25); c.stroke();
      c.fillStyle = acc; c.globalAlpha = 0.28;
      c.beginPath(); c.arc(cx, y, 1.8 * s, 0, 6.28); c.fill();
    }
  }
  const m = Math.min(w, h) * 0.085;
  c.globalAlpha = 0.72; c.strokeStyle = acc; c.lineWidth = 2;
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.restore();
}

// colors: [base, darkTwill, lightTwill, trimGold]. Tactile woven cashmere basketweave twill.
function cashmereWeave(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, dark, light, acc] = [cols[0], cols[1] ?? shade(cols[0], -0.22), cols[2] ?? shade(cols[0], 0.16), cols[3] ?? '#e2c07d'];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  const cell = 14 * s;
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      const alt = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0;
      c.fillStyle = alt ? dark : light;
      c.globalAlpha = 0.22;
      c.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      c.strokeStyle = alt ? light : dark;
      c.globalAlpha = 0.28; c.lineWidth = 1;
      for (let t = 2; t < cell; t += 3.5) {
        c.beginPath();
        if (alt) { c.moveTo(x + 1, y + t); c.lineTo(x + cell - 1, y + t); }
        else { c.moveTo(x + t, y + 1); c.lineTo(x + t, y + cell - 1); }
        c.stroke();
      }
    }
  }
  const m = Math.min(w, h) * 0.08;
  c.globalAlpha = 0.75; c.strokeStyle = acc; c.lineWidth = 2;
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.globalAlpha = 0.4; c.lineWidth = 1;
  c.strokeRect(m * 1.45, m * 1.45, w - m * 2.9, h - m * 2.9);
  c.restore();
}

// colors: [baseTeal, deepTeal, goldAccent, brightTeal]. Championship center medallion + sunburst border.
function grandMedallion(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, deep, gold, hi] = [cols[0], cols[1] ?? shade(cols[0], -0.35), cols[2] ?? '#e0b23a', cols[3] ?? shade(cols[0], 0.25)];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  const cx = w * 0.5, cy = h * 0.5;
  // Subtle arena sunburst rays behind center medallion
  for (let i = 0; i < 24; i++) {
    const a0 = (i / 24) * Math.PI * 2;
    const a1 = ((i + 0.5) / 24) * Math.PI * 2;
    c.fillStyle = i % 2 === 0 ? deep : hi;
    c.globalAlpha = 0.12;
    c.beginPath(); c.moveTo(cx, cy);
    c.arc(cx, cy, Math.max(w, h) * 0.7, a0, a1); c.closePath(); c.fill();
  }
  // Ornate border & corner diamond medallions
  const m = Math.min(w, h) * 0.082;
  c.globalAlpha = 0.8; c.strokeStyle = gold; c.lineWidth = 2.6;
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.globalAlpha = 0.45; c.lineWidth = 1.2;
  c.strokeRect(m * 1.45, m * 1.45, w - m * 2.9, h - m * 2.9);
  for (const [qx, qy] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]) {
    c.globalAlpha = 0.85; c.fillStyle = deep; diamond(c, qx, qy, 12 * s, 12 * s); c.fill();
    c.strokeStyle = gold; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = gold; diamond(c, qx, qy, 5 * s, 5 * s); c.fill();
  }
  // Center championship emblem ring framing centerLogo
  const rx = Math.min(w * 0.22, h * 0.42), ry = Math.min(h * 0.28, w * 0.16);
  c.globalAlpha = 0.55; c.strokeStyle = gold; c.lineWidth = 2.4;
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 6.28); c.stroke();
  c.globalAlpha = 0.3; c.lineWidth = 1.2;
  c.beginPath(); c.ellipse(cx, cy, rx * 1.12, ry * 1.14, 0, 0, 6.28); c.stroke();
  c.restore();
}

function fluted(c: Ctx, w: number, h: number, s: number, acc: string, wood: string, ink: ReturnType<typeof inker>) {
  for (const ry of [h * 0.22, h * 0.42, h * 0.58, h * 0.78]) {
    ink(() => { c.moveTo(0, ry); c.lineTo(w, ry); }, h * 0.05, shade(wood, 0.14));
  }
  // Brass/silver trim bars & end-cap diamonds
  ink(() => { c.moveTo(0, h * 0.1); c.lineTo(w, h * 0.1); }, h * 0.035, acc);
  ink(() => { c.moveTo(0, h * 0.9); c.lineTo(w, h * 0.9); }, h * 0.035, acc);
  const step = 180 * s;
  for (let x = step * 0.5; x < w; x += step) {
    c.fillStyle = acc;
    diamond(c, x, h * 0.5, h * 0.12, h * 0.12); c.fill();
  }
}

function inlaidBand(c: Ctx, w: number, h: number, s: number, acc: string, ink: ReturnType<typeof inker>) {
  ink(() => { c.moveTo(0, h * 0.22); c.lineTo(w, h * 0.22); }, h * 0.055, acc);
  ink(() => { c.moveTo(0, h * 0.78); c.lineTo(w, h * 0.78); }, h * 0.055, acc);
  const step = 120 * s;
  for (let x = step * 0.5; x < w; x += step) {
    ink(() => {
      c.moveTo(x - h * 0.2, h * 0.5); c.lineTo(x, h * 0.34);
      c.lineTo(x + h * 0.2, h * 0.5); c.lineTo(x, h * 0.66); c.closePath();
    }, h * 0.035, acc);
  }
}

// colors: [base, darkBevel, lightGrid, accentBrass]. Crisp geometric arcade parlor court lines & corner bevels.
function arcadeGrid(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, dark, mid, acc] = [cols[0], cols[1] ?? shade(cols[0], -0.25), cols[2] ?? shade(cols[0], 0.2), cols[3] ?? '#c9a45c'];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  const cell = 44 * s;
  c.strokeStyle = dark; c.globalAlpha = 0.32; c.lineWidth = 1.1;
  for (let x = -h; x < w + h; x += cell) {
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h * 0.5, h); c.stroke();
    c.beginPath(); c.moveTo(x + h * 0.5, 0); c.lineTo(x, h); c.stroke();
  }
  const m = Math.min(w, h) * 0.08, ch = m * 0.85;
  c.globalAlpha = 0.75; c.strokeStyle = acc; c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(m + ch, m); c.lineTo(w - m - ch, m); c.lineTo(w - m, m + ch);
  c.lineTo(w - m, h - m - ch); c.lineTo(w - m - ch, h - m); c.lineTo(m + ch, h - m);
  c.lineTo(m, h - m - ch); c.lineTo(m, m + ch); c.closePath(); c.stroke();
  c.globalAlpha = 0.38; c.strokeStyle = mid; c.lineWidth = 1.4;
  c.strokeRect(m * 1.4, m * 1.4, w - m * 2.8, h - m * 2.8);
  c.globalAlpha = 0.3; c.strokeStyle = acc; c.lineWidth = 1.6;
  diamond(c, w * 0.5, h * 0.5, Math.min(w, h) * 0.16, Math.min(w, h) * 0.16); c.stroke();
  c.restore();
}

// colors: [base, darkSlate, lightFrost, trimSilver]. Crisp Nordic alpine hall chevron border & diamond center crest.
function alpineTimber(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, dark, light, acc] = [cols[0], cols[1] ?? shade(cols[0], -0.22), cols[2] ?? shade(cols[0], 0.16), cols[3] ?? '#e2e8f0'];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  const sp = 34 * s;
  for (let y = 0; y < h + sp; y += sp) {
    for (let x = 0; x < w + sp; x += sp) {
      c.strokeStyle = (Math.round(x / sp) + Math.round(y / sp)) % 2 === 0 ? dark : light;
      c.globalAlpha = 0.22; c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x - sp * 0.35, y); c.lineTo(x, y - sp * 0.28); c.lineTo(x + sp * 0.35, y);
      c.stroke();
    }
  }
  const m = Math.min(w, h) * 0.082;
  c.globalAlpha = 0.78; c.strokeStyle = acc; c.lineWidth = 2.2;
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.globalAlpha = 0.4; c.lineWidth = 1;
  c.strokeRect(m * 1.45, m * 1.45, w - m * 2.9, h - m * 2.9);
  for (const [cx, cy] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]) {
    c.globalAlpha = 0.85; c.fillStyle = acc; diamond(c, cx, cy, 7 * s, 7 * s); c.fill();
  }
  c.restore();
}

// colors: [baseGreen, deepShadow, midLeaf, borderTrim]. Botanical canopy tonal leaf weave with organic border.
function canopyLeaf(c: Ctx, w: number, h: number, s: number, cols: string[]) {
  const [base, deep, mid, acc] = [cols[0], cols[1] ?? shade(cols[0], -0.28), cols[2] ?? shade(cols[0], 0.18), cols[3] ?? '#a7f3d0'];
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  const sp = 44 * s;
  for (let row = 0; row * sp * 0.7 < h + sp; row++) {
    const y = row * sp * 0.7;
    for (let i = -1; i * sp < w + sp; i++) {
      const cx = i * sp + (row % 2 ? sp * 0.5 : 0);
      c.globalAlpha = 0.24;
      c.fillStyle = (i + row) % 2 ? deep : mid;
      c.beginPath();
      c.ellipse(cx, y, sp * 0.34, sp * 0.16, ((i + row) % 2 ? 0.55 : -0.55), 0, 6.28);
      c.fill();
      c.strokeStyle = deep; c.globalAlpha = 0.2; c.lineWidth = 0.9; c.stroke();
    }
  }
  const m = Math.min(w, h) * 0.08;
  c.globalAlpha = 0.65; c.strokeStyle = acc; c.lineWidth = 2;
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.restore();
}

// colors: [baseCopper, darkPatina, midHighlight, borderBronze]. Hand-hammered warm copper-terracotta patina.
function copperHammered(c: Ctx, w: number, h: number, s: number, cols: string[], seed: number) {
  const [base, dark, hi, acc] = [cols[0], cols[1] ?? shade(cols[0], -0.25), cols[2] ?? shade(cols[0], 0.18), cols[3] ?? '#e59a54'];
  const r = rng(seed + 41);
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  c.save();
  const sp = 28 * s;
  for (let y = 0; y < h + sp; y += sp * 0.8) {
    for (let x = 0; x < w + sp; x += sp) {
      const cx = x + (Math.round(y / (sp * 0.8)) % 2 ? sp * 0.5 : 0) + (r() - 0.5) * 4;
      const cy = y + (r() - 0.5) * 4;
      const g = c.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, sp * 0.5);
      g.addColorStop(0, hi); g.addColorStop(0.55, base); g.addColorStop(1, dark);
      c.globalAlpha = 0.32; c.fillStyle = g;
      c.beginPath(); c.arc(cx, cy, sp * 0.45, 0, 6.28); c.fill();
    }
  }
  const m = Math.min(w, h) * 0.085;
  c.globalAlpha = 0.72; c.strokeStyle = acc; c.lineWidth = 2.2;
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.globalAlpha = 0.38; c.lineWidth = 1;
  c.strokeRect(m * 1.4, m * 1.4, w - m * 2.8, h - m * 2.8);
  c.restore();
}

function marquetry(c: Ctx, w: number, h: number, s: number, acc: string, wood: string, ink: ReturnType<typeof inker>) {
  ink(() => { c.moveTo(0, h * 0.16); c.lineTo(w, h * 0.16); }, h * 0.045, acc);
  ink(() => { c.moveTo(0, h * 0.84); c.lineTo(w, h * 0.84); }, h * 0.045, acc);
  const step = 28 * s;
  for (let x = -step; x < w + step; x += step) {
    const col = Math.round(x / step) % 2 === 0 ? acc : shade(wood, -0.35);
    c.strokeStyle = col; c.lineWidth = h * 0.09; c.globalAlpha = 0.75;
    c.beginPath(); c.moveTo(x, h * 0.25); c.lineTo(x + step * 0.65, h * 0.5); c.lineTo(x, h * 0.75); c.stroke();
  }
  c.globalAlpha = 1;
}

function hammered(c: Ctx, w: number, h: number, s: number, acc: string, wood: string, ink: ReturnType<typeof inker>) {
  const step = 20 * s;
  for (let x = 0; x < w; x += step) {
    for (const ry of [h * 0.35, h * 0.65]) {
      const g = c.createRadialGradient(x, ry, 0.5, x, ry, h * 0.16);
      g.addColorStop(0, shade(wood, 0.15)); g.addColorStop(1, shade(wood, -0.32));
      c.fillStyle = g; c.globalAlpha = 0.6;
      c.beginPath(); c.arc(x + ((Math.round(ry) % 2) * step) / 2, ry, h * 0.14, 0, 6.28); c.fill();
    }
  }
  c.globalAlpha = 1;
  ink(() => { c.moveTo(0, h * 0.15); c.lineTo(w, h * 0.15); }, h * 0.05, acc);
  ink(() => { c.moveTo(0, h * 0.85); c.lineTo(w, h * 0.85); }, h * 0.05, acc);
}

export function paintPattern(c: Ctx, w: number, h: number, spec: PatternSpec) {
  const s = spec.scale ?? 1, seed = spec.seed ?? 7, cols = spec.colors, r = rng(seed);
  switch (spec.id) {
    case 'scales': return scales(c, w, h, s, cols);
    case 'snake': return snake(c, w, h, s, cols, r);
    case 'croc': return croc(c, w, h, s, cols, r);
    case 'braid': return braid(c, w, h, s, cols, false);
    case 'greekKey': return greekKey(c, w, h, s, cols, false);
    case 'deco': return deco(c, w, h, s, cols);
    case 'damascus': return damascus(c, w, h, s, cols, seed);
    case 'marble': return marble(c, w, h, s, cols, seed);
    case 'galaxy': return galaxy(c, w, h, s, cols, seed);
    case 'lava': return lava(c, w, h, s, cols, seed);
    case 'chevron': return chevron(c, w, h, s, cols);
    case 'rug': return rug(c, w, h, s, cols);
    case 'tartan': return tartan(c, w, h, s, cols);
    case 'quilt': return quilt(c, w, h, s, cols);
    case 'rune': return rune(c, w, h, s, cols, r);
    case 'brushedSteel': return brushedSteel(c, w, h, s, cols, seed);
    case 'herringbone': return herringbone(c, w, h, s, cols);
    case 'frost': return frost(c, w, h, s, cols, seed);
    case 'circuit': return circuit(c, w, h, s, cols, seed);
    case 'filigree': return filigree(c, w, h, s, cols);
    case 'baizeBorder': return baizeBorder(c, w, h, s, cols);
    case 'parlorDamask': return parlorDamask(c, w, h, s, cols);
    case 'cashmereWeave': return cashmereWeave(c, w, h, s, cols);
    case 'grandMedallion': return grandMedallion(c, w, h, s, cols);
    case 'arcadeGrid': return arcadeGrid(c, w, h, s, cols);
    case 'alpineTimber': return alpineTimber(c, w, h, s, cols);
    case 'canopyLeaf': return canopyLeaf(c, w, h, s, cols);
    case 'copperHammered': return copperHammered(c, w, h, s, cols, seed);
    default: return paintWorldFelt(c, w, h, spec.id, cols);
  }
}

// Rail strip with relief carving. Paint one long strip (e.g. 1600x64), then rotate/tile onto each rail.
export function paintCarving(c: Ctx, w: number, h: number, spec: CarvingSpec) {
  const s = spec.scale ?? 1, r = rng(spec.seed ?? 11);
  const acc = spec.accent ?? shade(spec.wood, 0.25);
  woodBase(c, w, h, spec.wood, r);
  if (isWorldCarving(spec.kind)) return paintWorldCarving(c, w, h, spec.kind, acc, spec.wood);
  const ink = inker(c, true);
  switch (spec.kind) {
    case 'vine': return vine(c, w, h, s, acc, ink);
    case 'rope': return rope(c, w, h, s, acc, ink);
    case 'celtic': c.save(); braid(c, w, h, s, [spec.wood, acc, shade(acc, -0.1)], true); return c.restore();
    case 'greekKey': c.save(); greekKey(c, w, h, s, [spec.wood, acc], true); return c.restore();
    case 'dragonScale': return scales(c, w, h, s * 0.8, [shade(spec.wood, 0.05), shade(spec.wood, 0.18), acc]);
    case 'riveted': return riveted(c, w, h, s, acc, spec.wood, ink);
    case 'circuit': return railCircuit(c, w, h, s, acc, ink);
    case 'fluted': return fluted(c, w, h, s, acc, spec.wood, ink);
    case 'inlaidBand': return inlaidBand(c, w, h, s, acc, ink);
    case 'marquetry': return marquetry(c, w, h, s, acc, spec.wood, ink);
    case 'hammered': return hammered(c, w, h, s, acc, spec.wood, ink);
  }
}

const MAX_PATTERN_CACHE = 20;
const cache = new Map<string, HTMLCanvasElement | OffscreenCanvas>();
function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const el = document.createElement('canvas'); el.width = w; el.height = h; return el;
}

function cacheGet(key: string): HTMLCanvasElement | OffscreenCanvas | undefined {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
  }
  return hit;
}

function cacheSet(key: string, cv: HTMLCanvasElement | OffscreenCanvas): void {
  cache.set(key, cv);
  while (cache.size > MAX_PATTERN_CACHE) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    const old = cache.get(oldestKey);
    cache.delete(oldestKey);
    if (old) {
      old.width = 0;
      old.height = 0;
    }
  }
}

export function renderPatternCanvas(spec: PatternSpec, w: number, h: number) {
  const key = JSON.stringify([spec, w, h]);
  let cv = cacheGet(key);
  if (!cv) { cv = makeCanvas(w, h); paintPattern(cv.getContext('2d') as Ctx, w, h, spec); cacheSet(key, cv); }
  return cv;
}

export function renderCarvingCanvas(spec: CarvingSpec, w: number, h: number) {
  const key = JSON.stringify([spec, w, h]);
  let cv = cacheGet(key);
  if (!cv) { cv = makeCanvas(w, h); paintCarving(cv.getContext('2d') as Ctx, w, h, spec); cacheSet(key, cv); }
  return cv;
}
