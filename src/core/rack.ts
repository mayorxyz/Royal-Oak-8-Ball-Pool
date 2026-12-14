import { createRandomOrientation } from './ballOrientation';
import {
  BALL_RADIUS,
  CENTER_Y,
  FOOT_SPOT_X,
  HEAD_STRING_X,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from './constants';
import { Ball, BallGroup } from './types';

export function seededRng(seed: number): () => number {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function defaultBallGroup(id: number): BallGroup {
  if (id === 0) return 'cue';
  if (id === 8) return 'eight';
  if (id >= 1 && id <= 7) return 'solid';
  return 'stripe';
}

export function createBall(id: number, x: number, y: number, group?: BallGroup): Ball {
  const orientationSeed =
    ((id + 1) * 2654435761) ^ Math.imul(Math.round(x * 13) + 17, 374761393) ^ Math.imul(Math.round(y * 31) + 41, 668265263);
  return {
    id,
    group: group ?? defaultBallGroup(id),
    x,
    y,
    vx: 0,
    vy: 0,
    spinVx: 0,
    spinVy: 0,
    spinZ: 0,
    visualAngle: (id * 0.7) % (Math.PI * 2),
    orientation: createRandomOrientation(orientationSeed),
    pocketed: false,
    sinking: false,
    sinkProgress: 0,
    sinkPocketId: null,
  };
}

export function isValidCuePlacement(
  x: number,
  y: number,
  balls: Ball[],
  kitchenOnly: boolean
): boolean {
  const margin = BALL_RADIUS + 2;
  const maxX = kitchenOnly ? HEAD_STRING_X : TABLE_WIDTH - margin;
  if (x < margin || x > maxX || y < margin || y > TABLE_HEIGHT - margin) {
    return false;
  }

  const minDistSq = (BALL_RADIUS * 2 + 1.5) ** 2;
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (b.id === 0 || b.pocketed || b.sinking) continue;
    const dx = x - b.x;
    const dy = y - b.y;
    if (dx * dx + dy * dy < minDistSq) {
      return false;
    }
  }
  return true;
}

export function findSafeCueSpawn(balls: Ball[], kitchenOnly: boolean): { x: number; y: number } {
  const preferred = [
    { x: HEAD_STRING_X - 30, y: CENTER_Y },
    { x: HEAD_STRING_X - 30, y: CENTER_Y - 60 },
    { x: HEAD_STRING_X - 30, y: CENTER_Y + 60 },
    { x: 140, y: CENTER_Y },
    { x: 180, y: 120 },
    { x: 180, y: 380 },
  ];
  for (const p of preferred) {
    if (isValidCuePlacement(p.x, p.y, balls, kitchenOnly)) return p;
  }

  const maxX = kitchenOnly ? HEAD_STRING_X - 4 : TABLE_WIDTH - 40;
  for (let x = maxX; x >= 40; x -= 20) {
    for (let y = 60; y <= TABLE_HEIGHT - 60; y += 20) {
      if (isValidCuePlacement(x, y, balls, kitchenOnly)) {
        return { x, y };
      }
    }
  }
  return { x: HEAD_STRING_X - 30, y: CENTER_Y };
}

export function findNearestValidCueSpot(
  targetX: number,
  targetY: number,
  balls: Ball[],
  kitchenOnly: boolean
): { x: number; y: number } {
  const margin = BALL_RADIUS + 2;
  const maxX = kitchenOnly ? HEAD_STRING_X : TABLE_WIDTH - margin;
  const cx = Math.max(margin, Math.min(maxX, targetX));
  const cy = Math.max(margin, Math.min(TABLE_HEIGHT - margin, targetY));
  if (isValidCuePlacement(cx, cy, balls, kitchenOnly)) {
    return { x: cx, y: cy };
  }

  const maxSearchRadius = BALL_RADIUS * 8;
  for (let r = 4; r <= maxSearchRadius; r += 4) {
    const steps = Math.max(12, Math.round((2 * Math.PI * r) / 8));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const nx = Math.max(margin, Math.min(maxX, cx + Math.cos(a) * r));
      const ny = Math.max(margin, Math.min(TABLE_HEIGHT - margin, cy + Math.sin(a) * r));
      if (isValidCuePlacement(nx, ny, balls, kitchenOnly)) {
        return { x: nx, y: ny };
      }
    }
  }
  return findSafeCueSpawn(balls, kitchenOnly);
}

export function respotBall(balls: Ball[], ballId: number): void {
  const target = balls.find((b) => b.id === ballId);
  if (!target) return;
  target.pocketed = false;
  target.sinking = false;
  target.sinkProgress = 0;
  target.sinkPocketId = null;
  target.vx = 0;
  target.vy = 0;
  target.spinVx = 0;
  target.spinVy = 0;
  target.spinZ = 0;

  for (let offset = 0; offset < 220; offset += BALL_RADIUS * 2 + 2) {
    const candidateX = FOOT_SPOT_X + offset;
    if (candidateX > TABLE_WIDTH - BALL_RADIUS - 4) break;
    let clear = true;
    for (const b of balls) {
      if (b.id === ballId || b.pocketed || b.sinking) continue;
      if (Math.hypot(b.x - candidateX, b.y - CENTER_Y) < BALL_RADIUS * 2 + 2) {
        clear = false;
        break;
      }
    }
    if (clear) {
      target.x = candidateX;
      target.y = CENTER_Y;
      return;
    }
  }
  target.x = FOOT_SPOT_X;
  target.y = CENTER_Y;
}
