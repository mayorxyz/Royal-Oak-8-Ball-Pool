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

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;

      if (distSq >= minDistSq || distSq === 0) continue;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;

      if (trackFirstCueContact && firstCueContactId === null) {
        if (a.id === 0) firstCueContactId = b.id;
        else if (b.id === 0) firstCueContactId = a.id;
      }

      const overlap = minDist - dist;
      const corrX = nx * (overlap * 0.505);
      const corrY = ny * (overlap * 0.505);
      a.x -= corrX;
      a.y -= corrY;
      b.x += corrX;
      b.y += corrY;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;

      if (velAlongNormal > 0) continue;

      const jImpulse = -(1 + BALL_RESTITUTION) * velAlongNormal * 0.5;
      const impX = jImpulse * nx;
      const impY = jImpulse * ny;

      a.vx -= impX;
      a.vy -= impY;
      b.vx += impX;
      b.vy += impY;

      const tx = -ny;
      const ty = nx;
      if (a.id === 0 && Math.abs(a.spinZ) > 0.05) {
        const throwMag = a.spinZ * Math.abs(velAlongNormal) * 0.045;
        b.vx += tx * throwMag;
        b.vy += ty * throwMag;
        a.spinZ *= 0.65;
      } else if (b.id === 0 && Math.abs(b.spinZ) > 0.05) {
        const throwMag = b.spinZ * Math.abs(velAlongNormal) * 0.045;
        a.vx += tx * throwMag;
        a.vy += ty * throwMag;
        b.spinZ *= 0.65;
      }

      const impactSpeed = Math.abs(velAlongNormal);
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
      if (vn < 0) {
        const restitution = seg.isJaw ? JAW_RESTITUTION : CUSHION_RESTITUTION;
        b.vx -= (1 + restitution) * vn * nx;
        b.vy -= (1 + restitution) * vn * ny;

        if (!seg.isJaw && Math.abs(b.spinZ) > 0.05) {
          const tx = -ny;
          const ty = nx;
          const englishKick = b.spinZ * Math.abs(vn) * 0.16;
          b.vx += tx * englishKick;
          b.vy += ty * englishKick;
          b.spinZ *= 0.72;
        }

        b.spinVx *= 0.6;
        b.spinVy *= 0.6;

        const impactSpeed = Math.abs(vn);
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
  }

  return { events, railHit };
}
