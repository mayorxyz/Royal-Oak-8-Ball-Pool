/**
 * One-of-a-kind felt artwork and rail carvings for the 20 career world tables.
 * Every painter here is used by exactly one table.
 */
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type WorldFeltId =
  | 'stitchedQuilt' | 'cornerFans' | 'compassRose' | 'clockworkGears' | 'constellations'
  | 'aztecSun' | 'rosette' | 'snowflakes' | 'basaltCracks' | 'laurelWreath'
  | 'ripples' | 'girderSkyline' | 'monstera' | 'sunsetBands' | 'smokeSwirls'
  | 'isoCubes' | 'mountainRange' | 'cloudScrolls' | 'contourLines' | 'nineRack';
export type WorldCarvingKind =
  | 'beads' | 'scallop' | 'gearTeeth' | 'starInlay' | 'stepPyramid' | 'icicles' | 'flames'
  | 'laurel' | 'waveScroll' | 'bamboo' | 'nailedPlanks' | 'eggDart' | 'peaks';

const TAU = Math.PI * 2;
const lerp = (hex: string, t: number) => {
  const n = parseInt(hex.slice(1), 16);
  const to = t < 0 ? 0 : 255;
  const p = Math.abs(t);
  const f = (v: number) => Math.round(v + (to - v) * p);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
const random = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** Raised relief: shadow down-right, highlight up-left, then the face. */
function relief(c: Ctx, path: () => void, color: string, line = 0, depth = 3) {
  const pass = (o: number, style: string) => {
    c.save();
    c.translate(o, o);
    c.beginPath();
    path();
    if (line) {
      c.lineWidth = line;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.strokeStyle = style;
      c.stroke();
    } else {
      c.fillStyle = style;
      c.fill();
    }
    c.restore();
  };
  pass(depth, 'rgba(0,0,0,0.6)');
  pass(-depth * 0.55, 'rgba(255,255,255,0.42)');
  pass(0, color);
}

const circle = (c: Ctx, x: number, y: number, r: number) => {
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, TAU);
};
const poly = (c: Ctx, pts: number[][]) => {
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
const leaf = (c: Ctx, x: number, y: number, len: number, ang: number) => {
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  const nx = -Math.sin(ang) * len * 0.34, ny = Math.cos(ang) * len * 0.34;
  c.moveTo(x, y);
  c.quadraticCurveTo((x + ex) / 2 + nx, (y + ey) / 2 + ny, ex, ey);
  c.quadraticCurveTo((x + ex) / 2 - nx, (y + ey) / 2 - ny, x, y);
};
const star = (c: Ctx, x: number, y: number, r: number, points: number, inner = 0.42) =>
  poly(c, Array.from({ length: points * 2 }, (_, i) => {
    const a = (i * Math.PI) / points - Math.PI / 2, q = i % 2 ? r * inner : r;
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  }));

type Felt = (c: Ctx, w: number, h: number, base: string, acc: string) => void;

const FELTS: Record<WorldFeltId, Felt> = {
  stitchedQuilt: (c, w, h, base, acc) => {
    for (let x = -h; x < w + h; x += 100) {
      for (const d of [1, -1]) {
        relief(c, () => { c.moveTo(x, 0); c.lineTo(x + h * d, h); }, lerp(base, -0.25), 6);
        c.save();
        c.setLineDash([9, 9]);
        c.strokeStyle = acc; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 7, 0); c.lineTo(x + 7 + h * d, h); c.stroke();
        c.restore();
      }
    }
  },
  cornerFans: (c, w, h, base, acc) => {
    for (const [x, y, a] of [[0, 0, 0], [w, 0, 1], [w, h, 2], [0, h, 3]]) {
      for (let k = 0; k < 7; k++) {
        const s = a * (Math.PI / 2) + (k * Math.PI) / 14;
        relief(c, () => { c.moveTo(x, y); c.arc(x, y, 230, s + 0.02, s + Math.PI / 14 - 0.02); c.closePath(); }, lerp(base, k % 2 ? 0.14 : -0.18));
      }
      for (const r of [95, 250, 272]) relief(c, () => c.arc(x, y, r, a * (Math.PI / 2), (a + 1) * (Math.PI / 2)), acc, 3);
    }
  },
  compassRose: (c, w, h, base, acc) => {
    const x = w / 2, y = h / 2;
    for (const r of [h * 0.42, h * 0.36]) relief(c, () => circle(c, x, y, r), acc, 4);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU;
      relief(c, () => { c.moveTo(x + Math.cos(a) * h * 0.36, y + Math.sin(a) * h * 0.36); c.lineTo(x + Math.cos(a) * h * 0.42, y + Math.sin(a) * h * 0.42); }, acc, 2, 1);
    }
    relief(c, () => star(c, x, y, h * 0.34, 8, 0.3), lerp(base, 0.22), 0, 5);
    relief(c, () => star(c, x, y, h * 0.46, 4, 0.14), acc, 0, 5);
    for (let yy = 40; yy < h; yy += 70)
      for (const x0 of [30, w - 250])
        relief(c, () => { c.moveTo(x0, yy); for (let i = 0; i < 4; i++) c.quadraticCurveTo(x0 + i * 55 + 27, yy + (i % 2 ? 18 : -18), x0 + i * 55 + 55, yy); }, lerp(base, 0.2), 4);
  },
  clockworkGears: (c, _w, _h, base, acc) => {
    for (const [x, y, r, n] of [[120, 130, 95, 14], [278, 205, 70, 11], [880, 380, 115, 18], [725, 300, 62, 10], [860, 105, 55, 9], [160, 410, 60, 9]]) {
      relief(c, () => poly(c, Array.from({ length: n * 4 }, (_, i) => {
        const a = (i / (n * 4)) * TAU, q = i % 4 < 2 ? r : r * 0.82;
        return [x + Math.cos(a) * q, y + Math.sin(a) * q];
      })), lerp(base, 0.12), 0, 5);
      relief(c, () => circle(c, x, y, r * 0.6), lerp(base, -0.25));
      for (let i = 0; i < 5; i++) relief(c, () => { c.moveTo(x, y); c.lineTo(x + Math.cos((i / 5) * TAU) * r * 0.6, y + Math.sin((i / 5) * TAU) * r * 0.6); }, acc, r * 0.09);
      relief(c, () => circle(c, x, y, r * 0.18), acc);
    }
  },
  constellations: (c, w, h, base, acc) => {
    const r = random(91);
    for (let g = 0; g < 9; g++) {
      const cx = 90 + (g % 5) * 205, cy = g < 5 ? 110 : 380;
      const pts = Array.from({ length: 5 }, () => [cx + (r() - 0.5) * 150, cy + (r() - 0.5) * 140]);
      relief(c, () => pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))), lerp(base, 0.3), 1.6, 1);
      for (const [x, y] of pts) relief(c, () => star(c, x, y, 5 + r() * 7, 4, 0.3), acc, 0, 2);
    }
    relief(c, () => { c.arc(w / 2, h / 2, 70, 0.6, TAU - 0.6); c.quadraticCurveTo(w / 2 - 30, h / 2, w / 2 + 58, h / 2 + 40); }, acc, 0, 5);
    for (let i = 0; i < 220; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; c.fillRect(r() * w, r() * h, 2, 2); }
  },
  aztecSun: (c, w, h, base, acc) => {
    const x = w / 2, y = h / 2;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      relief(c, () => poly(c, [[x + Math.cos(a - 0.1) * 112, y + Math.sin(a - 0.1) * 112], [x + Math.cos(a) * 190, y + Math.sin(a) * 190], [x + Math.cos(a + 0.1) * 112, y + Math.sin(a + 0.1) * 112]]), lerp(base, -0.3));
    }
    for (const [r, t] of [[112, 0.18], [82, -0.3], [52, 0.25]]) relief(c, () => circle(c, x, y, r), lerp(base, t), 0, 4);
    relief(c, () => star(c, x, y, 46, 8, 0.6), acc);
    for (const x0 of [40, w - 200])
      for (const y0 of [40, h - 130])
        relief(c, () => poly(c, [[x0, y0 + 90], [x0, y0 + 60], [x0 + 30, y0 + 60], [x0 + 30, y0 + 30], [x0 + 60, y0 + 30], [x0 + 60, y0], [x0 + 100, y0], [x0 + 100, y0 + 30], [x0 + 130, y0 + 30], [x0 + 130, y0 + 60], [x0 + 160, y0 + 60], [x0 + 160, y0 + 90]]), lerp(base, -0.2), 0, 4);
  },
  rosette: (c, w, h, base, acc) => {
    const x = w / 2, y = h / 2;
    for (const [n, len, t] of [[24, 225, -0.22], [16, 170, 0.14], [12, 115, -0.3], [8, 65, 0.3]])
      for (let i = 0; i < n; i++) relief(c, () => leaf(c, x, y, len, (i / n) * TAU), lerp(base, t), 0, 3);
    relief(c, () => circle(c, x, y, 242), acc, 4);
    relief(c, () => circle(c, x, y, 18), acc);
    for (const px of [105, w - 105]) for (let i = 0; i < 8; i++) relief(c, () => leaf(c, px, y, 80, (i / 8) * TAU), acc, 2.5, 2);
  },
  snowflakes: (c, _w, _h, base, acc) => {
    for (const [x, y, r] of [[500, 250, 190], [150, 120, 85], [850, 380, 95], [175, 390, 55], [825, 115, 60]]) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const at = (d: number, off = 0, len = 0) => [x + Math.cos(a) * d + Math.cos(a + off) * len, y + Math.sin(a) * d + Math.sin(a + off) * len];
        relief(c, () => {
          c.moveTo(x, y); c.lineTo(at(r)[0], at(r)[1]);
          for (const f of [0.4, 0.65, 0.85]) for (const s of [0.8, -0.8]) { const p = at(r * f), q = at(r * f, s, r * 0.24 * (1.2 - f)); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
        }, acc, Math.max(3, r * 0.045), 3);
      }
      relief(c, () => star(c, x, y, r * 0.2, 6, 0.6), lerp(base, -0.2));
    }
  },
  basaltCracks: (c, w, h, base, acc) => {
    const r = random(47);
    const pts = Array.from({ length: 11 }, (_, i) => Array.from({ length: 6 }, (_, j) => [i * 100 + (r() - 0.5) * 60, j * 100 + (r() - 0.5) * 60]));
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 5; j++) {
        const q = [pts[i][j], pts[i + 1][j], pts[i + 1][j + 1], pts[i][j + 1]];
        const mx = q.reduce((s, p) => s + p[0], 0) / 4, my = q.reduce((s, p) => s + p[1], 0) / 4;
        relief(c, () => poly(c, q.map(([px, py]) => [mx + (px - mx) * 0.9, my + (py - my) * 0.9])), lerp(base, r() * 0.14 - 0.1), 0, 4);
      }
    c.save();
    c.shadowColor = acc; c.shadowBlur = 16; c.strokeStyle = acc; c.lineWidth = 3;
    for (const row of [1, 3]) { c.beginPath(); for (let i = 0; i <= 10; i++) c.lineTo(Math.min(w, pts[i][row][0]), Math.min(h, pts[i][row][1])); c.stroke(); }
    c.restore();
  },
  laurelWreath: (c, w, h, base, acc) => {
    const x = w / 2, y = h / 2, R = h * 0.38;
    for (const side of [1, -1]) {
      relief(c, () => c.arc(x, y, R, side > 0 ? -1.2 : Math.PI - 1.75, side > 0 ? 1.75 : Math.PI + 1.2), acc, 5);
      for (let k = 0; k < 11; k++) {
        const a = Math.PI / 2 - side * (0.2 + k * 0.245);
        const px = x + Math.cos(a) * R, py = y + Math.sin(a) * R, dir = a - side * Math.PI / 2;
        for (const o of [0.55, -0.55]) relief(c, () => leaf(c, px, py, 55, dir + o), lerp(acc, o > 0 ? -0.15 : 0.1), 0, 3);
      }
    }
    relief(c, () => star(c, x, y - R + 4, 30, 5), acc, 0, 4);
    for (const px of [130, w - 130]) relief(c, () => star(c, px, y, 55, 5), lerp(base, 0.18), 0, 5);
  },
  ripples: (c, _w, _h, base, acc) => {
    for (const [x, y, n] of [[220, 150, 6], [720, 340, 8], [880, 90, 4], [120, 420, 4]]) {
      for (let k = 1; k <= n; k++) relief(c, () => circle(c, x, y, k * 26), lerp(base, 0.16), 7 - k * 0.6, 3);
      relief(c, () => circle(c, x, y, 9), acc);
    }
    for (const [x, y] of [[470, 130], [430, 390], [930, 250]]) {
      relief(c, () => { c.arc(x, y, 42, 0.35, TAU - 0.1); c.lineTo(x, y); c.closePath(); }, lerp(base, -0.22), 0, 5);
      relief(c, () => star(c, x - 8, y - 8, 17, 8, 0.5), acc, 0, 2);
    }
  },
  girderSkyline: (c, w, h, base, acc) => {
    const r = random(12);
    for (let x = 0; x < w; x += 74) {
      for (const top of [false, true]) {
        const bh = 55 + r() * 105, y = top ? 0 : h - bh;
        relief(c, () => c.rect(x + 6, y, 62, bh), lerp(base, -0.28), 0, 5);
        c.fillStyle = acc;
        for (let wy = y + 10; wy < y + bh - 12; wy += 20) for (let wx = x + 14; wx < x + 58; wx += 16) if (r() > 0.45) c.fillRect(wx, wy, 6, 9);
      }
    }
    for (const y of [218, 282]) relief(c, () => c.rect(0, y - 4, w, 8), lerp(base, 0.2));
    for (let x = 0; x < w; x += 64) relief(c, () => { c.moveTo(x, 218); c.lineTo(x + 32, 282); c.lineTo(x + 64, 218); }, lerp(base, 0.2), 5);
  },
  monstera: (c, w, h, base, acc) => {
    for (const [x, y, dir] of [[0, 0, 0.6], [w, 0, 2.5], [0, h, -0.6], [w, h, -2.5]]) {
      for (const [o, len, t] of [[-0.55, 210, -0.2], [0.55, 210, -0.05], [0, 280, 0.14]]) {
        const a = dir + o;
        relief(c, () => leaf(c, x, y, len, a), lerp(base, t), 0, 6);
        relief(c, () => {
          c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len * 0.92, y + Math.sin(a) * len * 0.92);
          for (let f = 0.25; f < 0.8; f += 0.14) for (const s of [0.75, -0.75]) {
            const px = x + Math.cos(a) * len * f, py = y + Math.sin(a) * len * f;
            c.moveTo(px, py); c.lineTo(px + Math.cos(a + s) * len * 0.15, py + Math.sin(a + s) * len * 0.15);
          }
        }, acc, 2.5, 2);
      }
    }
  },
  sunsetBands: (c, w, h, base, acc) => {
    const x = w / 2, y = h * 0.62;
    for (let i = 0; i < 9; i++) relief(c, () => { const a = Math.PI + (i / 9) * Math.PI; c.moveTo(x, y); c.arc(x, y, 480, a + 0.05, a + 0.2); c.closePath(); }, lerp(base, 0.1), 0, 2);
    relief(c, () => { c.arc(x, y, 150, Math.PI, TAU); c.closePath(); }, acc, 0, 6);
    for (let k = 0; k < 6; k++) relief(c, () => c.rect(x - 210 + k * 28, y + 14 + k * 27, 420 - k * 56, 13 - k), lerp(acc, -k * 0.09), 0, 3);
    for (const [bx, by] of [[190, 120], [250, 90], [790, 130]]) relief(c, () => { c.moveTo(bx - 28, by); c.quadraticCurveTo(bx - 12, by - 18, bx, by); c.quadraticCurveTo(bx + 12, by - 18, bx + 28, by); }, lerp(base, -0.4), 4);
  },
  smokeSwirls: (c, w, _h, base, acc) => {
    const r = random(77);
    for (let k = 0; k < 14; k++) {
      const x0 = (k % 7) * (w / 7) + 20, y0 = k < 7 ? 110 : 380, dir = k % 2 ? 1 : -1;
      const size = 70 + r() * 30;
      relief(c, () => { for (let t = 0; t < 4.2 * Math.PI; t += 0.15) { const q = size * (1 - t / 15), a = t * dir + k; const px = x0 + Math.cos(a) * q, py = y0 + Math.sin(a) * q; t ? c.lineTo(px, py) : c.moveTo(px, py); } }, k % 3 ? lerp(base, 0.24) : acc, 5 + r() * 4, 4);
    }
  },
  isoCubes: (c, w, h, base) => {
    const s = 44, dx = s * 0.866;
    for (let row = 0; row * s * 1.5 < h + s; row++)
      for (let col = 0; col * dx * 2 < w + dx; col++) {
        const x = col * dx * 2 + (row % 2) * dx, y = row * s * 1.5;
        for (const [pts, t] of [
          [[[x, y - s], [x + dx, y - s / 2], [x, y], [x - dx, y - s / 2]], 0.3],
          [[[x - dx, y - s / 2], [x, y], [x, y + s], [x - dx, y + s / 2]], -0.08],
          [[[x + dx, y - s / 2], [x, y], [x, y + s], [x + dx, y + s / 2]], -0.42],
        ] as Array<[number[][], number]>) {
          c.beginPath(); poly(c, pts); c.fillStyle = lerp(base, t); c.fill();
          c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.5; c.stroke();
        }
      }
  },
  mountainRange: (c, w, h, base, acc) => {
    for (const [y, amp, t, seed] of [[h * 0.52, 190, 0.18, 3], [h * 0.74, 160, -0.08, 8], [h * 0.95, 130, -0.32, 15]]) {
      const r = random(seed), ridge: number[][] = [];
      for (let x = -40, i = 0; x <= w + 90; x += 85, i++) ridge.push([x, y - (i % 2 ? amp * (0.55 + r() * 0.45) : amp * 0.12)]);
      relief(c, () => poly(c, [...ridge, [w + 90, h + 20], [-40, h + 20]]), lerp(base, t), 0, 6);
      for (let i = 1; i < ridge.length - 1; i += 2) {
        const [px, py] = ridge[i];
        c.beginPath(); poly(c, [[px, py], [px + 24, py + 36], [px + 8, py + 28], [px - 6, py + 40], [px - 24, py + 36]]); c.fillStyle = acc; c.fill();
      }
    }
    relief(c, () => circle(c, w * 0.8, 70, 34), acc, 0, 4);
  },
  cloudScrolls: (c, _w, h, base, acc) => {
    for (let row = 0; row < 4; row++)
      for (let col = -1; col < 6; col++) {
        const x = col * 200 + (row % 2) * 100 + 60, y = row * (h / 4) + 62;
        relief(c, () => {
          for (const [ox, rr] of [[0, 34], [48, 24], [-46, 22]]) { c.moveTo(x + ox + rr, y); c.arc(x + ox, y, rr, 0, Math.PI * 1.55, true); c.arc(x + ox, y, rr * 0.5, Math.PI * 1.55, Math.PI * 0.4); }
          c.moveTo(x - 80, y + 6); c.lineTo(x + 86, y + 6);
        }, (row + col) % 2 ? acc : lerp(base, 0.22), 4.5, 3);
      }
  },
  contourLines: (c, _w, _h, base, acc) => {
    for (const [x, y, n, seed] of [[250, 210, 9, 1], [760, 300, 11, 4]]) {
      for (let k = n; k > 0; k--) {
        relief(c, () => {
          for (let i = 0; i <= 80; i++) {
            const a = (i / 80) * TAU, q = k * 24 * (1 + 0.16 * Math.sin(a * 3 + seed) + 0.09 * Math.sin(a * 5 + seed * 2));
            i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
          }
        }, k % 3 === 0 ? acc : lerp(base, 0.2), k % 3 === 0 ? 4 : 2.2, 3);
      }
    }
  },
  nineRack: (c, w, h, base, acc) => {
    const x = w / 2, y = h / 2;
    relief(c, () => poly(c, [[x - 235, y], [x, y - 190], [x + 235, y], [x, y + 190]]), lerp(base, -0.2), 0, 7);
    relief(c, () => poly(c, [[x - 205, y], [x, y - 165], [x + 205, y], [x, y + 165]]), acc, 5);
    [[-2, 0], [-1, -0.5], [-1, 0.5], [0, -1], [0, 1], [1, -0.5], [1, 0.5], [2, 0], [0, 0]].forEach(([i, j], n) => {
      relief(c, () => circle(c, x + i * 66, y + j * 74, 32), n === 8 ? acc : lerp(base, 0.2), 0, 5);
      relief(c, () => circle(c, x + i * 66, y + j * 74, 14), lerp(base, -0.3), 0, 2);
    });
    for (const px of [120, w - 120]) { relief(c, () => star(c, px, y, 70, 4, 0.22), acc, 0, 5); relief(c, () => circle(c, px, y, 85), acc, 3); }
  },
};

