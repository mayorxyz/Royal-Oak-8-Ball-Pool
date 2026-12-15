import {
  BALL_RADIUS,
  BALL_RESTITUTION,
  CUSHION_RESTITUTION,
  JAW_RESTITUTION,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from './constants';
import { CUSHION_SEGMENTS } from './pockets';
import { Ball, PhysicsEvent } from './types';

// Tuning values (move to constants.ts once they feel right)
const SIDE_SPIN_SPEED = 100; // surface speed represented by spinZ = 1
export const BALL_FRICTION = 0.06; // ball-to-ball, controls throw
const CUSHION_FRICTION = 0.2; // rail grip, controls english
const CUSHION_SPEED_LOSS = 0.12; // extra bounce lost on hard hits
const HARD_HIT_SPEED = 2600; // matches MAX_SHOT_SPEED
const MAX_REWIND = 1 / 120; // seconds

const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

/** Seconds since two overlapping balls first touched (0 if unreliable). */
function timeSinceContact(a: Ball, b: Ball, minDistSq: number): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const speedSq = rvx * rvx + rvy * rvy;
  if (speedSq < 1e-6) return 0;

  const dot = dx * rvx + dy * rvy;
  const c = dx * dx + dy * dy - minDistSq;
  const disc = Math.max(0, dot * dot - speedSq * c);
  const t = (dot + Math.sqrt(disc)) / speedSq;
  return Number.isFinite(t) && t > 0 && t <= MAX_REWIND ? t : 0;
}

export function resolveBallCollisions(
  balls: Ball[],
  trackFirstCueContact: boolean
): { events: PhysicsEvent[]; firstCueContactId: number | null } {
  const events: PhysicsEvent[] = [];
  let firstCueContactId: number | null = null;
  const minDist = BALL_RADIUS * 2;
  const minDistSq = minDist * minDist;

  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (a.pocketed || a.sinking) continue;

    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      if (b.pocketed || b.sinking) continue;

      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDistSq || distSq === 0) continue;

      if (trackFirstCueContact && firstCueContactId === null) {
        if (a.id === 0) firstCueContactId = b.id;
        else if (b.id === 0) firstCueContactId = a.id;
      }

      // Step back to the true contact point so cut angles are accurate
      const rewind = timeSinceContact(a, b, minDistSq);
      a.x -= a.vx * rewind;
      a.y -= a.vy * rewind;
      b.x -= b.vx * rewind;
      b.y -= b.vy * rewind;

      dx = b.x - a.x;
      dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (!Number.isFinite(dist) || dist < 1e-6) {
        a.x -= BALL_RADIUS * 0.5;
        b.x += BALL_RADIUS * 0.5;
        continue;
      }
      const nx = dx / dist;
      const ny = dy / dist;
      const tx = -ny;
      const ty = nx;

      const velAlongNormal = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      let impactSpeed = 0;

      if (velAlongNormal < 0) {
        impactSpeed = -velAlongNormal;
        const jn = (1 + BALL_RESTITUTION) * impactSpeed * 0.5;
        a.vx -= jn * nx;
        a.vy -= jn * ny;
        b.vx += jn * nx;
        b.vy += jn * ny;

        // Friction: cut-induced and spin-induced throw, plus spin transfer
        const slip =
          (b.vx - a.vx) * tx +
          (b.vy - a.vy) * ty -
          (a.spinZ + b.spinZ) * SIDE_SPIN_SPEED;
        const jt = clamp(-slip / 7, BALL_FRICTION * jn);
        a.vx -= jt * tx;
        a.vy -= jt * ty;
        b.vx += jt * tx;
        b.vy += jt * ty;

        const spinChange = (2.5 * jt) / SIDE_SPIN_SPEED;
        a.spinZ -= spinChange;
        b.spinZ -= spinChange;
      }

      // Replay the rewound time with the new velocities
      a.x += a.vx * rewind;
      a.y += a.vy * rewind;
      b.x += b.vx * rewind;
      b.y += b.vy * rewind;

      // Separate any remaining overlap
      const sx = b.x - a.x;
      const sy = b.y - a.y;
      const sep = Math.sqrt(sx * sx + sy * sy);
      if (sep > 0 && sep < minDist) {
        const push = ((minDist - sep) * 0.505) / sep;
        a.x -= sx * push;
        a.y -= sy * push;
        b.x += sx * push;
        b.y += sy * push;
      }

      if (impactSpeed > 18) {
        events.push({
          type: 'ball_hit',
          speed: impactSpeed,
          ballA: a.id,
          ballB: b.id,
          x: (a.x + b.x) * 0.5,
          y: (a.y + b.y) * 0.5,
        });
      }
    }
  }

  return { events, firstCueContactId };
}

export function resolveCushionCollisions(
  balls: Ball[]
): { events: PhysicsEvent[]; railHit: boolean } {
  const events: PhysicsEvent[] = [];
  let railHit = false;

  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (b.pocketed || b.sinking) continue;

    if (b.x < -30 || b.x > TABLE_WIDTH + 30 || b.y < -30 || b.y > TABLE_HEIGHT + 30) {
      continue;
    }

    for (let s = 0; s < CUSHION_SEGMENTS.length; s++) {
      const seg = CUSHION_SEGMENTS[s];
      const abx = seg.x2 - seg.x1;
      const aby = seg.y2 - seg.y1;
      const abLenSq = abx * abx + aby * aby;
      if (abLenSq === 0) continue;

      const apx = b.x - seg.x1;
      const apy = b.y - seg.y1;
      const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / abLenSq));

      const closestX = seg.x1 + t * abx;
      const closestY = seg.y1 + t * aby;

      const diffX = b.x - closestX;
      const diffY = b.y - closestY;
      const distSq = diffX * diffX + diffY * diffY;
      if (distSq >= BALL_RADIUS * BALL_RADIUS) continue;

      const dist = Math.sqrt(distSq);
      const nx = dist > 0.0001 ? diffX / dist : seg.nx;
      const ny = dist > 0.0001 ? diffY / dist : seg.ny;
      if (nx * seg.nx + ny * seg.ny < -0.2) continue;

      const overlap = BALL_RADIUS - dist;
      b.x += nx * (overlap + 0.05);
      b.y += ny * (overlap + 0.05);

      const vn = b.vx * nx + b.vy * ny;
      if (vn >= 0) continue;

      const impactSpeed = -vn;
      const base = seg.isJaw ? JAW_RESTITUTION : CUSHION_RESTITUTION;
      const restitution =
        base - CUSHION_SPEED_LOSS * Math.min(1, impactSpeed / HARD_HIT_SPEED);
      const jn = (1 + restitution) * impactSpeed;
      b.vx += jn * nx;
      b.vy += jn * ny;

      if (!seg.isJaw) {
        const tx = -ny;
        const ty = nx;
        const slip = b.vx * tx + b.vy * ty - b.spinZ * SIDE_SPIN_SPEED;
        const jt = clamp((-slip * 2) / 7, CUSHION_FRICTION * jn);
        b.vx += jt * tx;
        b.vy += jt * ty;
        b.spinZ -= (2.5 * jt) / SIDE_SPIN_SPEED;
      }

      b.spinVx *= 0.6;
      b.spinVy *= 0.6;

      if (impactSpeed > 16) {
        railHit = true;
        events.push({
          type: 'cushion_hit',
          speed: impactSpeed,
          ballA: b.id,
          x: closestX,
          y: closestY,
        });
      }
    }
  }

  return { events, railHit };
}