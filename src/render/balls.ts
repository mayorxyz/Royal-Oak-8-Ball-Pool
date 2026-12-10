import { BALL_DIAMETER, BALL_RADIUS } from '../engine/constants';
import { Ball } from '../engine/types';
import { createIdentityMat3 } from '../core/ballOrientation';
import { makeSphereRenderer, type SphereRenderer } from '../data/ballDesigns';
import { BallSetSkin } from '../data/skins';
import {
  getBallEquirectImageData,
  getBallFaceSprite,
  getBallLightingSprite,
  getFlatBallSprite,
  getFullBallSprite,
  getSafeDpr,
  type RenderQuality,
} from './textures';

function withAlpha(color: string, alpha: number): string {
  const clean = color.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255, 255, 255, ${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

interface BallSphereSlot {
  skinId: string;
  fullD: number;
  lowD: number;
  rendererFull: SphereRenderer;
  rendererLow: SphereRenderer;
  canvasFull: HTMLCanvasElement;
  ctxFull: CanvasRenderingContext2D;
  canvasLow: HTMLCanvasElement;
  ctxLow: CanvasRenderingContext2D;
  lastMat: Float64Array;
  hasFullRendered: boolean;
  hasLowRendered: boolean;
}

const sphereSlots = new Map<number, BallSphereSlot>();
const FALLBACK_MAT = createIdentityMat3();

function getOrCreateSphereSlot(
  ballId: number,
  skin: BallSetSkin,
  fullD: number,
  lowD: number
): BallSphereSlot {
  const existing = sphereSlots.get(ballId);
  if (
    existing &&
    existing.skinId === skin.id &&
    existing.fullD === fullD &&
    existing.lowD === lowD
  ) {
    return existing;
  }

  const tex = getBallEquirectImageData(skin, ballId);
  const rendererFull = makeSphereRenderer(tex, fullD);
  const rendererLow = makeSphereRenderer(tex, lowD);

  const canvasFull = existing?.canvasFull ?? document.createElement('canvas');
  canvasFull.width = fullD;
  canvasFull.height = fullD;
  const ctxFull = canvasFull.getContext('2d')!;

  const canvasLow = existing?.canvasLow ?? document.createElement('canvas');
  canvasLow.width = lowD;
  canvasLow.height = lowD;
  const ctxLow = canvasLow.getContext('2d')!;

  const slot: BallSphereSlot = {
    skinId: skin.id,
    fullD,
    lowD,
    rendererFull,
    rendererLow,
    canvasFull,
    ctxFull,
    canvasLow,
    ctxLow,
    lastMat: new Float64Array(9),
    hasFullRendered: false,
    hasLowRendered: false,
  };
  sphereSlots.set(ballId, slot);
  return slot;
}

function getRenderedSphereCanvas(
  ball: Ball,
  skin: BallSetSkin,
  dpr: number | undefined,
  lowDetailBudget: boolean
): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const fullD = Math.max(36, Math.min(84, Math.round(BALL_DIAMETER * d)));
  const lowD = Math.max(20, Math.round(fullD * 0.55));
  const slot = getOrCreateSphereSlot(ball.id, skin, fullD, lowD);

  const mat = ball.orientation && ball.orientation.length === 9 ? ball.orientation : FALLBACK_MAT;

  let matChanged = !slot.hasFullRendered && !slot.hasLowRendered;
  if (!matChanged) {
    for (let i = 0; i < 9; i++) {
      if (Math.abs(mat[i] - slot.lastMat[i]) > 1e-5) {
        matChanged = true;
        break;
      }
    }
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  const isMovingFast = speed > 140 || Math.abs(ball.spinZ) > 0.35;
  const useLow = lowDetailBudget && isMovingFast;

  if (!useLow) {
    if (matChanged || !slot.hasFullRendered) {
      const img = slot.rendererFull.render(mat);
      slot.ctxFull.putImageData(img, 0, 0);
      for (let i = 0; i < 9; i++) slot.lastMat[i] = mat[i];
      slot.hasFullRendered = true;
      slot.hasLowRendered = false;
    }
    return slot.canvasFull;
  }

  if (matChanged || !slot.hasLowRendered) {
    const img = slot.rendererLow.render(mat);
    slot.ctxLow.putImageData(img, 0, 0);
    for (let i = 0; i < 9; i++) slot.lastMat[i] = mat[i];
    slot.hasLowRendered = true;
    slot.hasFullRendered = false;
  }
  return slot.canvasLow;
}

/**
 * Draws an active or sinking ball onto the game canvas.
 * - High: real 3D sphere projection driven by the 3x3 orientation matrix with
 *   fixed top-left overhead lighting, soft contact shadow, and directional drop shadow.
 * - Medium: cached 2D rotating ball sprite + fixed overhead lighting.
 * - Low: flat 2D disc sprite with minimal shadow.
 */
export function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: Ball,
  skin: BallSetSkin,
  isTargetHighlight = false,
  dpr?: number,
  shadowStrength = 0.45,
  quality: RenderQuality = 'high',
  lowDetailBudget = false
): void {
  if (ball.pocketed) return;

  const scale = ball.sinking ? Math.max(0.25, 1 - ball.sinkProgress * 0.75) : 1;
  const alpha = ball.sinking ? Math.max(0, 1 - ball.sinkProgress * 0.85) : 1;
  const r = BALL_RADIUS * scale;
  const spriteSize = BALL_RADIUS * 2 + 4;
  const drawSize = spriteSize * scale;

  ctx.save();
  ctx.globalAlpha = alpha;

  if (quality === 'low') {
    if (!ball.sinking) {
      ctx.beginPath();
      ctx.arc(ball.x + 2.2, ball.y + 3.0, r * 0.98, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fill();
    }

    if (isTargetHighlight && !ball.sinking) {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, r + 3.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const flat = getFlatBallSprite(skin, ball.id, BALL_RADIUS, dpr);
    ctx.drawImage(flat, ball.x - drawSize * 0.5, ball.y - drawSize * 0.5, drawSize, drawSize);
    ctx.restore();
    return;
  }

  // Soft directional cast shadow + tight contact shadow under ball (top-left light -> bottom-right shadow)
  if (!ball.sinking && shadowStrength > 0.01) {
    const spread = 1.04 + shadowStrength * 0.2;
    const shadowR = r * spread;
    const ox = 3.5;
    const oy = 4.7;
    const shadowGrad = ctx.createRadialGradient(
      ball.x + ox,
      ball.y + oy,
      shadowR * 0.42,
      ball.x + ox,
      ball.y + oy,
      shadowR
    );
    shadowGrad.addColorStop(0, `rgba(0, 0, 0, ${(0.28 * shadowStrength + 0.08).toFixed(3)})`);
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.beginPath();
    ctx.arc(ball.x + ox, ball.y + oy, shadowR, 0, Math.PI * 2);
    ctx.fillStyle = shadowGrad;
    ctx.fill();

    // Tight contact ambient occlusion shadow directly beneath ball base
    const contactGrad = ctx.createRadialGradient(
      ball.x + 0.8,
      ball.y + 1.1,
      r * 0.55,
      ball.x + 0.8,
      ball.y + 1.1,
      r * 1.08
    );
    contactGrad.addColorStop(0, `rgba(0, 0, 0, ${(0.32 * shadowStrength + 0.1).toFixed(3)})`);
    contactGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.beginPath();
    ctx.arc(ball.x + 0.8, ball.y + 1.1, r * 1.08, 0, Math.PI * 2);
    ctx.fillStyle = contactGrad;
    ctx.fill();
  }

  // Soft halo for glowing ball sets
  if (skin.glow && !ball.sinking) {
    const glowR = r + skin.glow.blur;
    const glowGrad = ctx.createRadialGradient(ball.x, ball.y, r * 0.8, ball.x, ball.y, glowR);
    glowGrad.addColorStop(0, withAlpha(skin.glow.color, 0.4));
    glowGrad.addColorStop(0.55, withAlpha(skin.glow.color, 0.16));
    glowGrad.addColorStop(1, withAlpha(skin.glow.color, 0));
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, glowR, 0, Math.PI * 2);
    ctx.fillStyle = glowGrad;
    ctx.fill();
  }

  if (isTargetHighlight && !ball.sinking) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r + 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const lighting = getBallLightingSprite(skin, BALL_RADIUS, dpr);

  if (quality === 'high') {
    const sphereCanvas = getRenderedSphereCanvas(ball, skin, dpr, lowDetailBudget);
    const dSize = r * 2;
    ctx.drawImage(sphereCanvas, ball.x - r, ball.y - r, dSize, dSize);
  } else {
    const face = getBallFaceSprite(skin, ball.id, BALL_RADIUS, dpr);
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.visualAngle * 0.45);
    ctx.drawImage(face, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
    ctx.restore();
  }

  // Fixed overhead lighting / rim light / lower-right terminator shadow (never rotates with ball)
  ctx.drawImage(
    lighting,
    ball.x - drawSize * 0.5,
    ball.y - drawSize * 0.5,
    drawSize,
    drawSize
  );

  ctx.restore();
}

/**
 * Draws all 16 balls (cue ball + 1..15) cleanly in a horizontal row for shop previews.
 */
export function drawBallSetRow(
  ctx: CanvasRenderingContext2D,
  skin: BallSetSkin,
  x: number,
  y: number,
  width: number,
  height: number,
  dpr?: number
): void {
  const count = 16;
  const slotW = width / count;
  const r = Math.min(height * 0.36, slotW * 0.41);
  const spriteSize = r * 2 + 4;
  const cy = y + height * 0.5;

  for (let id = 0; id < count; id++) {
    const cx = x + slotW * (id + 0.5);
    const sprite = getFullBallSprite(skin, id, r, dpr);

    if (skin.glow) {
      const glowR = r + skin.glow.blur;
      const glowGrad = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, glowR);
      glowGrad.addColorStop(0, withAlpha(skin.glow.color, 0.4));
      glowGrad.addColorStop(0.55, withAlpha(skin.glow.color, 0.16));
      glowGrad.addColorStop(1, withAlpha(skin.glow.color, 0));
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fillStyle = glowGrad;
      ctx.fill();
    }

    // Subtle table-surface shadow under each preview ball
    ctx.beginPath();
    ctx.arc(cx + 1, cy + r * 0.2, r * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.fill();

    ctx.drawImage(sprite, cx - spriteSize * 0.5, cy - spriteSize * 0.5, spriteSize, spriteSize);
  }
}