export function paintWorldFelt(c: Ctx, w: number, h: number, id: WorldFeltId, cols: string[]) {
  c.fillStyle = cols[0];
  c.fillRect(0, 0, w, h);
  c.save();
  c.scale(w / 1000, h / 500);
  FELTS[id](c, 1000, 500, cols[0], cols[1]);
  c.restore();
}

/* ---------- Rail carvings (strip of w x h, repeated along the rail) ---------- */

type Carve = (c: Ctx, x: number, h: number, acc: string, wood: string) => void;

/** [repeat width as a multiple of strip height, painter for one repeat] */
const CARVINGS: Record<WorldCarvingKind, [number, Carve]> = {
  beads: [0.62, (c, x, h, acc) => {
    relief(c, () => circle(c, x + h * 0.31, h / 2, h * 0.23), acc, 0, 3);
    for (const y of [h * 0.12, h * 0.88]) relief(c, () => c.rect(x, y - 2, h * 0.62, 4), acc, 0, 2);
  }],
  scallop: [0.9, (c, x, h, acc, wood) => {
    const cx = x + h * 0.45;
    relief(c, () => { c.arc(cx, h * 0.82, h * 0.44, Math.PI, TAU); c.closePath(); }, lerp(wood, 0.16));
    for (let i = 1; i < 6; i++) relief(c, () => { c.moveTo(cx, h * 0.82); c.lineTo(cx - Math.cos((i * Math.PI) / 6) * h * 0.4, h * 0.82 - Math.sin((i * Math.PI) / 6) * h * 0.4); }, acc, 2.5, 2);
  }],
  gearTeeth: [1.05, (c, x, h, acc, wood) => {
    relief(c, () => poly(c, [[x, h * 0.7], [x + h * 0.18, h * 0.7], [x + h * 0.3, h * 0.28], [x + h * 0.72, h * 0.28], [x + h * 0.84, h * 0.7], [x + h * 1.05, h * 0.7], [x + h * 1.05, h * 0.86], [x, h * 0.86]]), acc);
    relief(c, () => circle(c, x + h * 0.51, h * 0.56, h * 0.13), lerp(wood, -0.3));
  }],
  starInlay: [1.7, (c, x, h, acc) => {
    relief(c, () => star(c, x + h * 0.5, h / 2, h * 0.36, 8, 0.4), acc);
    relief(c, () => circle(c, x + h * 1.3, h / 2, h * 0.08), acc, 0, 2);
    relief(c, () => star(c, x + h * 1.05, h * 0.3, h * 0.13, 4, 0.3), acc, 0, 2);
  }],
  stepPyramid: [1.2, (c, x, h, acc, wood) => {
    const u = h * 0.2;
    relief(c, () => poly(c, [[x, h * 0.84], [x, h * 0.64], [x + u, h * 0.64], [x + u, h * 0.42], [x + u * 2, h * 0.42], [x + u * 2, h * 0.18], [x + u * 4, h * 0.18], [x + u * 4, h * 0.42], [x + u * 5, h * 0.42], [x + u * 5, h * 0.64], [x + u * 6, h * 0.64], [x + u * 6, h * 0.84]]), lerp(wood, 0.14));
    relief(c, () => poly(c, [[x + u * 3, h * 0.36], [x + u * 3.8, h * 0.66], [x + u * 2.2, h * 0.66]]), acc);
  }],
  icicles: [1.0, (c, x, h, acc) => {
    relief(c, () => c.rect(x, h * 0.1, h, h * 0.14), acc, 0, 2);
    for (const [o, len] of [[0.14, 0.7], [0.45, 0.42], [0.72, 0.56]])
      relief(c, () => poly(c, [[x + h * o, h * 0.24], [x + h * (o + 0.2), h * 0.24], [x + h * (o + 0.1), h * (0.24 + len)]]), acc, 0, 3);
  }],
  flames: [0.95, (c, x, h, acc) => {
    for (const [s, color] of [[1, acc], [0.55, lerp(acc, 0.45)]] as Array<[number, string]>)
      relief(c, () => {
        const cx = x + h * 0.47, b = h * 0.86;
        c.moveTo(cx - h * 0.3 * s, b);
        c.bezierCurveTo(cx - h * 0.5 * s, b - h * 0.4 * s, cx - h * 0.05, b - h * 0.4 * s, cx + h * 0.12 * s, b - h * 0.76 * s);
        c.bezierCurveTo(cx + h * 0.1 * s, b - h * 0.45 * s, cx + h * 0.48 * s, b - h * 0.35 * s, cx + h * 0.3 * s, b);
        c.closePath();
      }, color);
  }],
  laurel: [0.8, (c, x, h, acc) => {
    relief(c, () => { c.moveTo(x, h / 2); c.lineTo(x + h * 0.8, h / 2); }, acc, 3, 2);
    for (const a of [-0.6, 0.6]) relief(c, () => leaf(c, x + h * 0.1, h / 2, h * 0.62, a), acc);
    relief(c, () => circle(c, x + h * 0.7, h * 0.5, h * 0.08), lerp(acc, 0.3), 0, 2);
  }],
  waveScroll: [1.25, (c, x, h, acc) => {
    relief(c, () => {
      c.moveTo(x, h * 0.78);
      c.bezierCurveTo(x + h * 0.3, h * 0.78, x + h * 0.3, h * 0.16, x + h * 0.75, h * 0.18);
      c.bezierCurveTo(x + h * 1.15, h * 0.22, x + h * 1.05, h * 0.66, x + h * 0.76, h * 0.56);
      c.bezierCurveTo(x + h * 0.62, h * 0.48, x + h * 0.74, h * 0.34, x + h * 0.86, h * 0.42);
      c.moveTo(x + h * 0.55, h * 0.6);
      c.quadraticCurveTo(x + h * 0.9, h * 0.9, x + h * 1.25, h * 0.78);
    }, acc, h * 0.1, 3);
  }],
  bamboo: [1.5, (c, x, h, acc, wood) => {
    for (const y of [h * 0.16, h * 0.54]) {
      relief(c, () => c.roundRect(x + 2, y, h * 1.5 - 4, h * 0.3, h * 0.14), lerp(wood, 0.22));
      relief(c, () => c.rect(x + h * (y > h * 0.3 ? 0.4 : 1.0), y - 2, h * 0.09, h * 0.34), acc, 0, 2);
    }
    relief(c, () => leaf(c, x + h * 0.45, h * 0.5, h * 0.4, -0.3), acc, 0, 2);
  }],
  nailedPlanks: [2.3, (c, x, h, acc, wood) => {
    relief(c, () => poly(c, [[x + 3, h * 0.14], [x + h * 2.2, h * 0.19], [x + h * 2.27, h * 0.82], [x + 7, h * 0.86]]), lerp(wood, 0.1), 0, 4);
    for (const o of [0.2, 2.05]) for (const y of [0.34, 0.66]) relief(c, () => circle(c, x + h * o, h * y, h * 0.07), acc, 0, 2);
    relief(c, () => { c.moveTo(x + h * 0.5, h * 0.4); c.quadraticCurveTo(x + h, h * 0.28, x + h * 1.7, h * 0.46); c.moveTo(x + h * 0.7, h * 0.66); c.lineTo(x + h * 1.5, h * 0.6); }, lerp(wood, -0.35), 2, 1.5);
  }],
  eggDart: [1.0, (c, x, h, acc, wood) => {
    relief(c, () => c.ellipse(x + h * 0.36, h / 2, h * 0.23, h * 0.34, 0, 0, TAU), acc, h * 0.07);
    relief(c, () => c.ellipse(x + h * 0.36, h / 2, h * 0.12, h * 0.22, 0, 0, TAU), lerp(wood, 0.2));
    relief(c, () => poly(c, [[x + h * 0.82, h * 0.12], [x + h * 0.92, h * 0.5], [x + h * 0.82, h * 0.88], [x + h * 0.72, h * 0.5]]), acc);
  }],
  peaks: [1.4, (c, x, h, acc, wood) => {
    relief(c, () => poly(c, [[x, h * 0.84], [x + h * 0.5, h * 0.2], [x + h, h * 0.84]]), lerp(wood, -0.18));
    relief(c, () => poly(c, [[x + h * 0.55, h * 0.84], [x + h, h * 0.38], [x + h * 1.4, h * 0.84]]), lerp(wood, -0.3));
    relief(c, () => poly(c, [[x + h * 0.32, h * 0.43], [x + h * 0.5, h * 0.2], [x + h * 0.68, h * 0.43], [x + h * 0.5, h * 0.38]]), acc, 0, 2);
  }],
};

export const isWorldCarving = (k: string): k is WorldCarvingKind => k in CARVINGS;

export function paintWorldCarving(c: Ctx, w: number, h: number, kind: WorldCarvingKind, acc: string, wood: string) {
  const [repeat, paint] = CARVINGS[kind];
  for (let x = 0; x < w; x += repeat * h) paint(c, x, h, acc, wood);
}
