import {
  findBankShotCandidates,
  findDirectPotCandidates,
  isSegmentClear,
} from '../core/aiming';
import { BALL_RADIUS, TABLE_HEIGHT, TABLE_WIDTH } from '../core/constants';
import { inspectPrimitiveFouls } from '../core/foulPrimitives';
import { POCKETS } from '../core/pockets';
import { createBall, findSafeCueSpawn, seededRng } from '../core/rack';
import type { Ball, ShotTelemetry } from '../core/types';
import { type ChallengeType, MODES_CONFIG } from './modesConfig';

export type SpinRequirementKind = 'follow' | 'draw' | 'left' | 'right' | 'any_spin';

export interface PositionZone {
  x: number;
  y: number;
  radius: number;
}

export interface ChallengeSpinRule {
  kind: SpinRequirementKind;
  minMagnitude: number;
  label: string;
}

export interface ChallengeDef {
  level: number;
  seed: number;
  type: ChallengeType;
  title: string;
  goalText: string;
  constraintText: string;
  balls: Ball[];
  targetBallIds: number[];
  forbiddenBallIds: number[];
  requiredPots: number;
  allowedShots: number | null;
  noFoulsRequired: boolean;
  bankOnly: boolean;
  streakRequired: number | null;
  targetZone: PositionZone | null;
  spinRule: ChallengeSpinRule | null;
  timeLimitSec: number | null;
  rewardCoins: number;
}

export interface ChallengeRuntimeState {
  shotsTaken: number;
  targetPotsCount: number;
  currentStreak: number;
  bankPotsCount: number;
  spinPotsCount: number;
  foulsCommitted: number;
  lastSpinX: number;
  lastSpinY: number;
  elapsedSec: number;
}

export interface ChallengeShotResult {
  finished: boolean;
  won: boolean;
  foul: boolean;
  failReason: string | null;
  statusMessage: string;
  ballInHand: boolean;
  nextState: ChallengeRuntimeState;
}

export function getUnlockedChallengeTypes(level: number): ChallengeType[] {
  const unlocks = MODES_CONFIG.challenges.unlockLevels;
  return MODES_CONFIG.challenges.typeOrder.filter((t) => level >= unlocks[t]);
}

export function pickChallengeTypeForLevel(level: number, rng: () => number): ChallengeType {
  const unlocked = getUnlockedChallengeTypes(level);
  if (unlocked.length === 0) return 'pocket_n_in_m';
  // Introduce newly unlocked types cleanly on their exact unlock level!
  for (const t of MODES_CONFIG.challenges.typeOrder) {
    if (MODES_CONFIG.challenges.unlockLevels[t] === level) {
      return t;
    }
  }
  const idx = Math.floor(rng() * unlocked.length);
  return unlocked[idx];
}

export function challengeRewardCoins(level: number): number {
  const cfg = MODES_CONFIG.challenges.rewards;
  const effectiveLevel = Math.min(cfg.levelCapForLinear, Math.max(1, Math.floor(level)));
  const raw = cfg.baseCoins + cfg.perLevelCoins * (effectiveLevel - 1);
  return Math.max(cfg.roundTo, Math.round(raw / cfg.roundTo) * cfg.roundTo);
}

function isInsideSafePlayBounds(x: number, y: number, margin: number): boolean {
  if (x < margin || x > TABLE_WIDTH - margin || y < margin || y > TABLE_HEIGHT - margin) {
    return false;
  }
  const pocketClear = MODES_CONFIG.challenges.validation.pocketClearance;
  for (const p of POCKETS) {
    if (Math.hypot(x - p.x, y - p.y) < pocketClear + BALL_RADIUS) {
      return false;
    }
  }
  return true;
}

function overlapsExisting(
  x: number,
  y: number,
  placed: Array<{ x: number; y: number }>,
  minDist: number
): boolean {
  for (const b of placed) {
    if (Math.hypot(x - b.x, y - b.y) < minDist) return true;
  }
  return false;
}

