/**
 * ============================================================================
 * MONOCHROME CENTER LOGO WATERMARK RENDERER (`src/render/centerLogo.ts`)
 * ============================================================================
 * Renders distinct monochrome felt-watermark typography & geometric text forms
 * for each table's `centerLogo` (e.g. MAYOR CUP, CRIMSON CROWN, STEEL BALL).
 *
 * Design principles:
 *   - Strictly monochrome translucent white / subtle felt-deboss (ZERO color)
 *     so pool balls remain 100% readable against every cloth.
 *   - Every style combines a distinct geometric form (arch, dual-curve seal,
 *     stencil slit, stacked hierarchy, hollow outline, Deco stretch, slant,
 *     wave, crest brackets, octagon plaque, Roman entablature, diamond frame,
 *     small-caps monogram) with distinct font families + strong system fallbacks
 *     so styles stay visually distinct even fully offline on Android.
 *   - Draws in a canonical 440x160 coordinate space centered at (0, 0), then
 *     scales smoothly to fit both full 1000x500 tables and mini card previews.
 */

import type { CenterLogoStyle } from '../data/skinShared';
import { hashString } from './renderUtils';

const ALL_LOGO_STYLES: readonly CenterLogoStyle[] = [
  'arched_crest',
  'stencil_cut',
  'stacked_split',
  'tall_deco',
  'hollow_double',
  'engraved_serif',
  'italic_ribbon',
  'offset_echo',
  'arched_cupped',
  'cyber_tracked',
  'slanted_speed',
  'monogram_caps',
  'octagon_plaque',
  'pillared_roman',
  'diamond_badge',
  'wave_playful',
  'hollow_serif',
  'stacked_serif_crest',
];

const CANONICAL_W = 440;
const CANONICAL_H = 160;

// Strictly monochrome translucent felt watermark palette
const WHITE_FILL = 'rgba(255, 255, 255, 0.165)';
const WHITE_STROKE = 'rgba(255, 255, 255, 0.22)';
const WHITE_STROKE_SOFT = 'rgba(255, 255, 255, 0.12)';
const WHITE_LINE = 'rgba(255, 255, 255, 0.145)';
const FELT_DEBOSS = 'rgba(0, 0, 0, 0.11)';

export function resolveCenterLogoStyle(
  skinId: string,
  explicit?: CenterLogoStyle
): CenterLogoStyle {
  if (explicit) return explicit;
  const idx = Math.abs(hashString(skinId)) % ALL_LOGO_STYLES.length;
  return ALL_LOGO_STYLES[idx];
}

function measureTrackedWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  tracking: number
): number {
  if (!text.length) return 0;
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) total += tracking;
  }
  return total;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  tracking: number,
  mode: 'fill' | 'stroke'
): number {
  const totalW = measureTrackedWidth(ctx, text, tracking);
  let x = cx - totalW * 0.5;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (mode === 'fill') ctx.fillText(ch, x, cy);
    else ctx.strokeText(ch, x, cy);
    x += ctx.measureText(ch).width + tracking;
  }
  return totalW;
}

function drawTrackedFit(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  tracking: number,
  maxW: number,
  mode: 'fill' | 'stroke'
): number {
  const rawW = measureTrackedWidth(ctx, text, tracking);
  const scale = rawW > maxW && rawW > 0 ? maxW / rawW : 1;
  ctx.save();
  ctx.translate(cx, cy);
  if (scale < 1) ctx.scale(scale, scale);
  drawTrackedText(ctx, text, 0, 0, tracking, mode);
  ctx.restore();
  return Math.min(rawW, maxW);
}

function drawArchedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  radius: number,
  centerYOffset: number,
  tracking: number,
  maxSpanRad: number,
  mode: 'fill' | 'stroke',
  cupped = false
): void {
  if (!text.length) return;
  const widths: number[] = [];
  let totalW = 0;
  for (let i = 0; i < text.length; i++) {
    const w = ctx.measureText(text[i]).width;
    widths.push(w);
    totalW += w + (i < text.length - 1 ? tracking : 0);
  }
  if (totalW <= 0) return;

  const rawSpan = totalW / radius;
  const spanScale = rawSpan > maxSpanRad ? maxSpanRad / rawSpan : 1;
  const totalAngle = rawSpan * spanScale;
  const startAngle = -totalAngle * 0.5;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let cursor = 0;
  for (let i = 0; i < text.length; i++) {
    const halfChar = widths[i] * 0.5;
    const charCenter = cursor + halfChar;
    const angle = startAngle + (charCenter / totalW) * totalAngle;
    ctx.save();
    if (!cupped) {
      // Top arch: circle center sits below text at (0, centerYOffset + radius)
      ctx.translate(0, centerYOffset + radius);
      ctx.rotate(angle);
      ctx.translate(0, -radius);
      if (spanScale < 1) ctx.scale(spanScale, spanScale);
    } else {
      // Bottom cupped arc: circle center sits above text at (0, centerYOffset - radius)
      ctx.translate(0, centerYOffset - radius);
      ctx.rotate(-angle);
      ctx.translate(0, radius);
      if (spanScale < 1) ctx.scale(spanScale, spanScale);
    }
    if (mode === 'fill') ctx.fillText(text[i], 0, 0);
    else ctx.strokeText(text[i], 0, 0);
    ctx.restore();
    cursor += widths[i] + tracking;
  }
  ctx.restore();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.fill();
}

function splitTwoLines(text: string): [string, string] | null {
  const parts = text.trim().split(/\s+/);
  if (parts.length < 2) return null;
  if (parts.length === 2) return [parts[0], parts[1]];
  const mid = Math.ceil(parts.length / 2);
  return [parts.slice(0, mid).join(' '), parts.slice(mid).join(' ')];
}

