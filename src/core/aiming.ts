import { BALL_FRICTION } from './collisions';
import {
  BALL_RADIUS,
  BALL_RESTITUTION,
  CENTER_Y,
  CUSHION_RESTITUTION,
  HEAD_STRING_X,
  MAX_SHOT_SPEED,
  MIN_SHOT_SPEED,
  SLIDING_DECEL,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from './constants';
import { POCKETS } from './pockets';
import { isValidCuePlacement } from './rack';
import { Ball, Pocket } from './types';

export interface AimCandidate {
  targetId: number;
  pocketId: number | null;
  angle: number;
  power: number;
  spinX: number;
  spinY: number;
  score: number;
  alignment: number;
  kind: 'direct' | 'bank' | 'combo' | 'safety';
}

const ROLL_DRAG = 130; // average slowdown of a rolling ball, px/s^2
const ARRIVAL_SPEED = 250; // object ball speed wanted at the pocket

/** How far (radians) friction drags the object ball off the contact line. */
function throwAngle(cos: number, sin: number): number {
  const ratio = Math.abs(sin) / Math.max(0.05, cos);
  return Math.atan(Math.min(BALL_FRICTION, ratio / (3.5 * (1 + BALL_RESTITUTION))));
}

function rotate(x: number, y: number, a: number): { x: number; y: number } {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: x * c - y * s, y: x * s + y * c };
}

/** Ghost ball position that sends the target along (dirX, dirY) after throw. */
function aimGhost(cue: Ball, target: Ball, dirX: number, dirY: number) {
  let n = { x: dirX, y: dirY };
  for (let i = 0; i < 3; i++) {
    const cx = target.x - n.x * BALL_RADIUS * 2 - cue.x;
    const cy = target.y - n.y * BALL_RADIUS * 2 - cue.y;
    const len = Math.hypot(cx, cy) || 1;
    const cos = (cx * n.x + cy * n.y) / len;
    const sin = (n.x * cy - n.y * cx) / len;
    n = rotate(dirX, dirY, -Math.sign(sin) * throwAngle(cos, sin));
  }
  return { x: target.x - n.x * BALL_RADIUS * 2, y: target.y - n.y * BALL_RADIUS * 2 };
}

/** Power needed so the last ball still reaches the pocket. */
function powerFor(cueDist: number, objectDist: number, alignment: number): number {
  const objSpeed = 1.4 * Math.sqrt(ARRIVAL_SPEED ** 2 + 2 * ROLL_DRAG * objectDist);
  const impact = objSpeed / (0.5 * (1 + BALL_RESTITUTION) * Math.max(0.2, alignment));
  const speed = Math.min(
    Math.sqrt(impact ** 2 + 2 * SLIDING_DECEL * cueDist),
    1.4 * Math.sqrt(impact ** 2 + 2 * ROLL_DRAG * cueDist)
  );
  const t = (speed - MIN_SHOT_SPEED) / (MAX_SHOT_SPEED - MIN_SHOT_SPEED);
  return Math.pow(Math.max(0.03, Math.min(0.9, t)), 1 / 1.35);
}

export function isSegmentClear(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  balls: Ball[],
  ignoreIds: number[],
  clearanceRadius: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1) return true;

  const minClearSq = clearanceRadius * clearanceRadius;
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (b.pocketed || b.sinking || ignoreIds.includes(b.id)) continue;

    const apx = b.x - x1;
    const apy = b.y - y1;
    const t = Math.max(0, Math.min(1, (apx * dx + apy * dy) / lenSq));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    const distSq = (b.x - cx) ** 2 + (b.y - cy) ** 2;
    if (distSq < minClearSq) return false;
  }
  return true;
}

export function isInsideTable(x: number, y: number): boolean {
  return (
    x >= BALL_RADIUS + 1 &&
    x <= TABLE_WIDTH - BALL_RADIUS - 1 &&
    y >= BALL_RADIUS + 1 &&
    y <= TABLE_HEIGHT - BALL_RADIUS - 1
  );
}