function isBallReachableFromCue(
  cue: Ball,
  target: Ball,
  allBalls: Ball[],
  requireBank: boolean
): boolean {
  const bankCands = findBankShotCandidates(cue, [target], allBalls);
  if (requireBank) {
    return bankCands.length > 0;
  }
  const directCands = findDirectPotCandidates(cue, [target], allBalls, {
    avoidScratch: false,
    highAccuracy: false,
  });
  if (directCands.length > 0 || bankCands.length > 0) return true;
  // Fallback: direct unobstructed hit path toward pocket neighborhood even at steep cut
  return isSegmentClear(cue.x, cue.y, target.x, target.y, allBalls, [0, target.id], BALL_RADIUS * 1.9);
}

export function validateChallengeLayout(challenge: ChallengeDef): {
  valid: boolean;
  reason?: string;
} {
  const v = MODES_CONFIG.challenges.validation;
  const balls = challenge.balls;

  if (!balls || balls.length < 2) {
    return { valid: false, reason: 'Insufficient balls in layout' };
  }

  const cue = balls.find((b) => b.id === 0);
  if (!cue) {
    return { valid: false, reason: 'Missing cue ball' };
  }

  if (challenge.allowedShots !== null && challenge.allowedShots < challenge.requiredPots) {
    return {
      valid: false,
      reason: `allowedShots (${challenge.allowedShots}) < requiredPots (${challenge.requiredPots})`,
    };
  }

  const minCenterDist = BALL_RADIUS * 2 + v.minBallGap;
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (!isInsideSafePlayBounds(a.x, a.y, v.tableMargin)) {
      return { valid: false, reason: `Ball #${a.id} outside safe table bounds or too near pocket` };
    }
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < minCenterDist) {
        return { valid: false, reason: `Ball overlap between #${a.id} and #${b.id}` };
      }
    }
  }

  if (challenge.targetZone) {
    const z = challenge.targetZone;
    const zMargin = z.radius + v.zoneTableMargin;
    if (
      z.x < zMargin ||
      z.x > TABLE_WIDTH - zMargin ||
      z.y < zMargin ||
      z.y > TABLE_HEIGHT - zMargin
    ) {
      return { valid: false, reason: 'Target zone outside table bounds' };
    }
    if (Math.hypot(cue.x - z.x, cue.y - z.y) <= z.radius + BALL_RADIUS * 2) {
      return { valid: false, reason: 'Cue ball starts inside target zone' };
    }
    for (const p of POCKETS) {
      if (Math.hypot(z.x - p.x, z.y - p.y) < z.radius + p.visualRadius) {
        return { valid: false, reason: 'Target zone overlaps pocket' };
      }
    }
  }

  const targetBalls = balls.filter((b) => challenge.targetBallIds.includes(b.id));
  if (targetBalls.length < challenge.requiredPots) {
    return { valid: false, reason: 'Not enough target balls to satisfy requiredPots' };
  }

  for (const target of targetBalls) {
    if (!isBallReachableFromCue(cue, target, balls, challenge.bankOnly)) {
      return {
        valid: false,
        reason: `Target ball #${target.id} is not reachable (${challenge.bankOnly ? 'bank' : 'pot'})`,
      };
    }
  }

  return { valid: true };
}

function pickSpinRule(level: number, rng: () => number): ChallengeSpinRule {
  const sc = MODES_CONFIG.challenges.scaling.spinShot;
  const minMag = Math.min(sc.minSpinMax, sc.minSpinStart + Math.floor(level / 5) * sc.minSpinStep);
  const roundedMin = Math.round(minMag * 100) / 100;
  const kinds: SpinRequirementKind[] = ['follow', 'draw', 'left', 'right'];
  const kind = kinds[Math.floor(rng() * kinds.length)];
  const pct = Math.round(roundedMin * 100);
  const labels: Record<SpinRequirementKind, string> = {
    follow: `Top spin (Follow ≥ ${pct}%)`,
    draw: `Back spin (Draw ≥ ${pct}%)`,
    left: `Left English (≥ ${pct}%)`,
    right: `Right English (≥ ${pct}%)`,
    any_spin: `Any spin (≥ ${pct}%)`,
  };
  return {
    kind,
    minMagnitude: roundedMin,
    label: labels[kind],
  };
}