function drawCenterLogoCanonical(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: CenterLogoStyle,
  lineBoost: number
): void {
  const lb = lineBoost;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (style) {
    case 'arched_crest': {
      ctx.font = '700 42px Cinzel, Georgia, "Times New Roman", serif';
      ctx.fillStyle = FELT_DEBOSS;
      drawArchedText(ctx, text, 420, -10.5, 4, 0.92, 'fill', false);
      ctx.fillStyle = WHITE_FILL;
      drawArchedText(ctx, text, 420, -12, 4, 0.92, 'fill', false);

      // Subtle monochrome double rule + central diamond beneath arch
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.4 * lb;
      ctx.beginPath();
      ctx.moveTo(-112, 22);
      ctx.lineTo(-16, 22);
      ctx.moveTo(16, 22);
      ctx.lineTo(112, 22);
      ctx.stroke();

      ctx.fillStyle = WHITE_LINE;
      drawDiamond(ctx, 0, 22, 6, 4.5);
      drawDiamond(ctx, -122, 22, 3, 2.5);
      drawDiamond(ctx, 122, 22, 3, 2.5);
      break;
    }

    case 'stencil_cut': {
      ctx.font = '700 58px "Bebas Neue", Impact, "Arial Narrow", sans-serif';
      const maxW = 350;
      const rawW = measureTrackedWidth(ctx, text, 5);
      const fitW = Math.min(rawW, maxW);
      const halfSpan = Math.max(82, fitW * 0.5 + 22);

      // Draw top half and bottom half separately to create a crisp felt stencil slit
      // without erasing the underlying baize cloth.
      const drawHalf = (clipY: number, clipH: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-CANONICAL_W * 0.5, clipY, CANONICAL_W, clipH);
        ctx.clip();
        ctx.fillStyle = WHITE_FILL;
        drawTrackedFit(ctx, text, 0, 0, 5, maxW, 'fill');
        ctx.restore();
      };
      drawHalf(-70, 68.3);
      drawHalf(1.7, 68.3);

      // Industrial corner brackets [  ]
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 2.0 * lb;
      const bh = 30;
      const bw = 12;
      ctx.beginPath();
      // Left bracket
      ctx.moveTo(-halfSpan + bw, -bh);
      ctx.lineTo(-halfSpan, -bh);
      ctx.lineTo(-halfSpan, bh);
      ctx.lineTo(-halfSpan + bw, bh);
      // Right bracket
      ctx.moveTo(halfSpan - bw, -bh);
      ctx.lineTo(halfSpan, -bh);
      ctx.lineTo(halfSpan, bh);
      ctx.lineTo(halfSpan - bw, bh);
      ctx.stroke();
      break;
    }

    case 'stacked_split': {
      const pair = splitTwoLines(text);
      if (pair) {
        const [top, bottom] = pair;
        ctx.font = '700 54px "Bebas Neue", Impact, "Arial Narrow", sans-serif';
        ctx.fillStyle = WHITE_FILL;
        drawTrackedFit(ctx, top, 0, -24, 4, 370, 'fill');

        ctx.strokeStyle = WHITE_LINE;
        ctx.lineWidth = 1.4 * lb;
        ctx.beginPath();
        ctx.moveTo(-130, 6);
        ctx.lineTo(-10, 6);
        ctx.moveTo(10, 6);
        ctx.lineTo(130, 6);
        ctx.stroke();
        ctx.fillStyle = WHITE_LINE;
        drawDiamond(ctx, 0, 6, 4.5, 4.5);

        ctx.font = '700 24px Cinzel, Georgia, serif';
        ctx.fillStyle = WHITE_FILL;
        drawTrackedFit(ctx, bottom, 0, 30, 10, 340, 'fill');
      } else {
        ctx.font = '700 54px "Bebas Neue", Impact, "Arial Narrow", sans-serif';
        ctx.fillStyle = WHITE_FILL;
        drawTrackedFit(ctx, text, 0, -4, 5, 370, 'fill');
        ctx.strokeStyle = WHITE_LINE;
        ctx.lineWidth = 1.4 * lb;
        ctx.beginPath();
        ctx.moveTo(-120, 28);
        ctx.lineTo(120, 28);
        ctx.stroke();
      }
      break;
    }

    case 'tall_deco': {
      ctx.save();
      ctx.scale(0.76, 1.32);
      ctx.font = '700 48px "Bebas Neue", Impact, "Arial Narrow", sans-serif';
      ctx.fillStyle = WHITE_FILL;
      const drawnW = drawTrackedFit(ctx, text, 0, 0, 5, 470, 'fill');
      ctx.restore();

      const visualHalfW = Math.max(76, drawnW * 0.76 * 0.5 + 18);
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.6 * lb;
      ctx.beginPath();
      // Twin Art Deco vertical flanking bars
      for (const s of [-1, 1]) {
        ctx.moveTo(s * visualHalfW, -32);
        ctx.lineTo(s * visualHalfW, 32);
        ctx.moveTo(s * (visualHalfW + 7), -22);
        ctx.lineTo(s * (visualHalfW + 7), 22);
      }
      ctx.stroke();

      // Stepped Art Deco cap lines
      ctx.lineWidth = 1.1 * lb;
      ctx.beginPath();
      ctx.moveTo(-visualHalfW * 0.55, -42);
      ctx.lineTo(visualHalfW * 0.55, -42);
      ctx.moveTo(-visualHalfW * 0.55, 42);
      ctx.lineTo(visualHalfW * 0.55, 42);
      ctx.stroke();
      break;
    }

    case 'hollow_double': {
      ctx.font = '800 44px Inter, system-ui, sans-serif';
      // Crisp outer hollow contour
      ctx.strokeStyle = WHITE_STROKE;
      ctx.lineWidth = 2.1 * lb;
      drawTrackedFit(ctx, text, 0, 0, 4, 410, 'stroke');

      // Delicate shifted inner echo outline
      ctx.save();
      ctx.translate(0, 2.2);
      ctx.strokeStyle = WHITE_STROKE_SOFT;
      ctx.lineWidth = 0.95 * lb;
      drawTrackedFit(ctx, text, 0, 0, 4, 410, 'stroke');
      ctx.restore();
      break;
    }

    case 'engraved_serif': {
      ctx.font = '700 38px Cinzel, Georgia, "Times New Roman", serif';
      ctx.fillStyle = FELT_DEBOSS;
      drawTrackedFit(ctx, text, 0, 1.8, 6, 400, 'fill');
      ctx.fillStyle = WHITE_FILL;
      const drawnW = drawTrackedFit(ctx, text, 0, 0, 6, 400, 'fill');
      const half = Math.max(90, drawnW * 0.5);

      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.25 * lb;
      ctx.fillStyle = WHITE_LINE;
      for (const y of [-30, 30]) {
        ctx.beginPath();
        ctx.moveTo(-half, y);
        ctx.lineTo(-12, y);
        ctx.moveTo(12, y);
        ctx.lineTo(half, y);
        ctx.stroke();
        drawDiamond(ctx, 0, y, 5, 3.5);
      }
      break;
    }

    case 'italic_ribbon': {
      ctx.save();
      ctx.transform(1, -0.035, -0.08, 1, 0, -4);
      ctx.font = 'italic 700 44px "Playfair Display", Georgia, serif';
      ctx.fillStyle = FELT_DEBOSS;
      drawTrackedFit(ctx, text, 0, 1.8, 2.5, 400, 'fill');
      ctx.fillStyle = WHITE_FILL;
      const drawnW = drawTrackedFit(ctx, text, 0, 0, 2.5, 400, 'fill');
      const half = Math.max(85, drawnW * 0.48);

      // Sweeping calligraphic underline flourish
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.6 * lb;
      ctx.beginPath();
      ctx.moveTo(-half, 28);
      ctx.quadraticCurveTo(0, 20, half, 27);
      ctx.stroke();

      ctx.lineWidth = 0.9 * lb;
      ctx.beginPath();
      ctx.moveTo(-half * 0.55, 34);
      ctx.quadraticCurveTo(0, 29, half * 0.55, 34);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'offset_echo': {
      ctx.font = '800 44px Inter, system-ui, sans-serif';
      // Offset hollow echo behind
      ctx.save();
      ctx.translate(4.5, 4.5);
      ctx.strokeStyle = WHITE_STROKE_SOFT;
      ctx.lineWidth = 1.5 * lb;
      drawTrackedFit(ctx, text, 0, 0, 3, 400, 'stroke');
      ctx.restore();

      // Solid crisp foreground letters
      ctx.fillStyle = WHITE_FILL;
      drawTrackedFit(ctx, text, -1, -1, 3, 400, 'fill');
      break;
    }

    case 'arched_cupped': {
      const pair = splitTwoLines(text);
      ctx.font = '700 34px Cinzel, Georgia, serif';
      if (pair) {
        const [top, bottom] = pair;
        ctx.fillStyle = WHITE_FILL;
        drawArchedText(ctx, top, 250, -24, 4, 1.05, 'fill', false);
        drawArchedText(ctx, bottom, 250, 24, 5, 0.9, 'fill', true);

        // Flanking crest pips + curved side arcs forming an open tournament seal
        ctx.fillStyle = WHITE_LINE;
        drawDiamond(ctx, -126, 0, 4.5, 4.5);
        drawDiamond(ctx, 126, 0, 4.5, 4.5);

        ctx.strokeStyle = WHITE_LINE;
        ctx.lineWidth = 1.3 * lb;
        ctx.beginPath();
        ctx.arc(0, 0, 96, -0.32, 0.32);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 96, Math.PI - 0.32, Math.PI + 0.32);
        ctx.stroke();
      } else {
        ctx.fillStyle = WHITE_FILL;
        drawArchedText(ctx, text, 280, -4, 4, 1.0, 'fill', false);
      }
      break;
    }

    case 'cyber_tracked': {
      ctx.font = '700 38px Orbitron, "Courier New", monospace';
      ctx.fillStyle = WHITE_FILL;
      const drawnW = drawTrackedFit(ctx, text, 0, 0, 9, 360, 'fill');
      const hx = Math.max(96, drawnW * 0.5 + 24);
      const hy = 30;
      const tick = 12;

      // Precision L-corner reticle ticks
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.6 * lb;
      ctx.beginPath();
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          ctx.moveTo(sx * hx, sy * (hy - tick));
          ctx.lineTo(sx * hx, sy * hy);
          ctx.lineTo(sx * (hx - tick), sy * hy);
        }
      }
      ctx.stroke();

      // Side centerline micro-dashes
      ctx.lineWidth = 1.2 * lb;
      ctx.beginPath();
      ctx.moveTo(-hx - 14, 0);
      ctx.lineTo(-hx - 4, 0);
      ctx.moveTo(hx + 4, 0);
      ctx.lineTo(hx + 14, 0);
      ctx.stroke();
      break;
    }

    case 'slanted_speed': {
      ctx.save();
      ctx.rotate(-0.085);
      ctx.transform(1, 0, -0.18, 1, 0, 0);
      ctx.font = '800 46px Inter, system-ui, sans-serif';
      ctx.fillStyle = WHITE_FILL;
      const drawnW = drawTrackedFit(ctx, text, 0, 0, 3, 350, 'fill');
      const half = Math.max(76, drawnW * 0.5 + 16);

      // Parallel speed stripes
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.8 * lb;
      ctx.beginPath();
      ctx.moveTo(-half - 38, -8);
      ctx.lineTo(-half, -8);
      ctx.moveTo(half, 8);
      ctx.lineTo(half + 38, 8);
      ctx.stroke();

      ctx.lineWidth = 1.1 * lb;
      ctx.beginPath();
      ctx.moveTo(-half - 24, 4);
      ctx.lineTo(-half - 4, 4);
      ctx.moveTo(half + 4, -4);
      ctx.lineTo(half + 24, -4);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'monogram_caps': {
      // Oversized first letter of each word + wide-tracked small caps
      const words = text.trim().split(/\s+/);
      const bigFont = '900 54px Cinzel, Georgia, "Times New Roman", serif';
      const smallFont = '700 34px Cinzel, Georgia, "Times New Roman", serif';
      const tracking = 5;
      const wordGap = 18;

      interface GlyphRun {
        ch: string;
        big: boolean;
        w: number;
      }
      const runs: GlyphRun[] = [];
      let totalW = 0;
      words.forEach((word, wi) => {
        if (wi > 0) {
          runs.push({ ch: ' ', big: false, w: wordGap });
          totalW += wordGap;
        }
        for (let i = 0; i < word.length; i++) {
          const big = i === 0;
          ctx.font = big ? bigFont : smallFont;
          const w = ctx.measureText(word[i]).width;
          runs.push({ ch: word[i], big, w });
          totalW += w + (i < word.length - 1 ? tracking : 0);
        }
      });

      const scale = totalW > 350 ? 350 / totalW : 1;
      ctx.save();
      if (scale < 1) ctx.scale(scale, scale);
      let x = -totalW * 0.5;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = WHITE_FILL;
      for (let i = 0; i < runs.length; i++) {
        const r = runs[i];
        if (r.ch !== ' ') {
          ctx.font = r.big ? bigFont : smallFont;
          ctx.fillText(r.ch, x, 16);
          const next = runs[i + 1];
          x += r.w + (next && next.ch !== ' ' ? tracking : 0);
        } else {
          x += r.w;
        }
      }
      ctx.restore();

      // Subtle curved crest brackets framing left & right
      const bx = Math.max(92, Math.min(totalW, 350) * 0.5 + 24);
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.6 * lb;
      ctx.beginPath();
      ctx.moveTo(-bx + 10, -34);
      ctx.quadraticCurveTo(-bx - 6, 0, -bx + 10, 34);
      ctx.moveTo(bx - 10, -34);
      ctx.quadraticCurveTo(bx + 6, 0, bx - 10, 34);
      ctx.stroke();

      ctx.fillStyle = WHITE_LINE;
      drawDiamond(ctx, 0, -34, 4, 3.5);
      drawDiamond(ctx, 0, 34, 4, 3.5);
      break;
    }

    case 'octagon_plaque': {
      ctx.font = '700 32px Cinzel, Georgia, "Times New Roman", serif';
      ctx.fillStyle = WHITE_FILL;
      const drawnW = drawTrackedFit(ctx, text, 0, 0, 4.5, 355, 'fill');
      const hx = Math.max(116, drawnW * 0.5 + 28);
      const hy = 34;
      const cut = 13;

      const traceOct = (w: number, h: number, c: number) => {
        ctx.beginPath();
        ctx.moveTo(-w + c, -h);
        ctx.lineTo(w - c, -h);
        ctx.lineTo(w, -h + c);
        ctx.lineTo(w, h - c);
        ctx.lineTo(w - c, h);
        ctx.lineTo(-w + c, h);
        ctx.lineTo(-w, h - c);
        ctx.lineTo(-w, -h + c);
        ctx.closePath();
      };

      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.6 * lb;
      traceOct(hx, hy, cut);
      ctx.stroke();

      ctx.strokeStyle = WHITE_STROKE_SOFT;
      ctx.lineWidth = 0.9 * lb;
      traceOct(hx - 5, hy - 5, cut - 2);
      ctx.stroke();
      break;
    }

    case 'pillared_roman': {
      ctx.font = '700 36px Cinzel, Georgia, "Times New Roman", serif';
      ctx.fillStyle = FELT_DEBOSS;
      drawTrackedFit(ctx, text, 0, 1.6, 11, 390, 'fill');
      ctx.fillStyle = WHITE_FILL;
      const drawnW = drawTrackedFit(ctx, text, 0, 0, 11, 390, 'fill');
      const half = Math.max(108, drawnW * 0.5 + 14);

      // Roman double entablature bars with tiny square corner finials
      ctx.strokeStyle = WHITE_LINE;
      ctx.fillStyle = WHITE_LINE;
      for (const s of [-1, 1]) {
        const yOuter = s * 32;
        const yInner = s * 26;
        ctx.lineWidth = 1.8 * lb;
        ctx.beginPath();
        ctx.moveTo(-half, yOuter);
        ctx.lineTo(half, yOuter);
        ctx.stroke();

        ctx.lineWidth = 0.9 * lb;
        ctx.beginPath();
        ctx.moveTo(-half + 10, yInner);
        ctx.lineTo(half - 10, yInner);
        ctx.stroke();

        ctx.fillRect(-half - 2, yOuter - 2, 4, 4);
        ctx.fillRect(half - 2, yOuter - 2, 4, 4);
      }
      break;
    }

    case 'diamond_badge': {
      ctx.font = '700 35px "Playfair Display", Georgia, serif';
      ctx.fillStyle = WHITE_FILL;
      const drawnW = drawTrackedFit(ctx, text, 0, 0, 5, 310, 'fill');
      const hx = Math.max(122, drawnW * 0.5 + 48);
      const hy = 52;

      // Elongated horizontal diamond/lozenge wireframe
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.5 * lb;
      ctx.beginPath();
      ctx.moveTo(0, -hy);
      ctx.lineTo(hx, 0);
      ctx.lineTo(0, hy);
      ctx.lineTo(-hx, 0);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = WHITE_STROKE_SOFT;
      ctx.lineWidth = 0.9 * lb;
      ctx.beginPath();
      ctx.moveTo(0, -hy + 7);
      ctx.lineTo(hx - 14, 0);
      ctx.lineTo(0, hy - 7);
      ctx.lineTo(-hx + 14, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    }

    case 'wave_playful': {
      ctx.font = '700 54px Fredoka, Nunito, "Trebuchet MS", sans-serif';
      const tracking = 7;
      const widths: number[] = [];
      let totalW = 0;
      for (let i = 0; i < text.length; i++) {
        const w = ctx.measureText(text[i]).width;
        widths.push(w);
        totalW += w + (i < text.length - 1 ? tracking : 0);
      }
      const scale = totalW > 360 ? 360 / totalW : 1;
      ctx.save();
      if (scale < 1) ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      let x = -totalW * 0.5;
      for (let i = 0; i < text.length; i++) {
        const cx = x + widths[i] * 0.5;
        const t = totalW > 0 ? cx / (totalW * 0.5) : 0; // -1..1
        const dy = Math.sin(t * Math.PI * 0.85) * 11;
        const rot = Math.cos(t * Math.PI * 0.85) * 0.085;
        ctx.save();
        ctx.translate(cx, dy);
        ctx.rotate(rot);
        ctx.fillStyle = WHITE_FILL;
        ctx.fillText(text[i], 0, 0);
        ctx.strokeStyle = WHITE_STROKE_SOFT;
        ctx.lineWidth = 1.4 * lb;
        ctx.strokeText(text[i], 0, 0);
        ctx.restore();
        x += widths[i] + tracking;
      }
      ctx.restore();

      // Gentle wavy underline mirroring the letters
      const half = Math.max(66, Math.min(totalW, 360) * 0.5);
      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.5 * lb;
      ctx.beginPath();
      ctx.moveTo(-half, 34);
      ctx.bezierCurveTo(-half * 0.35, 22, half * 0.35, 44, half, 30);
      ctx.stroke();
      break;
    }

    case 'hollow_serif': {
      ctx.font = '700 42px "Playfair Display", Georgia, serif';
      ctx.strokeStyle = WHITE_STROKE;
      ctx.lineWidth = 1.65 * lb;
      const drawnW = drawTrackedFit(ctx, text, 0, -4, 4.5, 405, 'stroke');
      const half = Math.max(92, drawnW * 0.5);

      ctx.strokeStyle = WHITE_LINE;
      ctx.lineWidth = 1.3 * lb;
      ctx.beginPath();
      ctx.moveTo(-half, 26);
      ctx.lineTo(-10, 26);
      ctx.moveTo(10, 26);
      ctx.lineTo(half, 26);
      ctx.stroke();

      ctx.fillStyle = WHITE_LINE;
      ctx.beginPath();
      ctx.arc(0, 26, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'stacked_serif_crest': {
      const pair = splitTwoLines(text);
      if (pair) {
        const [top, bottom] = pair;
        ctx.font = 'italic 700 25px "Playfair Display", Georgia, serif';
        ctx.fillStyle = WHITE_FILL;
        drawTrackedFit(ctx, top, 0, -24, 9, 320, 'fill');

        ctx.font = '900 44px Cinzel, Georgia, "Times New Roman", serif';
        ctx.fillStyle = FELT_DEBOSS;
        drawTrackedFit(ctx, bottom, 0, 17.6, 5, 340, 'fill');
        ctx.fillStyle = WHITE_FILL;
        const botW = drawTrackedFit(ctx, bottom, 0, 16, 5, 340, 'fill');

        // Delicate dual laurel-curve side brackets
        const bx = Math.max(108, botW * 0.5 + 26);
        ctx.strokeStyle = WHITE_LINE;
        ctx.lineWidth = 1.4 * lb;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * (bx - 12), -38);
          ctx.quadraticCurveTo(s * (bx + 10), 0, s * (bx - 12), 38);
          ctx.stroke();

          ctx.lineWidth = 0.9 * lb;
          ctx.beginPath();
          ctx.moveTo(s * (bx - 18), -28);
          ctx.quadraticCurveTo(s * (bx + 1), 0, s * (bx - 18), 28);
          ctx.stroke();
          ctx.lineWidth = 1.4 * lb;
        }
      } else {
        ctx.font = '900 44px Cinzel, Georgia, "Times New Roman", serif';
        ctx.fillStyle = WHITE_FILL;
        drawTrackedFit(ctx, text, 0, 0, 5, 360, 'fill');
      }
      break;
    }
  }
}

/**
 * Draws a table's monochrome center felt watermark with its assigned typographic
 * style and geometric form. Scales smoothly from full 1000x500 tables down to
 * compact mini card thumbnails.
 */
export function drawCenterLogoWatermark(
  ctx: CanvasRenderingContext2D,
  text: string,
  skinId: string,
  style: CenterLogoStyle | undefined,
  cx: number,
  cy: number,
  maxWidth: number,
  maxHeight: number
): void {
  const clean = text.trim();
  if (!clean) return;

  const resolvedStyle = resolveCenterLogoStyle(skinId, style);
  const scale = Math.min(maxWidth / CANONICAL_W, maxHeight / CANONICAL_H);
  if (scale <= 0) return;

  // Boost thin strokes slightly on compact mini thumbnails so outlines stay crisp
  const lineBoost = scale < 0.55 ? Math.min(1.85, 0.72 / Math.max(0.25, scale)) : 1;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  drawCenterLogoCanonical(ctx, clean, resolvedStyle, lineBoost);
  ctx.restore();
}
