import type { Ball, ShotTelemetry } from '../core/types';

/**
 * Reconstructs the object-ball IDs that were on the table immediately before
 * the shot was struck.
 *
 * Physics mutates the same `Ball` objects to post-shot state (pocketed/sinking)
 * before rules evaluate the turn. Any rule that needs pre-shot table state
 * (legal first contact, shooting for the 8-ball, lowest 9-ball target) must
 * include balls potted on this shot back into the picture.
 */
export function getObjectBallIdsBeforeShot(balls: Ball[], telemetry: ShotTelemetry): number[] {
  const ids = new Set<number>();
  for (const b of balls) {
    if (b.id === 0) continue;
    if (!b.pocketed && !b.sinking) ids.add(b.id);
  }
  for (const id of telemetry.pocketedBallIds) {
    if (id > 0) ids.add(id);
  }
  return Array.from(ids);
}

/** Lowest 1..9 ball that was on the table before the shot (potted balls included). */
export function getLowestNineBallIdBeforeShot(
  balls: Ball[],
  telemetry: ShotTelemetry
): number | null {
  let lowest: number | null = null;
  for (const id of getObjectBallIdsBeforeShot(balls, telemetry)) {
    if (id < 1 || id > 9) continue;
    if (lowest === null || id < lowest) lowest = id;
  }
  return lowest;
}
