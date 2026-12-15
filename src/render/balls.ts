/**
 * ============================================================================
 * IN-GAME & PREVIEW BALL RENDERER (`src/render/balls.ts`)
 * ============================================================================
 */

import { BALL_DIAMETER, BALL_RADIUS, TABLE_HEIGHT, TABLE_WIDTH } from '../engine/constants';
import { Ball } from '../engine/types';
import { createIdentityMat3 } from '../core/ballOrientation';
import { POCKETS } from '../core/pockets';
import { makeSphereRenderer, type BallSetSkin, type SphereRenderer } from '../data/balls';
import { getBallEquirectImageData, getBallFaceSprite, getBallLightingSprite, getFlatBallSprite, getFullBallSprite } from './ballSprites';
import { getSafeDpr, type RenderQuality } from './renderUtils';

export const POCKET_SINK_FX = { thud: true };
type PocketLike = (typeof POCKETS)[number];

function pocketThroatOffset(pocket: PocketLike): { x: number; y: number } {
  const inwardX = TABLE_WIDTH * 0.5 - pocket.x;
  const inwardY = TABLE_HEIGHT * 0.5 - pocket.y;
  const inwardLen = Math.hypot(inwardX, inwardY) || 1;
  return {
    x: pocket.visualRadius * 0.1 * 0.70710678 + (inwardX / inwardLen) * pocket.visualRadius * 0.02,
    y: pocket.visualRadius * 0.1 * 0.70710678 + (inwardY / inwardLen) * pocket.visualRadius * 0.02,
  };
}

