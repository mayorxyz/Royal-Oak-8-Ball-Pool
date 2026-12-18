import { BALL_RADIUS } from '../core/constants';
import { CUSHION_SEGMENTS, POCKETS } from '../core/pockets';
import { Ball, Pocket } from '../core/types';

export interface GuideRayHit {
  ghostX: number;
  ghostY: number;
  distance: number;
  hitBall: Ball | null;
  hitWall: boolean;
  hitPocket: Pocket | null;
  wallNx: number;
  wallNy: number;
}

export interface AimGuideOptions {
  spinX?: number;
  spinY?: number;
  firstContactOnly?: boolean;
  showCushionBounce?: boolean;
  hideCueBallPathGuide?: boolean;
  objectPathLength?: number;
  bounceLength?: number;
}

function traceRayInternal(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  balls: Ball[],
  maxDistance: number,
  ignoreBallId = 0,
  ignoreBallId2 = -1
): GuideRayHit {
  if (
    !Number.isFinite(ox) ||
    !Number.isFinite(oy) ||
    !Number.isFinite(dx) ||
    !Number.isFinite(dy) ||
    !Number.isFinite(maxDistance)
  ) {
    return {
      ghostX: Number.isFinite(ox) ? ox : 0,
      ghostY: Number.isFinite(oy) ? oy : 0,
      distance: 0,
      hitBall: null,
      hitWall: false,
      hitPocket: null,
      wallNx: 0,
      wallNy: 0,
    };
  }

  const rSum = BALL_RADIUS * 2;
  const rSumSq = rSum * rSum;

  let bestT = maxDistance;
  let hitBall: Ball | null = null;
  let hitWall = false;
  let hitPocket: Pocket | null = null;
  let wallNx = 0;
  let wallNy = 0;

  // 1. Check pocket mouth capture circles
  for (let i = 0; i < POCKETS.length; i++) {
    const p = POCKETS[i];
    const ocx = ox - p.x;
    const ocy = oy - p.y;
    const proj = ocx * dx + ocy * dy;
    const c = ocx * ocx + ocy * ocy - p.captureRadius * p.captureRadius;
    const disc = proj * proj - c;
    if (disc < 0) continue;
    const t = -proj - Math.sqrt(disc);
    if (t > 1e-4 && t < bestT) {
      bestT = t;
      hitBall = null;
      hitWall = false;
      hitPocket = p;
      wallNx = 0;
      wallNy = 0;
    }
  }

  // 2. Check exact cushion & pocket-jaw segments
  for (let s = 0; s < CUSHION_SEGMENTS.length; s++) {
    const seg = CUSHION_SEGMENTS[s];
    const abx = seg.x2 - seg.x1;
    const aby = seg.y2 - seg.y1;
    const abLenSq = abx * abx + aby * aby;
    if (abLenSq === 0) continue;

    const denom = dx * seg.nx + dy * seg.ny;
    if (denom < -1e-6) {
      const planeOx = seg.x1 + seg.nx * BALL_RADIUS;
      const planeOy = seg.y1 + seg.ny * BALL_RADIUS;
      const dist = (ox - planeOx) * seg.nx + (oy - planeOy) * seg.ny;
      if (dist >= -0.05) {
        const t = dist / -denom;
        if (t > 1e-4 && t < bestT) {
          const hx = ox + dx * t - seg.x1;
          const hy = oy + dy * t - seg.y1;
          const u = (hx * abx + hy * aby) / abLenSq;
          if (u >= 0 && u <= 1) {
            bestT = t;
            hitBall = null;
            hitPocket = null;
            hitWall = true;
            wallNx = seg.nx;
            wallNy = seg.ny;
          }
        }
      }
    }

    // Jaw / rail corner endpoint caps
    for (let ep = 0; ep < 2; ep++) {
      const ex = ep === 0 ? seg.x1 : seg.x2;
      const ey = ep === 0 ? seg.y1 : seg.y2;
      const ocx = ox - ex;
      const ocy = oy - ey;
      const proj = ocx * dx + ocy * dy;
      const c = ocx * ocx + ocy * ocy - BALL_RADIUS * BALL_RADIUS;
      const disc = proj * proj - c;
      if (disc < 0) continue;
      const t = -proj - Math.sqrt(disc);
      if (t > 1e-4 && t < bestT) {
        const hx = ox + dx * t;
        const hy = oy + dy * t;
        const nx = (hx - ex) / BALL_RADIUS;
        const ny = (hy - ey) / BALL_RADIUS;
        if (nx * seg.nx + ny * seg.ny >= -0.2) {
          bestT = t;
          hitBall = null;
          hitPocket = null;
          hitWall = true;
          wallNx = nx;
          wallNy = ny;
        }
      }
    }
  }

  // 3. Check active object balls
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (b.id === ignoreBallId || b.id === ignoreBallId2 || b.pocketed || b.sinking) continue;

    const ocx = ox - b.x;
    const ocy = oy - b.y;
    const proj = ocx * dx + ocy * dy;
    const c = ocx * ocx + ocy * ocy - rSumSq;
    const disc = proj * proj - c;
    if (disc < 0) continue;

    const t = -proj - Math.sqrt(disc);
    if (t > 1e-4 && t < bestT) {
      bestT = t;
      hitBall = b;
      hitWall = false;
      hitPocket = null;
      wallNx = 0;
      wallNy = 0;
    }
  }

  return {
    ghostX: ox + dx * bestT,
    ghostY: oy + dy * bestT,
    distance: bestT,
    hitBall,
    hitWall,
    hitPocket,
    wallNx,
    wallNy,
  };
}