function buildCandidateBallsForType(
  level: number,
  type: ChallengeType,
  rng: () => number
): {
  balls: Ball[];
  targetBallIds: number[];
  forbiddenBallIds: number[];
  requiredPots: number;
  allowedShots: number | null;
  noFoulsRequired: boolean;
  bankOnly: boolean;
  streakRequired: number | null;
  targetZone: PositionZone | null;
  spinRule: ChallengeSpinRule | null;
  timeLimitSec: number | null;
} {
  const cfg = MODES_CONFIG.challenges;
  const sc = cfg.scaling;
  const v = cfg.validation;
  const minCenterDist = BALL_RADIUS * 2 + v.minBallGap + 6;

  // Determine counts from level formulas
  let targetCount = 2;
  let forbiddenCount = 0;
  let allowedShots: number | null = null;
  let requiredPots = 2;
  let noFoulsRequired = true;
  let bankOnly = false;
  let streakRequired: number | null = null;
  let targetZone: PositionZone | null = null;
  let spinRule: ChallengeSpinRule | null = null;
  let timeLimitSec: number | null = null;

  switch (type) {
    case 'pocket_n_in_m': {
      targetCount = Math.min(
        sc.pocketN.maxBalls,
        sc.pocketN.minBalls + Math.floor((level - 1) / sc.pocketN.levelDivisor)
      );
      const extra =
        level >= sc.pocketN.tightenAfterLevel
          ? sc.pocketN.minExtraShots
          : sc.pocketN.extraShotMarginStart;
      requiredPots = targetCount;
      allowedShots = Math.max(requiredPots, targetCount + extra);
      break;
    }
    case 'bank_only': {
      targetCount = Math.min(
        sc.bankOnly.maxBalls,
        sc.bankOnly.minBalls + Math.floor(Math.max(0, level - cfg.unlockLevels.bank_only) / sc.bankOnly.levelDivisor)
      );
      const extra =
        level >= sc.bankOnly.tightenAfterLevel
          ? sc.bankOnly.minExtraShots
          : sc.bankOnly.extraShotMarginStart;
      requiredPots = targetCount;
      allowedShots = Math.max(requiredPots, targetCount + extra);
      bankOnly = true;
      break;
    }
    case 'no_foul_clear': {
      targetCount = Math.min(
        sc.noFoulClear.maxBalls,
        sc.noFoulClear.minBalls +
          Math.floor(Math.max(0, level - cfg.unlockLevels.no_foul_clear) / sc.noFoulClear.levelDivisor)
      );
      requiredPots = targetCount;
      allowedShots = targetCount + sc.noFoulClear.extraShotMargin;
      noFoulsRequired = true;
      break;
    }
    case 'streak': {
      const targetStreak = Math.min(
        sc.streak.maxTarget,
        sc.streak.minTarget +
          Math.floor(Math.max(0, level - cfg.unlockLevels.streak) / sc.streak.levelDivisor)
      );
      targetCount = targetStreak + sc.streak.extraBufferBalls;
      requiredPots = targetStreak;
      streakRequired = targetStreak;
      allowedShots = targetStreak;
      break;
    }
    case 'position_play': {
      targetCount = Math.min(
        sc.positionPlay.maxBalls,
        sc.positionPlay.minBalls +
          Math.floor(Math.max(0, level - cfg.unlockLevels.position_play) / sc.positionPlay.levelDivisor)
      );
      requiredPots = targetCount;
      allowedShots = targetCount + sc.positionPlay.extraShotMargin;
      const radius = Math.max(
        sc.positionPlay.zoneRadiusMin,
        Math.round(
          sc.positionPlay.zoneRadiusStart -
            Math.max(0, level - cfg.unlockLevels.position_play) * sc.positionPlay.zoneRadiusStep
        )
      );
      const zMargin = radius + v.zoneTableMargin + 10;
      const zx = zMargin + rng() * (TABLE_WIDTH - zMargin * 2);
      const zy = zMargin + rng() * (TABLE_HEIGHT - zMargin * 2);
      targetZone = { x: Math.round(zx), y: Math.round(zy), radius };
      break;
    }
    case 'spin_shot': {
      targetCount = Math.min(
        sc.spinShot.maxBalls,
        sc.spinShot.minBalls +
          Math.floor(Math.max(0, level - cfg.unlockLevels.spin_shot) / sc.spinShot.levelDivisor)
      );
      requiredPots = targetCount;
      allowedShots = targetCount + sc.spinShot.extraShotMargin;
      spinRule = pickSpinRule(level, rng);
      break;
    }
    case 'avoid_forbidden': {
      targetCount = Math.min(
        sc.avoidForbidden.maxTargets,
        sc.avoidForbidden.minTargets +
          Math.floor(
            Math.max(0, level - cfg.unlockLevels.avoid_forbidden) /
              sc.avoidForbidden.targetLevelDivisor
          )
      );
      forbiddenCount = Math.min(
        sc.avoidForbidden.maxForbidden,
        sc.avoidForbidden.minForbidden +
          Math.floor(
            Math.max(0, level - cfg.unlockLevels.avoid_forbidden) /
              sc.avoidForbidden.forbiddenLevelDivisor
          )
      );
      requiredPots = targetCount;
      allowedShots = targetCount + sc.avoidForbidden.extraShotMargin;
      break;
    }
    case 'timed_rack': {
      targetCount = Math.min(
        sc.timedRack.maxBalls,
        sc.timedRack.minBalls +
          Math.floor(Math.max(0, level - cfg.unlockLevels.timed_rack) / sc.timedRack.levelDivisor)
      );
      requiredPots = targetCount;
      allowedShots = null;
      timeLimitSec = Math.max(
        sc.timedRack.minSeconds,
        Math.round(
          sc.timedRack.baseSeconds -
            Math.max(0, level - cfg.unlockLevels.timed_rack) * sc.timedRack.secondsDecayPerLevel
        )
      );
      break;
    }
  }

  const placed: Array<{ x: number; y: number }> = [];

  // Place cue ball away from targetZone if position_play
  let cueX = 180 + rng() * 180;
  let cueY = 120 + rng() * (TABLE_HEIGHT - 240);
  if (targetZone) {
    for (let t = 0; t < 20; t++) {
      const cx = 120 + rng() * (TABLE_WIDTH - 240);
      const cy = 90 + rng() * (TABLE_HEIGHT - 180);
      if (
        isInsideSafePlayBounds(cx, cy, v.tableMargin + 10) &&
        Math.hypot(cx - targetZone.x, cy - targetZone.y) > targetZone.radius + BALL_RADIUS * 3.5
      ) {
        cueX = cx;
        cueY = cy;
        break;
      }
    }
  }
  const cueBall = createBall(0, cueX, cueY, 'cue');
  placed.push({ x: cueX, y: cueY });

  const balls: Ball[] = [cueBall];
  const targetBallIds: number[] = [];
  const forbiddenBallIds: number[] = [];

  const placeSafePoint = (nearPocketBias: boolean): { x: number; y: number } => {
    for (let attempt = 0; attempt < 60; attempt++) {
      let x: number;
      let y: number;
      if (nearPocketBias) {
        const pocket = POCKETS[Math.floor(rng() * POCKETS.length)];
        const angle = rng() * Math.PI * 2;
        const dist = 70 + rng() * 210;
        x = pocket.x + Math.cos(angle) * dist;
        y = pocket.y + Math.sin(angle) * dist;
      } else {
        x = v.tableMargin + 16 + rng() * (TABLE_WIDTH - (v.tableMargin + 16) * 2);
        y = v.tableMargin + 16 + rng() * (TABLE_HEIGHT - (v.tableMargin + 16) * 2);
      }

      if (!isInsideSafePlayBounds(x, y, v.tableMargin + 8)) continue;
      if (Math.hypot(x - cueBall.x, y - cueBall.y) < v.cueMinDist) continue;
      if (overlapsExisting(x, y, placed, minCenterDist)) continue;
      return { x, y };
    }
    const fallback = findSafeCueSpawn(balls, false);
    return { x: fallback.x, y: fallback.y };
  };

  // Solid ball numbers 1..7 for targets, stripe/8 for forbidden
  for (let i = 0; i < targetCount; i++) {
    const id = (i % 7) + 1;
    const pt = placeSafePoint(bankOnly ? false : true);
    const ball = createBall(id, pt.x, pt.y, 'solid');
    placed.push(pt);
    balls.push(ball);
    targetBallIds.push(id);
  }

  for (let i = 0; i < forbiddenCount; i++) {
    const id = i === 0 ? 8 : 8 + i;
    const pt = placeSafePoint(false);
    const ball = createBall(id, pt.x, pt.y, id === 8 ? 'eight' : 'stripe');
    placed.push(pt);
    balls.push(ball);
    forbiddenBallIds.push(id);
  }

  return {
    balls,
    targetBallIds,
    forbiddenBallIds,
    requiredPots,
    allowedShots,
    noFoulsRequired,
    bankOnly,
    streakRequired,
    targetZone,
    spinRule,
    timeLimitSec,
  };
}

