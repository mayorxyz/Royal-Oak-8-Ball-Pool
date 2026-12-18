import { orthonormalizeMat3InPlace, rotateMat3AxisAngleInPlace } from './ballOrientation';
import { resolveBallCollisions, resolveCushionCollisions } from './collisions';
import {
  BALL_RADIUS,
  FIXED_DT,
  LINEAR_DAMPING,
  MAX_SHOT_SPEED,
  MIN_SHOT_SPEED,
  PHYSICS_SUBSTEPS,
  ROLLING_DECEL,
  SLEEP_SPEED,
  SLIDING_DECEL,
  SPIN_Z_DECAY,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from './constants';
import { getEffectivePowerMultiplier, getEffectiveSpinMultiplier } from './cueStats';
import { checkPocketCapture } from './pockets';
import { Ball, PhysicsEvent, ShotInput, ShotTelemetry } from './types';

// spinVx/spinVy = ball surface speed minus travel speed.
// 0 means pure rolling, -velocity means skidding with no spin (stun).

export function strikeCueBall(
  balls: Ball[],
  shot: ShotInput,
  cuePowerBonus = 1,
  cueSpinBonus = 1
): PhysicsEvent | null {
  const cue = balls.find((b) => b.id === 0);
  if (!cue || cue.pocketed || cue.sinking) return null;

  const safePower = Number.isFinite(shot.power) ? shot.power : 0.5;
  const safeAngle = Number.isFinite(shot.angle) ? shot.angle : 0;
  const safeSpinX = Number.isFinite(shot.spinX) ? shot.spinX : 0;
  const safeSpinY = Number.isFinite(shot.spinY) ? shot.spinY : 0;

  const clampedPower = Math.max(0.03, Math.min(1, safePower));
  const curvedPower = Math.pow(clampedPower, 1.35);
  const powerMult = getEffectivePowerMultiplier(cuePowerBonus);
  const spinMult = getEffectiveSpinMultiplier(cueSpinBonus);
  const speed = (MIN_SHOT_SPEED + (MAX_SHOT_SPEED - MIN_SHOT_SPEED) * curvedPower) * powerMult;

  const dirX = Math.cos(safeAngle);
  const dirY = Math.sin(safeAngle);

  cue.vx = dirX * speed;
  cue.vy = dirY * speed;

  // Centre hit starts skidding, high hit adds follow, low hit adds draw
  const slip = speed * (1.25 * safeSpinY * spinMult - 1);
  cue.spinVx = dirX * slip;
  cue.spinVy = dirY * slip;
  cue.spinZ = Math.max(-2.0, Math.min(2.0, safeSpinX * spinMult));

  return {
    type: 'cue_strike',
    speed,
    ballA: 0,
    x: cue.x,
    y: cue.y,
  };
}

/** Cloth friction: skid until the ball rolls, then slow gently. */
function applyClothFriction(b: Ball, dt: number): void {
  const slip = Math.hypot(b.spinVx, b.spinVy);

  if (slip > 0) {
    const step = SLIDING_DECEL * dt;
    if (slip <= 3.5 * step) {
      b.vx += b.spinVx / 3.5;
      b.vy += b.spinVy / 3.5;
      b.spinVx = 0;
      b.spinVy = 0;
    } else {
      const ux = b.spinVx / slip;
      const uy = b.spinVy / slip;
      b.vx += ux * step;
      b.vy += uy * step;
      b.spinVx -= ux * step * 3.5;
      b.spinVy -= uy * step * 3.5;
    }
    return;
  }

  const speed = Math.hypot(b.vx, b.vy);
  if (speed === 0) return;
  const factor =
    Math.max(0, (speed - ROLLING_DECEL * dt) / speed) *
    Math.pow(LINEAR_DAMPING, 1 / PHYSICS_SUBSTEPS);
  b.vx *= factor;
  b.vy *= factor;
}

export function stepPhysicsFrame(
  balls: Ball[],
  telemetry: ShotTelemetry
): { active: boolean; events: PhysicsEvent[] } {
  const frameEvents: PhysicsEvent[] = [];
  const subDt = FIXED_DT / PHYSICS_SUBSTEPS;

  for (let step = 0; step < PHYSICS_SUBSTEPS; step++) {
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (b.pocketed) continue;

      if (b.sinking) {
        const sinkSpeed = Math.hypot(b.vx, b.vy);
        if (sinkSpeed > 1 && b.orientation) {
          const sinkRollAngle = (sinkSpeed * subDt) / BALL_RADIUS;
          rotateMat3AxisAngleInPlace(
            b.orientation,
            -b.vy / sinkSpeed,
            b.vx / sinkSpeed,
            0,
            sinkRollAngle
          );
        }
        b.sinkProgress += subDt * 4.5;
        if (b.sinkProgress >= 1) {
          b.sinkProgress = 1;
          b.pocketed = true;
          b.sinking = false;
          b.vx = 0;
          b.vy = 0;
        }
        continue;
      }

      b.x += b.vx * subDt;
      b.y += b.vy * subDt;

      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 1) {
        b.visualAngle += (speed * subDt) / BALL_RADIUS;
      }

      if (b.orientation) {
        const rollVx = b.vx + b.spinVx;
        const rollVy = b.vy + b.spinVy;
        const rollSpeed = Math.hypot(rollVx, rollVy);
        if (rollSpeed > 1) {
          const rollAngle = (rollSpeed * subDt) / BALL_RADIUS;
          rotateMat3AxisAngleInPlace(
            b.orientation,
            -rollVy / rollSpeed,
            rollVx / rollSpeed,
            0,
            rollAngle
          );
        }
        if (Math.abs(b.spinZ) > 0.005) {
          rotateMat3AxisAngleInPlace(b.orientation, 0, 0, 1, b.spinZ * 18 * subDt);
        }
      }

      applyClothFriction(b, subDt);

      b.spinZ *= Math.pow(SPIN_Z_DECAY, 1 / PHYSICS_SUBSTEPS);
      if (Math.abs(b.spinZ) < 0.005) b.spinZ = 0;
    }

    // A ball hit changes travel speed but not forward spin
    const before = balls.map((b) => ({ vx: b.vx, vy: b.vy }));
    const ballCol = resolveBallCollisions(balls, telemetry.firstContactBallId === null);
    for (let i = 0; i < balls.length; i++) {
      balls[i].spinVx -= balls[i].vx - before[i].vx;
      balls[i].spinVy -= balls[i].vy - before[i].vy;
    }
    if (ballCol.firstCueContactId !== null && telemetry.firstContactBallId === null) {
      telemetry.firstContactBallId = ballCol.firstCueContactId;
    }
    if (ballCol.events.length > 0) {
      frameEvents.push(...ballCol.events);
    }

    const cushCol = resolveCushionCollisions(balls);
    if (cushCol.railHit) {
      telemetry.cushionHitsTotal += 1;
      if (telemetry.firstContactBallId !== null) {
        telemetry.railHitAfterContact = true;
      }
    }
    if (cushCol.events.length > 0) {
      frameEvents.push(...cushCol.events);
    }

    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (b.pocketed || b.sinking) continue;

      const pocket = checkPocketCapture(b.x, b.y);
      if (pocket) {
        const dropSpeed = Math.hypot(b.vx, b.vy);
        b.sinking = true;
        b.sinkProgress = 0;
        b.sinkPocketId = pocket.id;
        b.vx = (pocket.x - b.x) * 4;
        b.vy = (pocket.y - b.y) * 4;
        b.spinVx = 0;
        b.spinVy = 0;
        b.spinZ = 0;

        if (b.id === 0) {
          telemetry.cueScratched = true;
        } else {
          if (!telemetry.pocketedBallIds.includes(b.id)) {
            telemetry.pocketedBallIds.push(b.id);
          }
          telemetry.pocketedBallPockets[b.id] = pocket.id;
        }

        frameEvents.push({
          type: 'pocket',
          speed: Math.max(120, dropSpeed),
          ballA: b.id,
          pocketId: pocket.id,
          x: pocket.x,
          y: pocket.y,
        });
      } else {
        if (b.x < -30 || b.x > TABLE_WIDTH + 30 || b.y < -30 || b.y > TABLE_HEIGHT + 30) {
          telemetry.ballOffTable = true;
          b.x = Math.max(BALL_RADIUS, Math.min(TABLE_WIDTH - BALL_RADIUS, b.x));
          b.y = Math.max(BALL_RADIUS, Math.min(TABLE_HEIGHT - BALL_RADIUS, b.y));
        }
      }
    }
  }

  let anyMoving = false;
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (b.pocketed) continue;
    if (b.sinking) {
      if (b.orientation) orthonormalizeMat3InPlace(b.orientation);
      anyMoving = true;
      continue;
    }
    const speed = Math.hypot(b.vx, b.vy);
    const spinLeft = Math.hypot(b.spinVx, b.spinVy);
    if (speed > SLEEP_SPEED || spinLeft > 15) {
      if (b.orientation) orthonormalizeMat3InPlace(b.orientation);
      anyMoving = true;
    } else {
      b.vx = 0;
      b.vy = 0;
      b.spinVx = 0;
      b.spinVy = 0;
      b.spinZ = 0;
    }
  }

  telemetry.events.push(...frameEvents);
  return { active: anyMoving, events: frameEvents };
}

export function createEmptyTelemetry(): ShotTelemetry {
  return {
    firstContactBallId: null,
    pocketedBallIds: [],
    pocketedBallPockets: {},
    cueScratched: false,
    railHitAfterContact: false,
    cushionHitsTotal: 0,
    ballOffTable: false,
    events: [],
  };
}