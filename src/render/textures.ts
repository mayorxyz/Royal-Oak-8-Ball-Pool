import {
  BALL_RADIUS,
  CORNER_CUT,
  HEAD_STRING_X,
  OUTER_HEIGHT,
  OUTER_WIDTH,
  RAIL_THICKNESS,
  SIDE_CUT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from '../engine/constants';
import { POCKETS } from '../engine/pockets';
import {
  BallSetSkin,
  CuePattern,
  CueSkin,
  TableClothSkin,
  migrateBallSetSkin,
  migrateCueSkin,
  migrateTableSkin,
} from '../data/skins';
import type { WorldTableSkin } from '../data/worldTables';

export function createSeededRng(seed: number): () => number {
  let s = Math.abs(Math.floor(seed)) % 233280;
  if (s === 0) s = 1337;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getSafeDpr(dpr?: number): number {
  const raw = dpr ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  return Math.max(1, Math.min(3, raw));
}

function createCanvas(
  logicalW: number,
  logicalH: number,
  dpr: number,
  supersample = 2
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; scale: number } {
  const scale = dpr * supersample;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(logicalW * scale));
  canvas.height = Math.max(1, Math.round(logicalH * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return { canvas, ctx, scale };
}

// ============================================================================
// CUE SPRITE CACHE (360 x 34 logical reference: butt 14px -> tip 6px)
// ============================================================================

export const CUE_SPRITE_WIDTH = 360;
export const CUE_SPRITE_HEIGHT = 34;
export const CUE_SPRITE_BUTT_X = 4;
export const CUE_SPRITE_TIP_X = 352;

const cueSpriteCache = new Map<string, HTMLCanvasElement>();

function drawCueSegmentPattern(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  halfMax: number,
  yCenter: number,
  pattern: CuePattern,
  rng: () => number
): void {
  const span = x1 - x0;
  if (pattern === 'wood' || pattern === 'shaft') {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 0.65;
    for (let k = 0; k < 6; k++) {
      const yy = yCenter - halfMax + rng() * halfMax * 2;
      ctx.beginPath();
      ctx.moveTo(x0, yy);
      ctx.bezierCurveTo(
        x0 + span / 3,
        yy + rng() * 3 - 1.5,
        x0 + (2 * span) / 3,
        yy - rng() * 3 + 1.5,
        x1,
        yy
      );
      ctx.stroke();
    }
  } else if (pattern === 'burl') {
    for (let k = 0; k < 42; k++) {
      ctx.fillStyle = 'rgba(40, 20, 5, 0.35)';
      ctx.beginPath();
      ctx.ellipse(
        x0 + rng() * span,
        yCenter - halfMax + rng() * halfMax * 2,
        1 + rng() * 2.1,
        0.6 + rng() * 1.1,
        rng() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else if (pattern === 'carbon' || pattern === 'carbonshaft') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.085)';
    ctx.lineWidth = 0.85;
    for (let k = x0 - 20; k < x1; k += 3) {
      ctx.beginPath();
      ctx.moveTo(k, yCenter - 8);
      ctx.lineTo(k + 16, yCenter + 8);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
    for (let k = x0 - 18; k < x1; k += 6) {
      ctx.beginPath();
      ctx.moveTo(k + 12, yCenter - 8);
      ctx.lineTo(k, yCenter + 8);
      ctx.stroke();
    }
  } else if (pattern === 'pearl') {
    const tints = [
      'rgba(199, 210, 254, 0.5)',
      'rgba(253, 230, 255, 0.5)',
      'rgba(204, 251, 241, 0.5)',
    ];
    for (let k = 0; k < 25; k++) {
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
}

export function getCueSprite(rawSkin: CueSkin, dpr?: number): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const skin = migrateCueSkin(rawSkin);
  const key = `${skin.id}@${d}`;
  const cached = cueSpriteCache.get(key);
  if (cached) return cached;

  const { canvas, ctx } = createCanvas(CUE_SPRITE_WIDTH, CUE_SPRITE_HEIGHT, d);
  const y = CUE_SPRITE_HEIGHT / 2;

  // Segment taper bands: butt 14px -> tip 6px (half-widths 7 -> 3)
  const bounds: Array<[number, number, number, number]> = [
    [8, 110, 7.0, 6.5],
    [110, 170, 6.5, 6.0],
    [170, 200, 6.0, 5.4],
    [200, 345, 5.4, 3.1],
  ];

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

    drawCueSegmentPattern(ctx, x0, x1, Math.max(h0, h1), y, seg.pattern, rng);

    // Wrap pattern inside wrap zone (segment 1)
    if (idx === 1) {
      if (skin.wrapStyle === 'linen' || skin.wrapStyle === 'rubber') {
        ctx.strokeStyle =
          skin.wrapStyle === 'rubber' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = skin.wrapStyle === 'rubber' ? 1 : 0.75;
        const step = skin.wrapStyle === 'rubber' ? 2.5 : 2;
        for (let k = x0 - 4; k < x1; k += step) {
          ctx.beginPath();
          ctx.moveTo(k, y - 8);
          ctx.lineTo(k + 4, y + 8);
          ctx.stroke();
        }
      } else if (skin.wrapStyle === 'leather') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 0.85;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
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

    // Top highlight + bottom cylindrical shadow
    ctx.fillStyle = `rgba(255, 255, 255, ${seg.pattern === 'gloss' ? 0.35 : 0.18})`;
    ctx.fillRect(x0, y - h0, x1 - x0, 1.8);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(x0, y + h1 - 1.7, x1 - x0, 2.5);
    ctx.restore();
  });

  // Forearm / butt inlays (over x = 8..110)
  const inlayColor = skin.inlayColor || skin.ringColor;
  ctx.fillStyle = inlayColor;
  if (skin.inlay === 'point') {
    for (const side of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(70, y - 6.6 + side * 13.2);
      ctx.lineTo(110, y - 6.5 + side * 13);
      ctx.lineTo(110, y - (side ? -1 : 1) * 1.5);
      ctx.closePath();
      ctx.fill();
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
    }
  } else if (skin.inlay === 'dot') {
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(28 + k * 17, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // ring
    for (const rx of [40, 75]) {
      ctx.fillRect(rx, y - 6.7, 2.2, 13.4);
    }
  }

  // Accent rings at wrap & forearm joints
  ctx.fillStyle = skin.ringColor;
  ctx.fillRect(109, y - 6.5, 2.5, 13);
  ctx.fillRect(167, y - 6.0, 2.5, 12);
  ctx.fillRect(199, y - 5.4, 2.5, 10.8);

  // Black butt cap (x = 4..8, height 14px)
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.roundRect(4, y - 7, 4, 14, [2, 0, 0, 2]);
  ctx.fill();

  // White ferrule (x = 345..348)
  ctx.fillStyle = skin.ferruleColor || '#f8fafc';
  ctx.fillRect(345, y - 3.1, 3.2, 6.2);

  // Blue chalked tip (x = 348..352)
  ctx.fillStyle = skin.tipColor || '#3b6ea5';
  ctx.beginPath();
  ctx.roundRect(348, y - 3, 4, 6, [0, 2, 2, 0]);
  ctx.fill();

  cueSpriteCache.set(key, canvas);
  return canvas;
}

// ============================================================================
// TABLE SPRITE CACHE (Full 1112 x 612 table + mini preview)
// ============================================================================

const tableSpriteCache = new Map<string, HTMLCanvasElement>();
const miniTableSpriteCache = new Map<string, HTMLCanvasElement>();

function drawPocketNetOverlay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = Math.max(0.6, r * 0.08);
  const step = Math.max(2, r * 0.36);
  for (let k = -r; k <= r; k += step) {
    ctx.beginPath();
    ctx.moveTo(cx + k, cy - r);
    ctx.lineTo(cx + k, cy + r);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - r, cy + k);
    ctx.lineTo(cx + r, cy + k);
    ctx.stroke();
  }
  ctx.restore();
}

export function getFullTableSprite(
  rawSkin: TableClothSkin | WorldTableSkin,
  dpr?: number
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const isWorld = 'isWorldExclusive' in rawSkin && rawSkin.isWorldExclusive;
  const skin = isWorld ? (rawSkin as WorldTableSkin) : migrateTableSkin(rawSkin);
  const worldSkin = isWorld ? (rawSkin as WorldTableSkin) : undefined;
  const diamondColor = worldSkin?.diamonds ?? skin.railTrim;
  const feltPattern = worldSkin?.feltPattern ?? 'plain';
  const railGrain = worldSkin?.railGrain ?? 'walnut';

  const key = `${skin.id}@${d}`;
  const cached = tableSpriteCache.get(key);
  if (cached) return cached;

  const { canvas, ctx } = createCanvas(OUTER_WIDTH, OUTER_HEIGHT, d);
  const rng = createSeededRng(hashString(skin.id) + (skin.price || skin.tierRank * 7) * 13 + 7);

  ctx.save();
  ctx.translate(RAIL_THICKNESS, RAIL_THICKNESS);

  // 1. Wood rail cabinet frame with railGrain variation & top sheen
  ctx.save();
  const woodGrad = ctx.createLinearGradient(
    -RAIL_THICKNESS,
    -RAIL_THICKNESS,
    TABLE_WIDTH + RAIL_THICKNESS,
    TABLE_HEIGHT + RAIL_THICKNESS
  );
  woodGrad.addColorStop(0, skin.railWoodLight);
  woodGrad.addColorStop(0.5, skin.railWoodDark);
  woodGrad.addColorStop(1, skin.railWoodLight);
  ctx.fillStyle = woodGrad;
  ctx.beginPath();
  ctx.roundRect(-RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, OUTER_HEIGHT, 24);
  ctx.fill();
  ctx.clip();

  // Wood grain lines across rails (adapted by railGrain)
  ctx.strokeStyle =
    railGrain === 'ash'
      ? 'rgba(110, 90, 60, 0.14)'
      : railGrain === 'ebony'
      ? 'rgba(255, 255, 255, 0.05)'
      : 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = railGrain === 'burl_walnut' ? 1.1 : 1.4;
  for (let k = 0; k < 44; k++) {
    const yy = -RAIL_THICKNESS + rng() * OUTER_HEIGHT;
    ctx.beginPath();
    ctx.moveTo(-RAIL_THICKNESS, yy);
    ctx.quadraticCurveTo(
      TABLE_WIDTH * 0.5,
      yy + (rng() - 0.5) * 24,
      TABLE_WIDTH + RAIL_THICKNESS,
      yy + (rng() - 0.5) * 10
    );
    ctx.stroke();
  }

  if (railGrain === 'burl_walnut') {
    ctx.fillStyle = 'rgba(25, 10, 4, 0.2)';
    for (let k = 0; k < 36; k++) {
      ctx.beginPath();
      ctx.ellipse(
        -RAIL_THICKNESS + rng() * OUTER_WIDTH,
        -RAIL_THICKNESS + rng() * OUTER_HEIGHT,
        4 + rng() * 8,
        2 + rng() * 3.5,
        rng() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // Top rail sheen (stronger for burl walnut gloss)
  ctx.fillStyle =
    railGrain === 'burl_walnut' ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(-RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, 6);
  ctx.restore();

  // Subtle wood bevel trim
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-RAIL_THICKNESS + 3, -RAIL_THICKNESS + 3, OUTER_WIDTH - 6, OUTER_HEIGHT - 6, 21);
  ctx.stroke();
  ctx.restore();

  // 2. Pocket trim castings
  ctx.save();
  for (const p of POCKETS) {
    ctx.beginPath();
    if (p.isCorner) {
      const cx = p.x < 0 ? -16 : TABLE_WIDTH + 16;
      const cy = p.y < 0 ? -16 : TABLE_HEIGHT + 16;
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    } else {
      const cy = p.y < 0 ? -22 : TABLE_HEIGHT + 22;
      ctx.arc(p.x, cy, 29, 0, Math.PI * 2);
    }
    ctx.fillStyle = skin.railTrim;
    ctx.fill();
  }
  ctx.restore();

  // 3. Felt playfield base + edge vignette + fine felt noise grain
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
  ctx.clip();

  ctx.fillStyle = skin.feltPrimary;
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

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
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // Fine cloth weave / nap by feltPattern
  if (feltPattern === 'worsted') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 1;
    for (let x = -TABLE_HEIGHT; x < TABLE_WIDTH + TABLE_HEIGHT; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + TABLE_HEIGHT * 0.45, TABLE_HEIGHT);
      ctx.stroke();
    }
  } else if (feltPattern === 'brushed') {
    for (let k = 0; k < 650; k++) {
      ctx.fillStyle =
        rng() > 0.5 ? 'rgba(255, 255, 255, 0.028)' : 'rgba(0, 0, 0, 0.032)';
      ctx.fillRect(rng() * TABLE_WIDTH, rng() * TABLE_HEIGHT, 4, 1.2);
    }
  }

  const noiseAmt = skin.feltNoise ?? 0.05;
  for (let k = 0; k < 2200; k++) {
    ctx.fillStyle =
      rng() > 0.5
        ? `rgba(255, 255, 255, ${(noiseAmt * 0.8).toFixed(3)})`
        : `rgba(0, 0, 0, ${noiseAmt.toFixed(3)})`;
    ctx.fillRect(rng() * TABLE_WIDTH, rng() * TABLE_HEIGHT, 1.5, 1.5);
  }

  // Head string (1/4) + head/foot spots
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(HEAD_STRING_X, 0);
  ctx.lineTo(HEAD_STRING_X, TABLE_HEIGHT);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.arc(HEAD_STRING_X, TABLE_HEIGHT * 0.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(TABLE_WIDTH * 0.75, TABLE_HEIGHT * 0.5, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Center table logo (e.g. "MAYOR CUP")
  if (skin.centerLogo) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.font = '600 44px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(skin.centerLogo, TABLE_WIDTH * 0.5, TABLE_HEIGHT * 0.5);
    ctx.restore();
  }
  ctx.restore();

  // 4. Cushion walls & 3px-style inner cushion shadow strips
  const midX = TABLE_WIDTH / 2;
  const cushDepth = 15;
  ctx.save();
  ctx.fillStyle = skin.feltSecondary;

  const cushionPolys: Array<[number, number][]> = [
    [
      [CORNER_CUT - 12, -cushDepth],
      [midX - SIDE_CUT + 5, -cushDepth],
      [midX - SIDE_CUT, 0],
      [CORNER_CUT, 0],
    ],
    [
      [midX + SIDE_CUT - 5, -cushDepth],
      [TABLE_WIDTH - CORNER_CUT + 12, -cushDepth],
      [TABLE_WIDTH - CORNER_CUT, 0],
      [midX + SIDE_CUT, 0],
    ],
    [
      [CORNER_CUT, TABLE_HEIGHT],
      [midX - SIDE_CUT, TABLE_HEIGHT],
      [midX - SIDE_CUT + 5, TABLE_HEIGHT + cushDepth],
      [CORNER_CUT - 12, TABLE_HEIGHT + cushDepth],
    ],
    [
      [midX + SIDE_CUT, TABLE_HEIGHT],
      [TABLE_WIDTH - CORNER_CUT, TABLE_HEIGHT],
      [TABLE_WIDTH - CORNER_CUT + 12, TABLE_HEIGHT + cushDepth],
      [midX + SIDE_CUT - 5, TABLE_HEIGHT + cushDepth],
    ],
    [
      [-cushDepth, CORNER_CUT - 12],
      [0, CORNER_CUT],
      [0, TABLE_HEIGHT - CORNER_CUT],
      [-cushDepth, TABLE_HEIGHT - CORNER_CUT + 12],
    ],
    [
      [TABLE_WIDTH, CORNER_CUT],
      [TABLE_WIDTH + cushDepth, CORNER_CUT - 12],
      [TABLE_WIDTH + cushDepth, TABLE_HEIGHT - CORNER_CUT + 12],
      [TABLE_WIDTH, TABLE_HEIGHT - CORNER_CUT],
    ],
  ];

  for (const pts of cushionPolys) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  // 3px dark cushion shadow strips inside the 4 rails
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 0, TABLE_WIDTH, 6);
  ctx.fillRect(0, TABLE_HEIGHT - 6, TABLE_WIDTH, 6);
  ctx.fillRect(0, 0, 6, TABLE_HEIGHT);
  ctx.fillRect(TABLE_WIDTH - 6, 0, 6, TABLE_HEIGHT);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.2;
  const edgeSegments: [number, number, number, number][] = [
    [CORNER_CUT, 0, midX - SIDE_CUT, 0],
    [midX + SIDE_CUT, 0, TABLE_WIDTH - CORNER_CUT, 0],
    [CORNER_CUT, TABLE_HEIGHT, midX - SIDE_CUT, TABLE_HEIGHT],
    [midX + SIDE_CUT, TABLE_HEIGHT, TABLE_WIDTH - CORNER_CUT, TABLE_HEIGHT],
    [0, CORNER_CUT, 0, TABLE_HEIGHT - CORNER_CUT],
    [TABLE_WIDTH, CORNER_CUT, TABLE_WIDTH, TABLE_HEIGHT - CORNER_CUT],
  ];
  for (const [x1, y1, x2, y2] of edgeSegments) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Diamonds: 6 per long rail, 2 per short rail, diamond color
  ctx.save();
  ctx.fillStyle = diamondColor;
  const drawDiamond = (cx: number, cy: number, size: number) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size * 0.72, cy);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size * 0.72, cy);
    ctx.closePath();
    ctx.fill();
  };

  const topY = -RAIL_THICKNESS * 0.56;
  const botY = TABLE_HEIGHT + RAIL_THICKNESS * 0.56;
  for (const f of [1 / 8, 2 / 8, 3 / 8, 5 / 8, 6 / 8, 7 / 8]) {
    drawDiamond(TABLE_WIDTH * f, topY, 3.8);
    drawDiamond(TABLE_WIDTH * f, botY, 3.8);
  }
  const leftX = -RAIL_THICKNESS * 0.56;
  const rightX = TABLE_WIDTH + RAIL_THICKNESS * 0.56;
  for (const f of [0.33, 0.67]) {
    drawDiamond(leftX, TABLE_HEIGHT * f, 3.8);
    drawDiamond(rightX, TABLE_HEIGHT * f, 3.8);
  }
  ctx.restore();

  // 6. Pockets (drop vs net mesh)
  for (const p of POCKETS) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.visualRadius + 3, 0, Math.PI * 2);
    ctx.fillStyle = skin.railTrim;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.visualRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#0b0b0b';
    ctx.fill();

    if (skin.pocketType === 'net') {
      drawPocketNetOverlay(ctx, p.x, p.y, p.visualRadius * 0.9);
    }
    ctx.restore();
  }

  ctx.restore();

  tableSpriteCache.set(key, canvas);
  return canvas;
}