function buildFallbackValidChallenge(level: number, type: ChallengeType, rng: () => number): ChallengeDef {
  // Deterministic guaranteed-clean canonical layout if randomized placement hits max attempts
  const sc = MODES_CONFIG.challenges.scaling;
  const rewardCoins = challengeRewardCoins(level);
  const cue = createBall(0, 210, 250, 'cue');
  const balls: Ball[] = [cue];
  const targetBallIds: number[] = [];
  const forbiddenBallIds: number[] = [];

  const canonicalSpots = [
    { x: 640, y: 150 },
    { x: 760, y: 185 },
    { x: 690, y: 335 },
    { x: 830, y: 365 },
    { x: 520, y: 120 },
    { x: 520, y: 380 },
  ];

  let requiredPots = 2;
  let allowedShots: number | null = 4;
  let bankOnly = false;
  let streakRequired: number | null = null;
  let targetZone: PositionZone | null = null;
  let spinRule: ChallengeSpinRule | null = null;
  let timeLimitSec: number | null = null;

  if (type === 'bank_only') {
    requiredPots = 1;
    allowedShots = 4;
    bankOnly = true;
    // Across-side bank setup: cue (210,250), ball at (500, 145) -> bank off top rail to bottom side pocket
    balls.push(createBall(1, 500, 145, 'solid'));
    targetBallIds.push(1);
  } else if (type === 'avoid_forbidden') {
    requiredPots = 2;
    allowedShots = 4;
    balls.push(createBall(1, 650, 150, 'solid'));
    balls.push(createBall(2, 720, 350, 'solid'));
    balls.push(createBall(8, 520, 250, 'eight'));
    targetBallIds.push(1, 2);
    forbiddenBallIds.push(8);
  } else if (type === 'position_play') {
    requiredPots = 1;
    allowedShots = 3;
    const radius = sc.positionPlay.zoneRadiusMin;
    targetZone = { x: 420, y: 340, radius };
    balls.push(createBall(1, 740, 150, 'solid'));
    targetBallIds.push(1);
  } else if (type === 'spin_shot') {
    requiredPots = 1;
    allowedShots = 3;
    spinRule = pickSpinRule(level, rng);
    balls.push(createBall(1, 720, 160, 'solid'));
    targetBallIds.push(1);
  } else if (type === 'streak') {
    requiredPots = 2;
    streakRequired = 2;
    allowedShots = 2;
    for (let i = 0; i < 3; i++) {
      balls.push(createBall(i + 1, canonicalSpots[i].x, canonicalSpots[i].y, 'solid'));
      targetBallIds.push(i + 1);
    }
  } else if (type === 'timed_rack') {
    requiredPots = 3;
    allowedShots = null;
    timeLimitSec = sc.timedRack.minSeconds;
    for (let i = 0; i < 3; i++) {
      balls.push(createBall(i + 1, canonicalSpots[i].x, canonicalSpots[i].y, 'solid'));
      targetBallIds.push(i + 1);
    }
  } else {
    requiredPots = 3;
    allowedShots = 5;
    for (let i = 0; i < 3; i++) {
      balls.push(createBall(i + 1, canonicalSpots[i].x, canonicalSpots[i].y, 'solid'));
      targetBallIds.push(i + 1);
    }
  }

  return buildChallengeDefObject({
    level,
    seed: level,
    type,
    balls,
    targetBallIds,
    forbiddenBallIds,
    requiredPots,
    allowedShots,
    noFoulsRequired: true,
    bankOnly,
    streakRequired,
    targetZone,
    spinRule,
    timeLimitSec,
    rewardCoins,
  });
}