function withAlpha(color: string, alpha: number): string {
  const clean = color.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255, 255, 255, ${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

interface BallSphereSlot {
  skinId: string; fullD: number; lowD: number;
  rendererFull: SphereRenderer; rendererLow: SphereRenderer;
  canvasFull: HTMLCanvasElement; ctxFull: CanvasRenderingContext2D;
  canvasLow: HTMLCanvasElement; ctxLow: CanvasRenderingContext2D;
  lastMat: Float64Array; hasFullRendered: boolean; hasLowRendered: boolean;
}

const sphereSlots = new Map<number, BallSphereSlot>();
const FALLBACK_MAT = createIdentityMat3();

function getOrCreateSphereSlot(ballId: number, skin: BallSetSkin, fullD: number, lowD: number): BallSphereSlot {
  const existing = sphereSlots.get(ballId);
  if (existing && existing.skinId === skin.id && existing.fullD === fullD && existing.lowD === lowD) return existing;

  const tex = getBallEquirectImageData(skin, ballId);
  const rendererFull = makeSphereRenderer(tex, fullD);
  const rendererLow = makeSphereRenderer(tex, lowD);

  const canvasFull = existing?.canvasFull ?? document.createElement('canvas');
  canvasFull.width = fullD; canvasFull.height = fullD;
  const ctxFull = canvasFull.getContext('2d')!;

  const canvasLow = existing?.canvasLow ?? document.createElement('canvas');
  canvasLow.width = lowD; canvasLow.height = lowD;
  const ctxLow = canvasLow.getContext('2d')!;

  const slot: BallSphereSlot = {
    skinId: skin.id, fullD, lowD, rendererFull, rendererLow, canvasFull, ctxFull, canvasLow, ctxLow,
    lastMat: new Float64Array(9), hasFullRendered: false, hasLowRendered: false,
  };
  sphereSlots.set(ballId, slot);
  return slot;
}

function getRenderedSphereCanvas(ball: Ball, skin: BallSetSkin, dpr: number | undefined, lowDetailBudget: boolean): HTMLCanvasElement {
  const d = getSafeDpr(dpr);
  const fullD = Math.max(36, Math.min(84, Math.round(BALL_DIAMETER * d)));
  const lowD = Math.max(20, Math.round(fullD * 0.55));
  const slot = getOrCreateSphereSlot(ball.id, skin, fullD, lowD);
  const mat = ball.orientation && ball.orientation.length === 9 ? ball.orientation : FALLBACK_MAT;

  let matChanged = !slot.hasFullRendered && !slot.hasLowRendered;
  if (!matChanged) {
    for (let i = 0; i < 9; i++) {
      if (Math.abs(mat[i] - slot.lastMat[i]) > 1e-5) { matChanged = true; break; }
    }
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  const isMovingFast = speed > 140 || Math.abs(ball.spinZ) > 0.35;
  const useLow = lowDetailBudget && isMovingFast;

  if (!useLow) {
    if (matChanged || !slot.hasFullRendered) {
      slot.ctxFull.putImageData(slot.rendererFull.render(mat), 0, 0);
      for (let i = 0; i < 9; i++) slot.lastMat[i] = mat[i];
      slot.hasFullRendered = true; slot.hasLowRendered = false;
    }
    return slot.canvasFull;
  }

  if (matChanged || !slot.hasLowRendered) {
    slot.ctxLow.putImageData(slot.rendererLow.render(mat), 0, 0);
    for (let i = 0; i < 9; i++) slot.lastMat[i] = mat[i];
    slot.hasLowRendered = true; slot.hasFullRendered = false;
  }
  return slot.canvasLow;
}

export function drawBall(
  ctx: CanvasRenderingContext2D, ball: Ball, skin: BallSetSkin, isTargetHighlight = false,
  dpr?: number, shadowStrength = 0.45, quality: RenderQuality = 'high', lowDetailBudget = false
): void {
  if (ball.pocketed) return;

  const sinkProgress = ball.sinking ? Math.max(0, Math.min(1, ball.sinkProgress)) : 0;
  const sinkPocket = ball.sinking ? POCKETS.find((p) => p.id === ball.sinkPocketId) : undefined;
  const sinkEase = sinkProgress * sinkProgress * (3 - 2 * sinkProgress);
  let drawX = ball.x, drawY = ball.y;
  
  if (sinkPocket) {
    const throat = pocketThroatOffset(sinkPocket);
    drawX = ball.x + (sinkPocket.x + throat.x - ball.x) * sinkEase;
    drawY = ball.y + (sinkPocket.y + throat.y - ball.y) * sinkEase;
    if (POCKET_SINK_FX.thud) {
      const nudge = Math.exp(-sinkProgress * 16) * Math.sin(sinkProgress * Math.PI * 9) * 1.4;
      drawX += nudge; drawY += nudge * 0.7;
    }
  }
  
  const scale = ball.sinking ? 1 - sinkProgress * 0.5 : 1;
  const alpha = ball.sinking ? (sinkProgress < 0.72 ? 1 : Math.max(0, 1 - (sinkProgress - 0.72) / 0.28)) : 1;
  const r = BALL_RADIUS * scale;
  const spriteSize = (BALL_RADIUS * 2 + 4) * scale;

  ctx.save();
  if (sinkPocket) {
    const clipScale = 1.52 - 0.6 * Math.min(1, sinkProgress / 0.55);
    ctx.beginPath(); ctx.arc(sinkPocket.x, sinkPocket.y, sinkPocket.visualRadius * clipScale, 0, Math.PI * 2); ctx.clip();
  }
  ctx.globalAlpha = alpha;

  if (quality === 'low') {
    if (!ball.sinking) { ctx.beginPath(); ctx.arc(drawX + 2.2, drawY + 3.0, r * 0.98, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'; ctx.fill(); }
    if (isTargetHighlight && !ball.sinking) { ctx.beginPath(); ctx.arc(drawX, drawY, r + 3.5, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.drawImage(getFlatBallSprite(skin, ball.id, BALL_RADIUS, dpr), drawX - spriteSize * 0.5, drawY - spriteSize * 0.5, spriteSize, spriteSize);
    if (ball.sinking) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(0, 0, 0, ${sinkProgress.toFixed(3)})`; ctx.beginPath(); ctx.arc(drawX, drawY, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore(); return;
  }

  if (!ball.sinking && shadowStrength > 0.01) {
    const spread = 1.04 + shadowStrength * 0.2, shadowR = r * spread;
    const shadowGrad = ctx.createRadialGradient(drawX + 3.5, drawY + 4.7, shadowR * 0.42, drawX + 3.5, drawY + 4.7, shadowR);
    shadowGrad.addColorStop(0, `rgba(0, 0, 0, ${(0.28 * shadowStrength + 0.08).toFixed(3)})`); shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.beginPath(); ctx.arc(drawX + 3.5, drawY + 4.7, shadowR, 0, Math.PI * 2); ctx.fillStyle = shadowGrad; ctx.fill();

    const contactGrad = ctx.createRadialGradient(drawX + 0.8, drawY + 1.1, r * 0.55, drawX + 0.8, drawY + 1.1, r * 1.08);
    contactGrad.addColorStop(0, `rgba(0, 0, 0, ${(0.32 * shadowStrength + 0.1).toFixed(3)})`); contactGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.beginPath(); ctx.arc(drawX + 0.8, drawY + 1.1, r * 1.08, 0, Math.PI * 2); ctx.fillStyle = contactGrad; ctx.fill();
  }

  if (skin.glow && !ball.sinking) {
    const glowR = r + skin.glow.blur;
    const glowGrad = ctx.createRadialGradient(drawX, drawY, r * 0.8, drawX, drawY, glowR);
    glowGrad.addColorStop(0, withAlpha(skin.glow.color, 0.4)); glowGrad.addColorStop(0.55, withAlpha(skin.glow.color, 0.16)); glowGrad.addColorStop(1, withAlpha(skin.glow.color, 0));
    ctx.beginPath(); ctx.arc(drawX, drawY, glowR, 0, Math.PI * 2); ctx.fillStyle = glowGrad; ctx.fill();
  }

  if (isTargetHighlight && !ball.sinking) { ctx.beginPath(); ctx.arc(drawX, drawY, r + 3.5, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'; ctx.lineWidth = 1.5; ctx.stroke(); }

  if (quality === 'high') {
    ctx.drawImage(getRenderedSphereCanvas(ball, skin, dpr, lowDetailBudget), drawX - r, drawY - r, r * 2, r * 2);
  } else {
    ctx.save(); ctx.translate(drawX, drawY); ctx.rotate(ball.visualAngle * 0.45);
    ctx.drawImage(getBallFaceSprite(skin, ball.id, BALL_RADIUS, dpr), -spriteSize * 0.5, -spriteSize * 0.5, spriteSize, spriteSize);
    ctx.restore();
  }

  ctx.drawImage(getBallLightingSprite(skin, BALL_RADIUS, dpr), drawX - spriteSize * 0.5, drawY - spriteSize * 0.5, spriteSize, spriteSize);

  if (ball.sinking && sinkPocket) {
    const depth = sinkEase;
    const pocketLight = ctx.createLinearGradient(drawX - r, drawY - r, drawX + r, drawY + r);
    pocketLight.addColorStop(0, `rgba(0, 0, 0, ${(0.34 * depth).toFixed(3)})`); pocketLight.addColorStop(0.55, 'rgba(0, 0, 0, 0)'); pocketLight.addColorStop(1, `rgba(255, 255, 255, ${(0.05 * depth).toFixed(3)})`);
    ctx.beginPath(); ctx.arc(drawX, drawY, r, 0, Math.PI * 2); ctx.fillStyle = pocketLight; ctx.fill();

    const wallStrength = Math.min(1, sinkProgress * 1.7) * (1 - Math.max(0, (sinkProgress - 0.72) / 0.28));
    if (wallStrength > 0.01) {
      const wall = ctx.createRadialGradient(drawX - r * 0.75, drawY - r * 0.75, r * 0.1, drawX - r * 0.75, drawY - r * 0.75, r * 1.9);
      wall.addColorStop(0, `rgba(0, 0, 0, ${(0.55 * wallStrength).toFixed(3)})`); wall.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.beginPath(); ctx.arc(drawX, drawY, r, 0, Math.PI * 2); ctx.fillStyle = wall; ctx.fill();
    }
  }

  if (ball.sinking) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(0, 0, 0, ${sinkProgress.toFixed(3)})`; ctx.beginPath(); ctx.arc(drawX, drawY, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

export function drawBallSetRow(ctx: CanvasRenderingContext2D, skin: BallSetSkin, x: number, y: number, width: number, height: number, dpr?: number): void {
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
      glowGrad.addColorStop(0, withAlpha(skin.glow.color, 0.4)); glowGrad.addColorStop(0.55, withAlpha(skin.glow.color, 0.16)); glowGrad.addColorStop(1, withAlpha(skin.glow.color, 0));
      ctx.beginPath(); ctx.arc(cx, cy, glowR, 0, Math.PI * 2); ctx.fillStyle = glowGrad; ctx.fill();
    }

    ctx.beginPath(); ctx.arc(cx + 1, cy + r * 0.2, r * 0.96, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0, 0, 0, 0.14)'; ctx.fill();
    ctx.drawImage(sprite, cx - spriteSize * 0.5, cy - spriteSize * 0.5, spriteSize, spriteSize);
  }
}