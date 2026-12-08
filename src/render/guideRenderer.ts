import { BALL_RADIUS, TABLE_HEIGHT, TABLE_WIDTH } from '../core/constants';
import { Ball } from '../core/types';

export interface GuideRayHit {
  ghostX: number;
  ghostY: number;
  distance: number;
  hitBall: Ball | null;
  hitWall: boolean;
}

export function traceAimRay(
  cueBall: Ball,
  angle: number,
  balls: Ball[],
  maxDistance: number
): GuideRayHit {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const rSum = BALL_RADIUS * 2;
  const rSumSq = rSum * rSum;

  let bestT = maxDistance;
  let hitBall: Ball | null = null;
  let hitWall = false;

  const minX = BALL_RADIUS;
  const maxX = TABLE_WIDTH - BALL_RADIUS;
  const minY = BALL_RADIUS;
  const maxY = TABLE_HEIGHT - BALL_RADIUS;

  if (dx > 1e-6) {
    const tx = (maxX - cueBall.x) / dx;
    if (tx > 0 && tx < bestT) {
      bestT = tx;
      hitWall = true;
    }
  } else if (dx < -1e-6) {
    const tx = (minX - cueBall.x) / dx;
    if (tx > 0 && tx < bestT) {
      bestT = tx;
      hitWall = true;
    }
  }

  if (dy > 1e-6) {
    const ty = (maxY - cueBall.y) / dy;
    if (ty > 0 && ty < bestT) {
      bestT = ty;
      hitWall = true;
    }
  } else if (dy < -1e-6) {
    const ty = (minY - cueBall.y) / dy;
    if (ty > 0 && ty < bestT) {
      bestT = ty;
      hitWall = true;
    }
  }

  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (b.id === 0 || b.pocketed || b.sinking) continue;

    const ocx = cueBall.x - b.x;
    const ocy = cueBall.y - b.y;
    const proj = ocx * dx + ocy * dy;
    const c = ocx * ocx + ocy * ocy - rSumSq;
    const disc = proj * proj - c;
    if (disc < 0) continue;

    const t = -proj - Math.sqrt(disc);
    if (t > 0 && t < bestT) {
      bestT = t;
      hitBall = b;
      hitWall = false;
    }
  }

  return {
    ghostX: cueBall.x + dx * bestT,
    ghostY: cueBall.y + dy * bestT,
    distance: bestT,
    hitBall,
    hitWall,
  };
}

export function drawAimGuidelines(
  ctx: CanvasRenderingContext2D,
  cueBall: Ball,
  balls: Ball[],
  angle: number,
  spinY: number,
  maxGuideDistance: number,
  deflectionLength: number,
  legalTargetIds: number[] | null,
  isBreak: boolean,
  firstContactOnly = false
): void {
  if (cueBall.pocketed || cueBall.sinking || maxGuideDistance <= 0) return;

  const hit = traceAimRay(cueBall, angle, balls, maxGuideDistance);

  let isLegalTarget = true;
  if (hit.hitBall && !isBreak && legalTargetIds !== null) {
    isLegalTarget = legalTargetIds.includes(hit.hitBall.id);
  }

  ctx.save();

  ctx.beginPath();
  ctx.setLineDash([6, 6]);
  ctx.moveTo(cueBall.x, cueBall.y);
  ctx.lineTo(hit.ghostX, hit.ghostY);
  ctx.strokeStyle = isLegalTarget ? 'rgba(255, 255, 255, 0.65)' : 'rgba(239, 68, 68, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.setLineDash([]);

  if (hit.hitBall) {
    ctx.beginPath();
    ctx.arc(hit.ghostX, hit.ghostY, BALL_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = isLegalTarget ? 'rgba(255, 255, 255, 0.72)' : 'rgba(239, 68, 68, 0.85)';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.fillStyle = isLegalTarget ? 'rgba(255, 255, 255, 0.10)' : 'rgba(239, 68, 68, 0.14)';
    ctx.fill();

    if (isLegalTarget && !firstContactOnly && deflectionLength > 8) {
      const nx = hit.hitBall.x - hit.ghostX;
      const ny = hit.hitBall.y - hit.ghostY;
      const nLen = Math.hypot(nx, ny) || 1;
      const ux = nx / nLen;
      const uy = ny / nLen;

      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const alignment = Math.max(0.1, dx * ux + dy * uy);

      const targetLineLen = deflectionLength * (0.45 + 0.55 * alignment);
      ctx.beginPath();
      ctx.moveTo(hit.hitBall.x, hit.hitBall.y);
      ctx.lineTo(hit.hitBall.x + ux * targetLineLen, hit.hitBall.y + uy * targetLineLen);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      const tx = -uy;
      const ty = ux;
      const sign = dx * tx + dy * ty >= 0 ? 1 : -1;
      const tangentX = tx * sign;
      const tangentY = ty * sign;

      const cutFactor = Math.sqrt(Math.max(0, 1 - alignment * alignment));
      const baseDefLen = deflectionLength * 0.65 * (0.25 + 0.75 * cutFactor);

      const cueDefX = tangentX * (1 - Math.abs(spinY) * 0.35) + dx * (spinY * 0.55);
      const cueDefY = tangentY * (1 - Math.abs(spinY) * 0.35) + dy * (spinY * 0.55);
      const cueDefNorm = Math.hypot(cueDefX, cueDefNormOrOne(cueDefY)) || 1;

      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(hit.ghostX, hit.ghostY);
      ctx.lineTo(
        hit.ghostX + (cueDefX / cueDefNorm) * baseDefLen,
        hit.ghostY + (cueDefY / cueDefNorm) * baseDefLen
      );
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (!isLegalTarget) {
      const cr = 5;
      ctx.beginPath();
      ctx.moveTo(hit.ghostX - cr, hit.ghostY - cr);
      ctx.lineTo(hit.ghostX + cr, hit.ghostY + cr);
      ctx.moveTo(hit.ghostX + cr, hit.ghostY - cr);
      ctx.lineTo(hit.ghostX - cr, hit.ghostY + cr);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else if (hit.hitWall) {
    ctx.beginPath();
    ctx.arc(hit.ghostX, hit.ghostY, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
  }

  ctx.restore();
}

function cueDefNormOrOne(v: number): number {
  return Number.isFinite(v) ? v : 1;
}