function buildChallengeDefObject(raw: {
  level: number;
  seed: number;
  type: ChallengeType;
  balls: Ball[];
  targetBallIds: number[];
  forbiddenBallIds: number[];
  requiredPots: number;
  allowedShots: number | null;
  noFoulsRequired: boolean;
  bankOnly: boolean;
  streakRequired: number | null;
  targetZone: PositionZone | null;
  spinRule: ChallengeSpinRule | null;
  timeLimitSec: number | null;
  rewardCoins: number;
}): ChallengeDef {
  const title = MODES_CONFIG.challenges.labels[raw.type];
  let goalText = `Pocket ${raw.requiredPots} ball${raw.requiredPots === 1 ? '' : 's'}`;
  let constraintText = raw.allowedShots ? `Max ${raw.allowedShots} shots` : 'No fouls';

  switch (raw.type) {
    case 'pocket_n_in_m':
      goalText = `Pocket ${raw.requiredPots} balls in ${raw.allowedShots} shots`;
      constraintText = `No scratches · ${raw.allowedShots} shots`;
      break;
    case 'bank_only':
      goalText = `Bank pot ${raw.requiredPots} ball${raw.requiredPots === 1 ? '' : 's'}`;
      constraintText = `Cushion before pocket · ${raw.allowedShots} shots`;
      break;
    case 'no_foul_clear':
      goalText = `Clear all ${raw.requiredPots} balls with zero fouls`;
      constraintText = `Must hit ball & cushion or pot · ${raw.allowedShots} shots`;
      break;
    case 'streak':
      goalText = `Sink ${raw.streakRequired} balls in a row without missing`;
      constraintText = 'Any miss or foul fails';
      break;
    case 'position_play':
      goalText = `Pot ${raw.requiredPots} ball${raw.requiredPots === 1 ? '' : 's'} & stop cue in target zone`;
      constraintText = `Zone radius ${raw.targetZone?.radius ?? 45}px · ${raw.allowedShots} shots`;
      break;
    case 'spin_shot':
      goalText = `Pot ${raw.requiredPots} ball${raw.requiredPots === 1 ? '' : 's'} using ${raw.spinRule?.label ?? 'spin'}`;
      constraintText = `${raw.allowedShots} shots · Required English`;
      break;
    case 'avoid_forbidden':
      goalText = `Pocket all ${raw.requiredPots} solids without touching dark ball${raw.forbiddenBallIds.length > 1 ? 's' : ''}`;
      constraintText = `Avoid ${raw.forbiddenBallIds.length} forbidden ball${raw.forbiddenBallIds.length > 1 ? 's' : ''}`;
      break;
    case 'timed_rack':
      goalText = `Clear ${raw.requiredPots} balls within ${raw.timeLimitSec}s`;
      constraintText = `${raw.timeLimitSec}s total clock · No scratches`;
      break;
  }

  return {
    ...raw,
    title,
    goalText,
    constraintText,
  };
}