export function getPocketEntryPoint(pocket: Pocket): { x: number; y: number } {
  const px = pocket.isCorner
    ? pocket.x === -3
      ? 8
      : TABLE_WIDTH - 8
    : pocket.x;
  const py = pocket.isCorner
    ? pocket.y === -3
      ? 8
      : TABLE_HEIGHT - 8
    : pocket.y < 0
    ? 6
    : TABLE_HEIGHT - 6;
  return { x: px, y: py };
}

export function findDirectPotCandidates(
  cue: Ball,
  legalTargets: Ball[],
  balls: Ball[],
  options: { avoidScratch?: boolean; highAccuracy?: boolean } = {}
): AimCandidate[] {
  const candidates: AimCandidate[] = [];
  const clearRadius = BALL_RADIUS * 1.96;

  for (const target of legalTargets) {
    for (const pocket of POCKETS) {
      const { x: px, y: py } = getPocketEntryPoint(pocket);
      const tpx = px - target.x;
      const tpy = py - target.y;
      const tpDist = Math.hypot(tpx, tpy);
      if (tpDist < 1) continue;

      const dirTPX = tpx / tpDist;
      const dirTPY = tpy / tpDist;

      const { x: ghostX, y: ghostY } = aimGhost(cue, target, dirTPX, dirTPY);
      if (!isInsideTable(ghostX, ghostY)) continue;

      const cgx = ghostX - cue.x;
      const cgy = ghostY - cue.y;
      const cgDist = Math.hypot(cgx, cgy);
      if (cgDist < 1) continue;

      const dirCGX = cgx / cgDist;
      const dirCGY = cgy / cgDist;

      const alignment = dirCGX * dirTPX + dirCGY * dirTPY;
      if (alignment <= 0.16) continue;

      if (!isSegmentClear(cue.x, cue.y, ghostX, ghostY, balls, [0, target.id], clearRadius)) {
        continue;
      }
      if (!isSegmentClear(target.x, target.y, px, py, balls, [0, target.id], clearRadius)) {
        continue;
      }

      let score = alignment * 110 - (cgDist + tpDist) * 0.048;
      if (!pocket.isCorner) {
        const sideAlign = Math.abs(dirTPY);
        if (sideAlign < 0.35) score -= 45;
      }

      const tangentX = -dirTPY;
      const tangentY = dirTPX;
      const deflectSign = dirCGX * tangentX + dirCGY * tangentY >= 0 ? 1 : -1;
      const defX = tangentX * deflectSign;
      const defY = tangentY * deflectSign;

      if (options.avoidScratch) {
        for (const scPocket of POCKETS) {
          const sx = scPocket.x - ghostX;
          const sy = scPocket.y - ghostY;
          const sDist = Math.hypot(sx, sy);
          if (sDist > 1 && sDist < 420) {
            const dotScratch = (sx / sDist) * defX + (sy / sDist) * defY;
            if (dotScratch > 0.94) {
              score -= options.highAccuracy ? 60 : 35;
            }
          }
        }
      }

      const spinY = options.highAccuracy ? (alignment > 0.88 ? 0.15 : -0.1) : 0;

      candidates.push({
        targetId: target.id,
        pocketId: pocket.id,
        angle: Math.atan2(dirCGY, dirCGX),
        power: powerFor(cgDist, tpDist, alignment),
        spinX: 0,
        spinY,
        score,
        alignment,
        kind: 'direct',
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

export function findBankShotCandidates(
  cue: Ball,
  legalTargets: Ball[],
  balls: Ball[]
): AimCandidate[] {
  const candidates: AimCandidate[] = [];
  const clearRadius = BALL_RADIUS * 1.92;
  const minY = BALL_RADIUS;
  const maxY = TABLE_HEIGHT - BALL_RADIUS;
  const minX = BALL_RADIUS;
  const maxX = TABLE_WIDTH - BALL_RADIUS;

  for (const target of legalTargets) {
    for (const pocket of POCKETS) {
      const pt = getPocketEntryPoint(pocket);
      const mirrors = [
        { x: pt.x, y: minY - (pt.y - minY) / CUSHION_RESTITUTION, rail: 'top' as const },
        { x: pt.x, y: maxY + (maxY - pt.y) / CUSHION_RESTITUTION, rail: 'bottom' as const },
        { x: minX - (pt.x - minX) / CUSHION_RESTITUTION, y: pt.y, rail: 'left' as const },
        { x: maxX + (maxX - pt.x) / CUSHION_RESTITUTION, y: pt.y, rail: 'right' as const },
      ];

      for (const mp of mirrors) {
        const tpx = mp.x - target.x;
        const tpy = mp.y - target.y;
        const tpDist = Math.hypot(tpx, tpy);
        if (tpDist < 1) continue;
        const dirTPX = tpx / tpDist;
        const dirTPY = tpy / tpDist;

        const { x: ghostX, y: ghostY } = aimGhost(cue, target, dirTPX, dirTPY);
        if (!isInsideTable(ghostX, ghostY)) continue;

        const cgx = ghostX - cue.x;
        const cgy = ghostY - cue.y;
        const cgDist = Math.hypot(cgx, cgy);
        if (cgDist < 1) continue;
        const dirCGX = cgx / cgDist;
        const dirCGY = cgy / cgDist;
        const align = dirCGX * dirTPX + dirCGY * dirTPY;
        if (align <= 0.35) continue;

        if (!isSegmentClear(cue.x, cue.y, ghostX, ghostY, balls, [0, target.id], clearRadius)) {
          continue;
        }

        // Approximate bounce point on the cushion
        let bx = target.x;
        let by = target.y;
        if (mp.rail === 'top' || mp.rail === 'bottom') {
          const wallY = mp.rail === 'top' ? minY : maxY;
          if (Math.abs(dirTPY) < 0.08) continue;
          const tWall = (wallY - target.y) / dirTPY;
          if (tWall <= 0) continue;
          bx = target.x + dirTPX * tWall;
          by = wallY;
        } else {
          const wallX = mp.rail === 'left' ? minX : maxX;
          if (Math.abs(dirTPX) < 0.08) continue;
          const tWall = (wallX - target.x) / dirTPX;
          if (tWall <= 0) continue;
          bx = wallX;
          by = target.y + dirTPY * tWall;
        }
        if (bx < minX || bx > maxX || by < minY || by > maxY) continue;
        if (!isSegmentClear(target.x, target.y, bx, by, balls, [0, target.id], clearRadius)) {
          continue;
        }
        if (!isSegmentClear(bx, by, pt.x, pt.y, balls, [0, target.id], clearRadius)) {
          continue;
        }

        candidates.push({
          targetId: target.id,
          pocketId: pocket.id,
          angle: Math.atan2(dirCGY, dirCGX),
          power: powerFor(cgDist, tpDist / CUSHION_RESTITUTION ** 2, align),
          spinX: 0,
          spinY: 0,
          score: align * 60 - (cgDist + tpDist) * 0.045,
          alignment: align,
          kind: 'bank',
        });
      }
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

export function findComboCandidates(
  cue: Ball,
  firstTargets: Ball[],
  pocketTargets: Ball[],
  balls: Ball[]
): AimCandidate[] {
  const candidates: AimCandidate[] = [];
  const clearRadius = BALL_RADIUS * 1.92;

  for (const first of firstTargets) {
    for (const second of pocketTargets) {
      if (first.id === second.id) continue;
      for (const pocket of POCKETS) {
        const pt = getPocketEntryPoint(pocket);
        const sdx = pt.x - second.x;
        const sdy = pt.y - second.y;
        const sDist = Math.hypot(sdx, sdy);
        if (sDist < 1) continue;
        const ux2 = sdx / sDist;
        const uy2 = sdy / sDist;

        const { x: ghost2X, y: ghost2Y } = aimGhost(first, second, ux2, uy2);
        if (!isInsideTable(ghost2X, ghost2Y)) continue;

        const fdx = ghost2X - first.x;
        const fdy = ghost2Y - first.y;
        const fDist = Math.hypot(fdx, fdy);
        if (fDist < 1 || fDist > 360) continue;
        const ux1 = fdx / fDist;
        const uy1 = fdy / fDist;

        const align2 = ux1 * ux2 + uy1 * uy2;
        if (align2 < 0.48) continue;

        const { x: ghost1X, y: ghost1Y } = aimGhost(cue, first, ux1, uy1);
        if (!isInsideTable(ghost1X, ghost1Y)) continue;

        const cgx = ghost1X - cue.x;
        const cgy = ghost1Y - cue.y;
        const cgDist = Math.hypot(cgx, cgy);
        if (cgDist < 1) continue;
        const ucx = cgx / cgDist;
        const ucy = cgy / cgDist;

        const align1 = ucx * ux1 + ucy * uy1;
        if (align1 < 0.42) continue;

        const ignore = [0, first.id, second.id];
        if (!isSegmentClear(cue.x, cue.y, ghost1X, ghost1Y, balls, ignore, clearRadius)) continue;
        if (!isSegmentClear(first.x, first.y, ghost2X, ghost2Y, balls, ignore, clearRadius)) continue;
        if (!isSegmentClear(second.x, second.y, pt.x, pt.y, balls, ignore, clearRadius)) continue;

        candidates.push({
          targetId: first.id,
          pocketId: pocket.id,
          angle: Math.atan2(ucy, ucx),
          power: powerFor(cgDist, fDist + sDist, align1 * align2),
          spinX: 0,
          spinY: 0,
          score: align1 * align2 * 85 - (cgDist + fDist + sDist) * 0.035,
          alignment: align1 * align2,
          kind: 'combo',
        });
      }
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

export function findSafetyCandidate(
  cue: Ball,
  legalTargets: Ball[],
  balls: Ball[],
  snookerMode: boolean
): AimCandidate | null {
  const clearRadius = BALL_RADIUS * 1.9;
  const nonTargets = balls.filter(
    (b) => b.id !== 0 && !b.pocketed && !b.sinking && !legalTargets.some((t) => t.id === b.id)
  );

  let best: AimCandidate | null = null;
  for (const target of legalTargets) {
    const dx = target.x - cue.x;
    const dy = target.y - cue.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) continue;
    const clear = isSegmentClear(cue.x, cue.y, target.x, target.y, balls, [0, target.id], clearRadius);

    // Try subtle thin-cut safety or rail tuck
    const baseAngle = Math.atan2(dy, dx);
    const offsets = snookerMode ? [-0.08, 0.08, -0.04, 0.04, 0] : [0, -0.06, 0.06];
    for (const off of offsets) {
      let score = (clear ? 18 : -50) - dist * 0.015;
      if (snookerMode && nonTargets.length > 0 && clear) {
        // Prefer hitting near other balls so cue settles behind cluster
        const ux = Math.cos(baseAngle + off);
        const uy = Math.sin(baseAngle + off);
        const deflectX = -uy;
        const deflectY = ux;
        for (const blk of nonTargets) {
          const bdx = blk.x - target.x;
          const bdy = blk.y - target.y;
          const bLen = Math.hypot(bdx, bdy);
          if (bLen > 20 && bLen < 280) {
            const dot = Math.abs((bdx / bLen) * deflectX + (bdy / bLen) * deflectY);
            if (dot > 0.72) score += 12;
          }
        }
      }
      const cand: AimCandidate = {
        targetId: target.id,
        pocketId: null,
        angle: baseAngle + off,
        power: snookerMode ? 0.27 : 0.33,
        spinX: 0,
        spinY: 0,
        score,
        alignment: 1,
        kind: 'safety',
      };
      if (!best || cand.score > best.score) {
        best = cand;
      }
    }
  }
  return best;
}

export function chooseBotCuePlacement(
  balls: Ball[],
  legalTargets: Ball[],
  kitchenOnly: boolean
): { x: number; y: number } {
  let bestPos: { x: number; y: number } | null = null;
  let bestScore = -Infinity;

  for (const target of legalTargets) {
    for (const pocket of POCKETS) {
      const dx = pocket.x - target.x;
      const dy = pocket.y - target.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;

      for (const distBehind of [130, 200, 90]) {
        const cx = target.x - ux * (BALL_RADIUS * 2 + distBehind);
        const cy = target.y - uy * (BALL_RADIUS * 2 + distBehind);
        if (!isValidCuePlacement(cx, cy, balls, kitchenOnly)) continue;

        const clear = isSegmentClear(
          cx,
          cy,
          target.x,
          target.y,
          balls,
          [0, target.id],
          BALL_RADIUS * 1.9
        );
        const score = (clear ? 100 : 0) - len * 0.05;
        if (score > bestScore) {
          bestScore = score;
          bestPos = { x: cx, y: cy };
        }
      }
    }
  }

  if (bestPos) return bestPos;

  const maxX = kitchenOnly ? HEAD_STRING_X - 4 : TABLE_WIDTH - 40;
  for (let x = maxX; x >= 60; x -= 40) {
    for (let y = 80; y <= TABLE_HEIGHT - 80; y += 40) {
      if (isValidCuePlacement(x, y, balls, kitchenOnly)) {
        return { x, y };
      }
    }
  }
  return { x: HEAD_STRING_X - 30, y: CENTER_Y };
}

/**
 * Finds the single best realistic pocket for a given aim angle, or null if ambiguous / illegal.
 */
export function inferRealisticCalledPocket(
  cue: Ball,
  balls: Ball[],
  aimAngle: number,
  legalTargetIds: number[] | null
): number | null {
  const dx = Math.cos(aimAngle);
  const dy = Math.sin(aimAngle);
  const rSumSq = (BALL_RADIUS * 2) ** 2;

  let bestT = 2000;
  let hitBall: Ball | null = null;

  for (const b of balls) {
    if (b.id === 0 || b.pocketed || b.sinking) continue;
    const ocx = cue.x - b.x;
    const ocy = cue.y - b.y;
    const proj = ocx * dx + ocy * dy;
    const c = ocx * ocx + ocy * ocy - rSumSq;
    const disc = proj * proj - c;
    if (disc < 0) continue;
    const t = -proj - Math.sqrt(disc);
    if (t > 0 && t < bestT) {
      bestT = t;
      hitBall = b;
    }
  }

  if (!hitBall) return null;
  if (legalTargetIds && !legalTargetIds.includes(hitBall.id)) return null;

  const ghostX = cue.x + dx * bestT;
  const ghostY = cue.y + dy * bestT;
  const nx = hitBall.x - ghostX;
  const ny = hitBall.y - ghostY;
  const nLen = Math.hypot(nx, ny) || 1;
  const cos = (nx * dx + ny * dy) / nLen;
  const sin = (nx * dy - ny * dx) / nLen;
  const { x: ux, y: uy } = rotate(nx / nLen, ny / nLen, Math.sign(sin) * throwAngle(cos, sin));

  const matchingPockets: Array<{ id: number; score: number }> = [];
  for (const p of POCKETS) {
    const pt = getPocketEntryPoint(p);
    const px = pt.x - hitBall.x;
    const py = pt.y - hitBall.y;
    const dist = Math.hypot(px, py);
    if (dist < 1) continue;
    const dot = (px / dist) * ux + (py / dist) * uy;
    const clear = isSegmentClear(hitBall.x, hitBall.y, pt.x, pt.y, balls, [0, hitBall.id], BALL_RADIUS * 1.88);
    if (dot > 0.91 && clear) {
      matchingPockets.push({ id: p.id, score: dot - dist * 0.0002 });
    }
  }

  if (matchingPockets.length === 1) {
    return matchingPockets[0].id;
  }
  if (matchingPockets.length > 1) {
    matchingPockets.sort((a, b) => b.score - a.score);
    if (matchingPockets[0].score - matchingPockets[1].score > 0.04) {
      return matchingPockets[0].id;
    }
  }
  return null;
}