export function getMiniTableSprite(
  rawSkin: TableClothSkin | WorldTableSkin,
  width: number,
  height: number,
  dpr?: number
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const isWorld = 'isWorldExclusive' in rawSkin && rawSkin.isWorldExclusive;
  const skin = isWorld ? (rawSkin as WorldTableSkin) : migrateTableSkin(rawSkin);
  const worldSkin = isWorld ? (rawSkin as WorldTableSkin) : undefined;
  const diamondColor = worldSkin?.diamonds ?? skin.railTrim;
  const w = Math.round(width);
  const h = Math.round(height);
  const key = `${skin.id}:${w}x${h}@${d}`;
  const cached = miniTableSpriteCache.get(key);
  if (cached) return cached;

  const { canvas, ctx } = createCanvas(w, h, d);
  const rng = createSeededRng(hashString(skin.id) + (skin.price || skin.tierRank * 7) * 17 + 11);

  const rail = Math.max(8, Math.round(Math.min(w, h) * 0.12));
  const feltX = rail;
  const feltY = rail;
  const feltW = w - rail * 2;
  const feltH = h - rail * 2;

  // Wood rails + grain + top sheen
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
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(0, 0, w, 2);
  ctx.restore();

  // Felt bed + 3px cushion shadow strips + vignette + noise
  ctx.save();
  ctx.fillStyle = skin.feltPrimary;
  ctx.fillRect(feltX, feltY, feltW, feltH);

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

  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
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

  // Head string at 1/4
  const headX = feltX + feltW * 0.25;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(headX, feltY + 3);
  ctx.lineTo(headX, feltY + feltH - 3);
  ctx.stroke();

  if (skin.centerLogo) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.font = `600 ${Math.max(10, Math.round(feltH * 0.15))}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(skin.centerLogo, w * 0.5, h * 0.5 + 0.5);
  }
  ctx.restore();

  // Diamonds: 6 per long rail, 2 per short rail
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

  // 6 pockets
  const pR = Math.max(4.5, Math.round(rail * 0.44));
  const pockets: Array<[number, number]> = [
    [feltX + 1, feltY + 1],
    [w * 0.5, feltY - 1],
    [feltX + feltW - 1, feltY + 1],
    [feltX + 1, feltY + feltH - 1],
    [w * 0.5, feltY + feltH + 1],
    [feltX + feltW - 1, feltY + feltH - 1],
  ];
  for (const [px, py] of pockets) {
    ctx.beginPath();
    ctx.arc(px, py, pR + 1.5, 0, Math.PI * 2);
    ctx.fillStyle = skin.railTrim;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, pR, 0, Math.PI * 2);
    ctx.fillStyle = '#0b0b0b';
    ctx.fill();

    if (skin.pocketType === 'net') {
      drawPocketNetOverlay(ctx, px, py, pR * 0.9);
    }
  }

  miniTableSpriteCache.set(key, canvas);
  return canvas;
}

// ============================================================================
// BALL SPRITE CACHES (Face sprite + Fixed lighting overlay + Static preview)
// ============================================================================

const ballFaceCache = new Map<string, HTMLCanvasElement>();
const ballLightingCache = new Map<string, HTMLCanvasElement>();
const ballFullCache = new Map<string, HTMLCanvasElement>();

export function getBallFaceSprite(
  rawSkin: BallSetSkin,
  ballId: number,
  radius = BALL_RADIUS,
  dpr?: number
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const skin = migrateBallSetSkin(rawSkin);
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

  ctx.fillStyle = isStripe || ballId === 0 ? skin.cueBallColor : col;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  if (isStripe) {
    const bandHalf = radius * skin.stripeBandWidth;
    ctx.fillStyle = col;
    ctx.fillRect(cx - radius - 1, cy - bandHalf, radius * 2 + 2, bandHalf * 2);
  }

  if (ballId > 0) {
    const badgeR = radius * 0.45;
    ctx.beginPath();
    ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = skin.numberBadgeBg;
    ctx.fill();

    if (skin.badgeRing) {
      ctx.strokeStyle = skin.badgeRing;
      ctx.lineWidth = Math.max(0.8, radius * 0.075);
      ctx.stroke();
    }

    ctx.fillStyle =
      skin.finish === 'matte' && skin.cueBallColor.toLowerCase() === '#fbfaf6'
        ? '#222222'
        : '#111111';
    const fontFamily =
      skin.numberFont === 'mono'
        ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
        : 'Inter, system-ui, sans-serif';
    ctx.font = `700 ${Math.max(7, Math.round(radius * 0.56))}px ${fontFamily}`;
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

  // Offset bottom-right rim shadow crescent
  const rimAlpha = skin.finish === 'matte' ? 0.18 : 0.28;
  ctx.fillStyle = `rgba(0, 0, 0, ${rimAlpha})`;
  ctx.beginPath();
  ctx.arc(cx + radius * 0.25, cy + radius * 0.25, radius, 0, Math.PI * 2);
  ctx.arc(cx, cy, radius * 1.4, 0, Math.PI * 2, true);
  ctx.fill();

  // Subtle spherical depth vignette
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
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Specular highlight by finish
  const spec =
    skin.finish === 'matte'
      ? { alpha: 0.35, size: 0.4 }
      : skin.finish === 'pearl'
      ? { alpha: 0.7, size: 0.3 }
      : skin.finish === 'metallic'
      ? { alpha: 1.0, size: 0.16 }
      : { alpha: 0.9, size: 0.22 };

  ctx.fillStyle = `rgba(255, 255, 255, ${spec.alpha})`;
  ctx.beginPath();
  ctx.arc(cx - radius * 0.35, cy - radius * 0.38, radius * spec.size, 0, Math.PI * 2);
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