export function generateChallenge(level: number): ChallengeDef {
  const safeLevel = Math.max(1, Math.floor(level));
  const seed = safeLevel * 7919 + 17;
  const rng = seededRng(seed);
  const type = pickChallengeTypeForLevel(safeLevel, rng);
  const rewardCoins = challengeRewardCoins(safeLevel);
  const maxAttempts = MODES_CONFIG.challenges.validation.maxGenAttempts;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const attemptRng = seededRng(seed + attempt * 101);
    const raw = buildCandidateBallsForType(safeLevel, type, attemptRng);
    const candidate = buildChallengeDefObject({
      level: safeLevel,
      seed,
      type,
      ...raw,
      rewardCoins,
    });
    const validation = validateChallengeLayout(candidate);
    if (validation.valid) {
      return candidate;
    }
  }

  return buildFallbackValidChallenge(safeLevel, type, rng);
}

export function createChallengeInitialRuntime(): ChallengeRuntimeState {
  return {
    shotsTaken: 0,
    targetPotsCount: 0,
    currentStreak: 0,
    bankPotsCount: 0,
    spinPotsCount: 0,
    foulsCommitted: 0,
    lastSpinX: 0,
    lastSpinY: 0,
    elapsedSec: 0,
  };
}

export function isBankPotFromTelemetry(telemetry: ShotTelemetry, ballId: number): boolean {
  let hitCushion = false;
  for (const ev of telemetry.events) {
    if (ev.type === 'cushion_hit' && ev.ballA === ballId) {
      hitCushion = true;
    }
    if (ev.type === 'pocket' && ev.ballA === ballId) {
      return hitCushion;
    }
  }
  return false;
}