export function traceAimRay(
  cueBall: Ball,
  angle: number,
  balls: Ball[],
  maxDistance: number
): GuideRayHit {
  return traceRayInternal(
    cueBall.x,
    cueBall.y,
    Math.cos(angle),
    Math.sin(angle),
    balls,
    maxDistance,
    cueBall.id
  );
}

function strokeBoldSolidLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rgb: string,
  alpha: number,
  lineWidth: number,
  dash?: number[]
): void {
  if (
    !Number.isFinite(x1) ||
    !Number.isFinite(y1) ||
    !Number.isFinite(x2) ||
    !Number.isFinite(y2) ||
    !Number.isFinite(lineWidth)
  ) {
    return;
  }
  if (Math.hypot(x2 - x1, y2 - y1) < 1.5) return;

  ctx.save();
  ctx.beginPath();
  if (dash) ctx.setLineDash(dash);
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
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
  firstContactOnly = false,
  options: AimGuideOptions = {}
): void {
  if (
    cueBall.pocketed ||
    cueBall.sinking ||
    !Number.isFinite(cueBall.x) ||
    !Number.isFinite(cueBall.y) ||
    !Number.isFinite(angle) ||
    !Number.isFinite(maxGuideDistance) ||
    maxGuideDistance <= 0
  ) {
    return;
  }

  const safeSpinY = Number.isFinite(spinY) ? spinY : 0;
  const safeDeflectionLen = Number.isFinite(deflectionLength) ? Math.max(0, deflectionLength) : 0;
  const rawObjectPathLen = options.objectPathLength ?? safeDeflectionLen;
  const safeObjectPathLen = Number.isFinite(rawObjectPathLen) ? Math.max(0, rawObjectPathLen) : 0;
  const spinX = Number.isFinite(options.spinX) ? (options.spinX as number) : 0;
  const hideCueBallPathGuide = options.hideCueBallPathGuide ?? false;
  const showCushionBounce = !hideCueBallPathGuide && (options.showCushionBounce ?? true);

  const rawBounceLen = options.bounceLength ?? maxGuideDistance;
  const bounceMaxLen = Number.isFinite(rawBounceLen) ? Math.max(0, rawBounceLen) : 2000;

  const hit = traceAimRay(cueBall, angle, balls, maxGuideDistance);
  if (!Number.isFinite(hit.ghostX) || !Number.isFinite(hit.ghostY)) return;

  let isLegalTarget = true;
  if (hit.hitBall && !isBreak && legalTargetIds !== null) {
    isLegalTarget = legalTargetIds.includes(hit.hitBall.id);
  }

  ctx.save();

  const mainRgb = isLegalTarget ? '255, 255, 255' : '239, 68, 68';
  const mainAlpha = 0.95;

  // 1. Main aim ray: THICK, BOLD, SOLID (extends fully to the hit point)
  strokeBoldSolidLine(
    ctx,
    cueBall.x,
    cueBall.y,
    hit.ghostX,
    hit.ghostY,
    mainRgb,
    mainAlpha,
    4.0
  );

  if (hit.hitBall) {
    // 2. Ghost cue ball at contact: Bold and clear
    ctx.beginPath();
    ctx.arc(hit.ghostX, hit.ghostY, BALL_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = isLegalTarget ? 'rgba(255, 255, 255, 0.95)' : 'rgba(239, 68, 68, 0.95)';
    ctx.lineWidth = 3.0;
    ctx.stroke();
    ctx.fillStyle = isLegalTarget ? 'rgba(255, 255, 255, 0.25)' : 'rgba(239, 68, 68, 0.30)';
    ctx.fill();

    if (isLegalTarget && !firstContactOnly && (safeObjectPathLen > 8 || safeDeflectionLen > 8)) {
      const nx = hit.hitBall.x - hit.ghostX;
      const ny = hit.hitBall.y - hit.ghostY;
      const nLen = Math.hypot(nx, ny) || 1;
      const ux = nx / nLen;
      const uy = ny / nLen;

      const dx = Math.cos(angle);
      const dy = Math.sin(angle);

      // 3. Object-ball predicted path: scales directly with cue Aim rating and stops at pockets/rails/balls
      if (safeObjectPathLen > 8) {
        const objHit = traceRayInternal(
          hit.hitBall.x,
          hit.hitBall.y,
          ux,
          uy,
          balls,
          safeObjectPathLen,
          hit.hitBall.id,
          cueBall.id
        );

        strokeBoldSolidLine(
          ctx,
          hit.hitBall.x,
          hit.hitBall.y,
          objHit.ghostX,
          objHit.ghostY,
          '250, 204, 21', // Bright gold
          0.92,
          4.0
        );
      }

      if (!hideCueBallPathGuide && safeDeflectionLen > 8) {
        // 4. Cue-ball post-impact deflection path: scales with cue Aim + Spin ratings
        const tx = -uy;
        const ty = ux;
        const sign = dx * tx + dy * ty >= 0 ? 1 : -1;
        const tangentX = tx * sign;
        const tangentY = ty * sign;

        const tangentWeight = Math.max(0.25, 1 - Math.min(0.75, Math.abs(safeSpinY) * 0.38));
        const perpX = -dy;
        const perpY = dx;
        const cueDefX =
          tangentX * tangentWeight +
          dx * (safeSpinY * 0.62) +
          perpX * (spinX * 0.18);
        const cueDefY =
          tangentY * tangentWeight +
          dy * (safeSpinY * 0.62) +
          perpY * (spinX * 0.18);
        const cueDefNorm = Math.hypot(cueDefX, cueDefNormOrOne(cueDefY)) || 1;
        const defUx = cueDefX / cueDefNorm;
        const defUy = cueDefY / cueDefNorm;

        const defHit = traceRayInternal(
          hit.ghostX,
          hit.ghostY,
          defUx,
          defUy,
          balls,
          safeDeflectionLen,
          cueBall.id,
          hit.hitBall.id
        );

        strokeBoldSolidLine(
          ctx,
          hit.ghostX,
          hit.ghostY,
          defHit.ghostX,
          defHit.ghostY,
          '255, 255, 255',
          0.85,
          3.5
        );
      }
    } else if (!isLegalTarget) {
      // 5. Illegal target indicator: Thick, bold red X
      const cr = 7;
      ctx.beginPath();
      ctx.moveTo(hit.ghostX - cr, hit.ghostY - cr);
      ctx.lineTo(hit.ghostX + cr, hit.ghostY + cr);
      ctx.moveTo(hit.ghostX + cr, hit.ghostY - cr);
      ctx.lineTo(hit.ghostX - cr, hit.ghostY + cr);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.95)';
      ctx.lineWidth = 4.0;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else if (hit.hitPocket) {
    // 6. Pocket capture indicator: Bold dashed circle
    ctx.beginPath();
    ctx.arc(hit.ghostX, hit.ghostY, BALL_RADIUS * 0.85, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.lineWidth = 3.0;
    ctx.setLineDash([6, 4]);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (hit.hitWall) {
    // 7. Wall hit indicator: Bold solid dot
    ctx.beginPath();
    ctx.arc(hit.ghostX, hit.ghostY, 5.0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fill();

    // 8. Cushion bounce segment: scales with cue Aim rating and bends with side English
    if (showCushionBounce && !firstContactOnly && bounceMaxLen > 12) {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const dot = dx * hit.wallNx + dy * hit.wallNy;
      const wallTx = -hit.wallNy;
      const wallTy = hit.wallNx;
      const englishShift = Math.max(-0.35, Math.min(0.35, spinX * 0.15));
      const rx = dx - 2 * dot * hit.wallNx + wallTx * englishShift;
      const ry = dy - 2 * dot * hit.wallNy + wallTy * englishShift;
      const rLen = Math.hypot(rx, ry) || 1;
      const ux = rx / rLen;
      const uy = ry / rLen;

      const bounceHit = traceRayInternal(
        hit.ghostX + hit.wallNx * 0.25,
        hit.ghostY + hit.wallNy * 0.25,
        ux,
        uy,
        balls,
        bounceMaxLen,
        cueBall.id
      );

      strokeBoldSolidLine(
        ctx,
        hit.ghostX,
        hit.ghostY,
        bounceHit.ghostX,
        bounceHit.ghostY,
        '255, 255, 255',
        0.85,
        3.5
      );

      if (bounceHit.hitBall) {
        ctx.beginPath();
        ctx.arc(bounceHit.ghostX, bounceHit.ghostY, BALL_RADIUS, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function cueDefNormOrOne(v: number): number {
  return Number.isFinite(v) ? v : 1;
}