export function doesShotMeetSpinRule(
  rule: ChallengeSpinRule | null,
  spinX: number,
  spinY: number
): boolean {
  if (!rule) return true;
  const min = rule.minMagnitude;
  switch (rule.kind) {
    case 'follow':
      return spinY >= min;
    case 'draw':
      return spinY <= -min;
    case 'left':
      return spinX <= -min;
    case 'right':
      return spinX >= min;
    case 'any_spin':
      return Math.hypot(spinX, spinY) >= min;
  }
}

export function evaluateChallengeShot(params: {
  challenge: ChallengeDef;
  runtime: ChallengeRuntimeState;
  balls: Ball[];
  telemetry: ShotTelemetry;
  spinX: number;
  spinY: number;
}): ChallengeShotResult {
  const { challenge, runtime, balls, telemetry, spinX, spinY } = params;
  const primitives = inspectPrimitiveFouls(telemetry);
  const nextShots = runtime.shotsTaken + 1;
  const cue = balls.find((b) => b.id === 0);

  const forbiddenPotted = telemetry.pocketedBallIds.some((id) =>
    challenge.forbiddenBallIds.includes(id)
  );
  const forbiddenFirstHit =
    telemetry.firstContactBallId !== null &&
    challenge.forbiddenBallIds.includes(telemetry.firstContactBallId);

  const targetPotsThisShot = telemetry.pocketedBallIds.filter((id) =>
    challenge.targetBallIds.includes(id)
  );

  // Standard foul checks for challenges
  let foulReason: string | null = null;
  if (primitives.scratch) {
    foulReason = 'Cue ball scratched';
  } else if (primitives.ballOffTable) {
    foulReason = 'Ball left the table';
  } else if (challenge.type === 'no_foul_clear' || challenge.type === 'avoid_forbidden') {
    if (primitives.noContact) {
      foulReason = 'Failed to contact an object ball';
    } else if (
      challenge.type === 'no_foul_clear' &&
      primitives.noCushionAfterContact
    ) {
      foulReason = 'No cushion contacted after hit';
    }
  }

  if (forbiddenPotted || forbiddenFirstHit) {
    const reason = forbiddenPotted
      ? 'Pocketed a forbidden ball'
      : 'Struck a forbidden ball first';
    return {
      finished: true,
      won: false,
      foul: true,
      failReason: reason,
      statusMessage: reason,
      ballInHand: false,
      nextState: {
        ...runtime,
        shotsTaken: nextShots,
        foulsCommitted: runtime.foulsCommitted + 1,
        lastSpinX: spinX,
        lastSpinY: spinY,
      },
    };
  }

  if (foulReason) {
    return {
      finished: true,
      won: false,
      foul: true,
      failReason: foulReason,
      statusMessage: foulReason,
      ballInHand: false,
      nextState: {
        ...runtime,
        shotsTaken: nextShots,
        foulsCommitted: runtime.foulsCommitted + 1,
        currentStreak: 0,
        lastSpinX: spinX,
        lastSpinY: spinY,
      },
    };
  }

  // Bank-only enforcement: every ball potted this shot must be a bank shot
  if (challenge.bankOnly && targetPotsThisShot.length > 0) {
    const nonBankPot = targetPotsThisShot.find(
      (id) => !isBankPotFromTelemetry(telemetry, id)
    );
    if (nonBankPot !== undefined) {
      return {
        finished: true,
        won: false,
        foul: false,
        failReason: `Ball #${nonBankPot} was potted directly without hitting a cushion first`,
        statusMessage: 'Direct pot · Bank required',
        ballInHand: false,
        nextState: {
          ...runtime,
          shotsTaken: nextShots,
          lastSpinX: spinX,
          lastSpinY: spinY,
        },
      };
    }
  }

  // Spin-shot enforcement
  if (challenge.type === 'spin_shot' && targetPotsThisShot.length > 0) {
    if (!doesShotMeetSpinRule(challenge.spinRule, spinX, spinY)) {
      return {
        finished: true,
        won: false,
        foul: false,
        failReason: `Pot lacked required spin (${challenge.spinRule?.label ?? 'spin'})`,
        statusMessage: 'Required spin not applied',
        ballInHand: false,
        nextState: {
          ...runtime,
          shotsTaken: nextShots,
          lastSpinX: spinX,
          lastSpinY: spinY,
        },
      };
    }
  }

  // Streak enforcement
  if (challenge.type === 'streak' && targetPotsThisShot.length === 0) {
    return {
      finished: true,
      won: false,
      foul: false,
      failReason: 'Missed pot — streak ended',
      statusMessage: 'Streak broken',
      ballInHand: false,
      nextState: {
        ...runtime,
        shotsTaken: nextShots,
        currentStreak: 0,
        lastSpinX: spinX,
        lastSpinY: spinY,
      },
    };
  }

  const nextTargetPots =
    runtime.targetPotsCount + targetPotsThisShot.length;
  const nextStreak =
    targetPotsThisShot.length > 0 ? runtime.currentStreak + targetPotsThisShot.length : 0;
  const nextBankPots =
    runtime.bankPotsCount +
    (challenge.bankOnly ? targetPotsThisShot.length : 0);
  const nextSpinPots =
    runtime.spinPotsCount +
    (challenge.type === 'spin_shot' && targetPotsThisShot.length > 0
      ? targetPotsThisShot.length
      : 0);

  const nextState: ChallengeRuntimeState = {
    ...runtime,
    shotsTaken: nextShots,
    targetPotsCount: nextTargetPots,
    currentStreak: nextStreak,
    bankPotsCount: nextBankPots,
    spinPotsCount: nextSpinPots,
    lastSpinX: spinX,
    lastSpinY: spinY,
  };

  const potGoalReached =
    challenge.streakRequired !== null
      ? nextStreak >= challenge.streakRequired
      : nextTargetPots >= challenge.requiredPots;

  if (potGoalReached) {
    if (challenge.type === 'position_play' && challenge.targetZone) {
      const inZone =
        cue &&
        !cue.pocketed &&
        Math.hypot(cue.x - challenge.targetZone.x, cue.y - challenge.targetZone.y) <=
          challenge.targetZone.radius;

      if (!inZone) {
        return {
          finished: true,
          won: false,
          foul: false,
          failReason: 'Balls potted, but cue ball stopped outside the target zone',
          statusMessage: 'Cue outside target zone',
          ballInHand: false,
          nextState,
        };
      }
    }

    return {
      finished: true,
      won: true,
      foul: false,
      failReason: null,
      statusMessage: 'Challenge complete!',
      ballInHand: false,
      nextState,
    };
  }

  if (challenge.allowedShots !== null && nextShots >= challenge.allowedShots) {
    return {
      finished: true,
      won: false,
      foul: false,
      failReason: `Out of shots (${challenge.allowedShots} max)`,
      statusMessage: 'Out of shots',
      ballInHand: false,
      nextState,
    };
  }

  const remainingPots = Math.max(0, challenge.requiredPots - nextTargetPots);
  const shotsLeftText =
    challenge.allowedShots !== null
      ? ` · ${challenge.allowedShots - nextShots} shot${challenge.allowedShots - nextShots === 1 ? '' : 's'} left`
      : '';

  return {
    finished: false,
    won: false,
    foul: false,
    failReason: null,
    statusMessage: `${remainingPots} ball${remainingPots === 1 ? '' : 's'} left${shotsLeftText}`,
    ballInHand: false,
    nextState,
  };
}
