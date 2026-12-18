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
  slotIndex: number;
  seed: number;
  type: ChallengeType;
  title: string;
  goalText: string;
  constraintText: string;
  balls: Ball[];
  targetBallIds: number[];
  forbiddenBallIds: number[];
  orderedBallIds: number[];
  targetPocketId: number | null;
  targetPocketLabel: string | null;
  trickFormationName: string | null;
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
  orderedIndex: number;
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
  // Introduce newly unlocked types cleanly on their exact unlock level
  for (const t of MODES_CONFIG.challenges.typeOrder) {
    if (MODES_CONFIG.challenges.unlockLevels[t] === level) {
      return t;
    }
  }
  const idx = Math.floor(rng() * unlocked.length);
  return unlocked[idx];
}

/**
 * Pool of varied challenge types offered across the multi-challenge board.
 * Even at Level 1, players can choose from several distinct rule styles
 * while higher levels expand the pool and scale difficulty smoothly.
 */
function getBoardTypePoolForLevel(level: number): ChallengeType[] {
  const coreEarly: ChallengeType[] = [
    'pocket_n_in_m',
    'ordered_pot',
    'target_pocket',
    'bank_only',
    'trick_layout',
    'avoid_forbidden',
    'timed_rack',
  ];
  const unlocked = getUnlockedChallengeTypes(level);
  const merged = new Set<ChallengeType>([...coreEarly, ...unlocked]);
  if (level >= 4) merged.add('no_foul_clear');
  if (level >= 6) merged.add('streak');
  if (level >= 8) merged.add('position_play');
  if (level >= 10) merged.add('spin_shot');
  return Array.from(merged);
}

export function challengeRewardCoins(level: number, slotIndex = 0): number {
  const cfg = MODES_CONFIG.challenges.rewards;
  const effectiveLevel = Math.min(cfg.levelCapForLinear, Math.max(1, Math.floor(level)));
  const slotBonus = slotIndex > 0 ? slotIndex * 5 : 0;
  const raw = cfg.baseCoins + cfg.perLevelCoins * (effectiveLevel - 1) + slotBonus;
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

function canPotTargetIntoSpecificPocket(
  cue: Ball,
  target: Ball,
  pocketId: number,
  allBalls: Ball[]
): boolean {
  const pocket = POCKETS[pocketId];
  if (!pocket) return false;
  const dxP = pocket.x - target.x;
  const dyP = pocket.y - target.y;
  const distP = Math.hypot(dxP, dyP);
  if (distP < BALL_RADIUS * 2) return false;

  // Ghost ball position behind target along pocket line
  const ux = dxP / distP;
  const uy = dyP / distP;
  const ghostX = target.x - ux * (BALL_RADIUS * 2);
  const ghostY = target.y - uy * (BALL_RADIUS * 2);

  if (
    ghostX < BALL_RADIUS * 1.1 ||
    ghostX > TABLE_WIDTH - BALL_RADIUS * 1.1 ||
    ghostY < BALL_RADIUS * 1.1 ||
    ghostY > TABLE_HEIGHT - BALL_RADIUS * 1.1
  ) {
    return false;
  }

  const dxC = ghostX - cue.x;
  const dyC = ghostY - cue.y;
  const distC = Math.hypot(dxC, dyC);
  if (distC < BALL_RADIUS * 1.5) return false;

  // Ensure cut angle is comfortably playable (cos(cutAngle) > 0.34 => cut < ~70 deg)
  const dot = (dxC / distC) * ux + (dyC / distC) * uy;
  if (dot < 0.34) return false;

  const cueClear = isSegmentClear(
    cue.x,
    cue.y,
    ghostX,
    ghostY,
    allBalls,
    [0, target.id],
    BALL_RADIUS * 1.95
  );
  const targetClear = isSegmentClear(
    target.x,
    target.y,
    pocket.x,
    pocket.y,
    allBalls,
    [0, target.id],
    BALL_RADIUS * 1.9
  );
  return cueClear && targetClear;
}

function isBallReachableFromCue(
  cue: Ball,
  target: Ball,
  allBalls: Ball[],
  requireBank: boolean,
  targetPocketId: number | null = null
): boolean {
  if (targetPocketId !== null) {
    return canPotTargetIntoSpecificPocket(cue, target, targetPocketId, allBalls);
  }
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

  if (challenge.type === 'ordered_pot') {
    if (challenge.orderedBallIds.length < challenge.requiredPots) {
      return { valid: false, reason: 'Not enough ordered balls for sequence' };
    }
    const firstId = challenge.orderedBallIds[0];
    const firstBall = balls.find((b) => b.id === firstId);
    if (!firstBall || !isBallReachableFromCue(cue, firstBall, balls, false, null)) {
      return { valid: false, reason: `First ordered ball #${firstId} is blocked` };
    }
    for (const target of targetBalls) {
      const hasPocket = POCKETS.some((p) =>
        isSegmentClear(target.x, target.y, p.x, p.y, balls, [0, target.id], BALL_RADIUS * 1.85)
      );
      if (!hasPocket) {
        return { valid: false, reason: `Ordered ball #${target.id} has no clear pocket lane` };
      }
    }
    return { valid: true };
  }

  if (challenge.type === 'target_pocket') {
    if (challenge.targetPocketId === null || !POCKETS[challenge.targetPocketId]) {
      return { valid: false, reason: 'Missing target pocket id' };
    }
    const playableFirst = targetBalls.some((t) =>
      canPotTargetIntoSpecificPocket(cue, t, challenge.targetPocketId!, balls)
    );
    if (!playableFirst) {
      return { valid: false, reason: 'No target ball has a clean opening shot to target pocket' };
    }
    // Every remaining target must have an unobstructed lane to the target pocket once opened
    const pocket = POCKETS[challenge.targetPocketId];
    for (const target of targetBalls) {
      const clearToPocket = isSegmentClear(
        target.x,
        target.y,
        pocket.x,
        pocket.y,
        balls,
        [0, ...challenge.targetBallIds],
        BALL_RADIUS * 1.85
      );
      if (!clearToPocket) {
        return { valid: false, reason: `Target #${target.id} blocked from target pocket` };
      }
    }
    return { valid: true };
  }

  if (challenge.type === 'trick_layout') {
    const anyOpeningShot = targetBalls.some((t) =>
      isBallReachableFromCue(cue, t, balls, false, null)
    );
    if (!anyOpeningShot) {
      return { valid: false, reason: 'Trick layout has no reachable opening target ball' };
    }
    for (const target of targetBalls) {
      const hasLane = POCKETS.some((p) =>
        isSegmentClear(
          target.x,
          target.y,
          p.x,
          p.y,
          balls,
          [0, ...challenge.targetBallIds],
          BALL_RADIUS * 1.8
        )
      );
      if (!hasLane) {
        return { valid: false, reason: `Trick target #${target.id} trapped by hazards` };
      }
    }
    return { valid: true };
  }

  for (const target of targetBalls) {
    if (!isBallReachableFromCue(cue, target, balls, challenge.bankOnly, null)) {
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

interface CandidateRaw {
  balls: Ball[];
  targetBallIds: number[];
  forbiddenBallIds: number[];
  orderedBallIds: number[];
  targetPocketId: number | null;
  targetPocketLabel: string | null;
  trickFormationName: string | null;
  requiredPots: number;
  allowedShots: number | null;
  noFoulsRequired: boolean;
  bankOnly: boolean;
  streakRequired: number | null;
  targetZone: PositionZone | null;
  spinRule: ChallengeSpinRule | null;
  timeLimitSec: number | null;
}

const TRICK_FORMATIONS = [
  'Pocket Funnel',
  'Rail Gate',
  'Diamond Bridge',
  'Corridor Split',
  'Corner Arch',
] as const;

function buildTrickFormationCandidate(
  level: number,
  rng: () => number,
  targetCount: number,
  hazardCount: number,
  allowedShots: number
): CandidateRaw {
  const v = MODES_CONFIG.challenges.validation;
  const minCenterDist = BALL_RADIUS * 2 + v.minBallGap + 8;
  const formation = TRICK_FORMATIONS[Math.floor(rng() * TRICK_FORMATIONS.length)];

  // Choose an anchor side so every formation feels varied across seeds
  const mirrorX = rng() < 0.5;
  const mirrorY = rng() < 0.5;
  const tx = (x: number) => (mirrorX ? TABLE_WIDTH - x : x);
  const ty = (y: number) => (mirrorY ? TABLE_HEIGHT - y : y);

  const cueX = tx(185 + rng() * 95);
  const cueY = ty(220 + (rng() - 0.5) * 90);
  const cueBall = createBall(0, cueX, cueY, 'cue');
  const balls: Ball[] = [cueBall];
  const placed: Array<{ x: number; y: number }> = [{ x: cueX, y: cueY }];
  const targetBallIds: number[] = [];
  const forbiddenBallIds: number[] = [];

  const jitter = () => (rng() - 0.5) * 26;

  // Build geometric candidate anchors for targets & guard hazards
  let targetAnchors: Array<{ x: number; y: number }> = [];
  let hazardAnchors: Array<{ x: number; y: number }> = [];

  if (formation === 'Pocket Funnel') {
    targetAnchors = [
      { x: tx(720 + jitter()), y: ty(130 + jitter()) },
      { x: tx(835 + jitter()), y: ty(115 + jitter()) },
      { x: tx(735 + jitter()), y: ty(365 + jitter()) },
      { x: tx(845 + jitter()), y: ty(385 + jitter()) },
      { x: tx(560 + jitter()), y: ty(125 + jitter()) },
    ];
    hazardAnchors = [
      { x: tx(600 + jitter()), y: ty(250 + jitter()) },
      { x: tx(760 + jitter()), y: ty(250 + jitter()) },
      { x: tx(450 + jitter()), y: ty(345 + jitter()) },
    ];
  } else if (formation === 'Rail Gate') {
    targetAnchors = [
      { x: tx(505 + jitter()), y: ty(118 + jitter()) },
      { x: tx(785 + jitter()), y: ty(145 + jitter()) },
      { x: tx(515 + jitter()), y: ty(382 + jitter()) },
      { x: tx(800 + jitter()), y: ty(355 + jitter()) },
      { x: tx(650 + jitter()), y: ty(130 + jitter()) },
    ];
    hazardAnchors = [
      { x: tx(425 + jitter()), y: ty(210 + jitter()) },
      { x: tx(425 + jitter()), y: ty(295 + jitter()) },
      { x: tx(680 + jitter()), y: ty(255 + jitter()) },
    ];
  } else if (formation === 'Diamond Bridge') {
    const cx = 640 + (rng() - 0.5) * 40;
    const cy = 250 + (rng() - 0.5) * 35;
    targetAnchors = [
      { x: tx(cx), y: ty(cy - 115) },
      { x: tx(cx + 125), y: ty(cy - 65) },
      { x: tx(cx), y: ty(cy + 115) },
      { x: tx(cx + 125), y: ty(cy + 65) },
      { x: tx(cx - 115), y: ty(cy - 95) },
    ];
    hazardAnchors = [
      { x: tx(cx + 10), y: ty(cy) },
      { x: tx(cx - 110), y: ty(cy + 60) },
      { x: tx(cx + 185), y: ty(cy) },
    ];
  } else if (formation === 'Corridor Split') {
    targetAnchors = [
      { x: tx(610 + jitter()), y: ty(145 + jitter()) },
      { x: tx(780 + jitter()), y: ty(155 + jitter()) },
      { x: tx(620 + jitter()), y: ty(355 + jitter()) },
      { x: tx(790 + jitter()), y: ty(345 + jitter()) },
      { x: tx(475 + jitter()), y: ty(135 + jitter()) },
    ];
    hazardAnchors = [
      { x: tx(520 + jitter()), y: ty(250 + jitter()) },
      { x: tx(700 + jitter()), y: ty(250 + jitter()) },
      { x: tx(855 + jitter()), y: ty(250 + jitter()) },
    ];
  } else {
    // Corner Arch
    targetAnchors = [
      { x: tx(690 + jitter()), y: ty(130 + jitter()) },
      { x: tx(815 + jitter()), y: ty(195 + jitter()) },
      { x: tx(670 + jitter()), y: ty(370 + jitter()) },
      { x: tx(815 + jitter()), y: ty(315 + jitter()) },
      { x: tx(530 + jitter()), y: ty(120 + jitter()) },
    ];
    hazardAnchors = [
      { x: tx(565 + jitter()), y: ty(235 + jitter()) },
      { x: tx(680 + jitter()), y: ty(265 + jitter()) },
      { x: tx(430 + jitter()), y: ty(320 + jitter()) },
    ];
  }

  for (let i = 0; i < targetCount; i++) {
    const id = (i % 7) + 1;
    const anchor = targetAnchors[i % targetAnchors.length];
    const ok =
      isInsideSafePlayBounds(anchor.x, anchor.y, v.tableMargin + 8) &&
      Math.hypot(anchor.x - cueBall.x, anchor.y - cueBall.y) >= v.cueMinDist &&
      !overlapsExisting(anchor.x, anchor.y, placed, minCenterDist);
    const pt = ok ? anchor : findSafeCueSpawn(balls, false);
    balls.push(createBall(id, pt.x, pt.y, 'solid'));
    placed.push(pt);
    targetBallIds.push(id);
  }

  for (let i = 0; i < hazardCount; i++) {
    const id = i === 0 ? 8 : 8 + i;
    const anchor = hazardAnchors[i % hazardAnchors.length];
    const ok =
      isInsideSafePlayBounds(anchor.x, anchor.y, v.tableMargin + 8) &&
      Math.hypot(anchor.x - cueBall.x, anchor.y - cueBall.y) >= v.cueMinDist &&
      !overlapsExisting(anchor.x, anchor.y, placed, minCenterDist);
    const pt = ok ? anchor : findSafeCueSpawn(balls, false);
    balls.push(createBall(id, pt.x, pt.y, id === 8 ? 'eight' : 'stripe'));
    placed.push(pt);
    forbiddenBallIds.push(id);
  }

  return {
    balls,
    targetBallIds,
    forbiddenBallIds,
    orderedBallIds: [],
    targetPocketId: null,
    targetPocketLabel: null,
    trickFormationName: `${formation} (Tier ${Math.max(1, Math.ceil(level / 5))})`,
    requiredPots: targetCount,
    allowedShots,
    noFoulsRequired: true,
    bankOnly: false,
    streakRequired: null,
    targetZone: null,
    spinRule: null,
    timeLimitSec: null,
  };
}

function buildCandidateBallsForType(
  level: number,
  type: ChallengeType,
  rng: () => number
): CandidateRaw {
  const cfg = MODES_CONFIG.challenges;
  const sc = cfg.scaling;
  const v = cfg.validation;
  const minCenterDist = BALL_RADIUS * 2 + v.minBallGap + 6;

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
  let targetPocketId: number | null = null;
  let targetPocketLabel: string | null = null;
  let orderedBallIds: number[] = [];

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
    case 'ordered_pot': {
      targetCount = Math.min(
        sc.orderedPot.maxBalls,
        sc.orderedPot.minBalls + Math.floor(Math.max(0, level - 1) / sc.orderedPot.levelDivisor)
      );
      const extra =
        level >= sc.orderedPot.tightenAfterLevel
          ? sc.orderedPot.minExtraShots
          : sc.orderedPot.extraShotMarginStart;
      requiredPots = targetCount;
      allowedShots = Math.max(requiredPots, targetCount + extra);
      break;
    }
    case 'bank_only': {
      targetCount = Math.min(
        sc.bankOnly.maxBalls,
        sc.bankOnly.minBalls +
          Math.floor(Math.max(0, level - cfg.unlockLevels.bank_only) / sc.bankOnly.levelDivisor)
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
    case 'target_pocket': {
      targetCount = Math.min(
        sc.targetPocket.maxBalls,
        sc.targetPocket.minBalls + Math.floor(Math.max(0, level - 1) / sc.targetPocket.levelDivisor)
      );
      const extra =
        level >= sc.targetPocket.tightenAfterLevel
          ? sc.targetPocket.minExtraShots
          : sc.targetPocket.extraShotMarginStart;
      requiredPots = targetCount;
      allowedShots = Math.max(requiredPots, targetCount + extra);
      const chosenPocket = POCKETS[Math.floor(rng() * POCKETS.length)];
      targetPocketId = chosenPocket.id;
      targetPocketLabel = chosenPocket.name;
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
    case 'trick_layout': {
      const tCount = Math.min(
        sc.trickLayout.maxTargets,
        sc.trickLayout.minTargets + Math.floor(Math.max(0, level - 1) / sc.trickLayout.targetLevelDivisor)
      );
      const hCount = Math.min(
        sc.trickLayout.maxHazards,
        sc.trickLayout.minHazards + Math.floor(Math.max(0, level - 1) / sc.trickLayout.hazardLevelDivisor)
      );
      const extra =
        level >= sc.trickLayout.tightenAfterLevel
          ? sc.trickLayout.minExtraShots
          : sc.trickLayout.extraShotMarginStart;
      return buildTrickFormationCandidate(level, rng, tCount, hCount, tCount + extra);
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

  // Place cue ball away from targetZone or opposite the target pocket
  let cueX = 180 + rng() * 180;
  let cueY = 120 + rng() * (TABLE_HEIGHT - 240);

  if (type === 'target_pocket' && targetPocketId !== null) {
    const pocket = POCKETS[targetPocketId];
    // Position cue on the opposite half of the table for natural cut angles into the target pocket
    const oppositeX = pocket.x > TABLE_WIDTH * 0.5 ? 210 : TABLE_WIDTH - 210;
    const oppositeY = pocket.y > TABLE_HEIGHT * 0.5 ? 165 : TABLE_HEIGHT - 165;
    cueX = Math.max(85, Math.min(TABLE_WIDTH - 85, oppositeX + (rng() - 0.5) * 140));
    cueY = Math.max(85, Math.min(TABLE_HEIGHT - 85, oppositeY + (rng() - 0.5) * 110));
  } else if (targetZone) {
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

  const placeSafePoint = (nearPocketBias: boolean, preferredPocketId: number | null = null): { x: number; y: number } => {
    for (let attempt = 0; attempt < 60; attempt++) {
      let x: number;
      let y: number;
      if (preferredPocketId !== null && POCKETS[preferredPocketId]) {
        const pocket = POCKETS[preferredPocketId];
        // Place ball along the approach fan between cue and target pocket
        const baseAngle = Math.atan2(cueBall.y - pocket.y, cueBall.x - pocket.x);
        const angle = baseAngle + (rng() - 0.5) * 0.9;
        const dist = 85 + rng() * 240;
        x = pocket.x + Math.cos(angle) * dist;
        y = pocket.y + Math.sin(angle) * dist;
      } else if (nearPocketBias) {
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
    const pt = placeSafePoint(bankOnly ? false : true, targetPocketId);
    const ball = createBall(id, pt.x, pt.y, 'solid');
    placed.push(pt);
    balls.push(ball);
    targetBallIds.push(id);
  }

  if (type === 'ordered_pot') {
    orderedBallIds = [...targetBallIds];
  }

  for (let i = 0; i < forbiddenCount; i++) {
    const id = i === 0 ? 8 : 8 + i;
    const pt = placeSafePoint(false, null);
    const ball = createBall(id, pt.x, pt.y, id === 8 ? 'eight' : 'stripe');
    placed.push(pt);
    balls.push(ball);
    forbiddenBallIds.push(id);
  }

  return {
    balls,
    targetBallIds,
    forbiddenBallIds,
    orderedBallIds,
    targetPocketId,
    targetPocketLabel,
    trickFormationName: null,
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

function buildFallbackValidChallenge(
  level: number,
  slotIndex: number,
  type: ChallengeType,
  rng: () => number
): ChallengeDef {
  // Deterministic guaranteed-clean canonical layout if randomized placement hits max attempts
  const sc = MODES_CONFIG.challenges.scaling;
  const rewardCoins = challengeRewardCoins(level, slotIndex);
  const cue = createBall(0, 210, 250, 'cue');
  const balls: Ball[] = [cue];
  const targetBallIds: number[] = [];
  const forbiddenBallIds: number[] = [];
  let orderedBallIds: number[] = [];
  let targetPocketId: number | null = null;
  let targetPocketLabel: string | null = null;
  let trickFormationName: string | null = null;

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

  if (type === 'ordered_pot') {
    requiredPots = 3;
    allowedShots = 5;
    for (let i = 0; i < 3; i++) {
      balls.push(createBall(i + 1, canonicalSpots[i].x, canonicalSpots[i].y, 'solid'));
      targetBallIds.push(i + 1);
    }
    orderedBallIds = [1, 2, 3];
  } else if (type === 'target_pocket') {
    requiredPots = 2;
    allowedShots = 4;
    targetPocketId = 2; // Top-Right
    targetPocketLabel = POCKETS[2].name;
    balls.push(createBall(1, 760, 125, 'solid'));
    balls.push(createBall(2, 660, 195, 'solid'));
    targetBallIds.push(1, 2);
  } else if (type === 'trick_layout') {
    requiredPots = 2;
    allowedShots = 4;
    trickFormationName = 'Pocket Funnel';
    balls.push(createBall(1, 730, 130, 'solid'));
    balls.push(createBall(2, 740, 365, 'solid'));
    balls.push(createBall(8, 560, 250, 'eight'));
    targetBallIds.push(1, 2);
    forbiddenBallIds.push(8);
  } else if (type === 'bank_only') {
    requiredPots = 1;
    allowedShots = 4;
    bankOnly = true;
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
    slotIndex,
    seed: level * 7919 + slotIndex * 3571 + 17,
    type,
    balls,
    targetBallIds,
    forbiddenBallIds,
    orderedBallIds,
    targetPocketId,
    targetPocketLabel,
    trickFormationName,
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

function buildChallengeDefObject(
  raw: CandidateRaw & {
    level: number;
    slotIndex: number;
    seed: number;
    type: ChallengeType;
    rewardCoins: number;
  }
): ChallengeDef {
  const title = MODES_CONFIG.challenges.labels[raw.type];
  let goalText = `Pocket ${raw.requiredPots} ball${raw.requiredPots === 1 ? '' : 's'}`;
  let constraintText = raw.allowedShots ? `Max ${raw.allowedShots} shots` : 'No fouls';

  switch (raw.type) {
    case 'pocket_n_in_m':
      goalText = `Pocket ${raw.requiredPots} balls in ${raw.allowedShots} shots`;
      constraintText = `No scratches · ${raw.allowedShots} shots`;
      break;
    case 'ordered_pot':
      goalText = `Pot balls ${raw.orderedBallIds.join(' → ')} in exact order`;
      constraintText = `Strict sequence · ${raw.allowedShots} shots`;
      break;
    case 'bank_only':
      goalText = `Bank pot ${raw.requiredPots} ball${raw.requiredPots === 1 ? '' : 's'}`;
      constraintText = `Cushion before pocket · ${raw.allowedShots} shots`;
      break;
    case 'target_pocket':
      goalText = `Sink ${raw.requiredPots} ball${raw.requiredPots === 1 ? '' : 's'} into ${raw.targetPocketLabel ?? 'Target'} pocket`;
      constraintText = `${raw.targetPocketLabel ?? 'Target'} only · ${raw.allowedShots} shots`;
      break;
    case 'no_foul_clear':
      goalText = `Clear all ${raw.requiredPots} balls with zero fouls`;
      constraintText = `Must hit ball & cushion or pot · ${raw.allowedShots} shots`;
      break;
    case 'trick_layout':
      goalText = `${raw.trickFormationName ?? 'Trick Layout'}: clear ${raw.requiredPots} targets`;
      constraintText = `Avoid ${raw.forbiddenBallIds.length} guard ball${raw.forbiddenBallIds.length === 1 ? '' : 's'} · ${raw.allowedShots} shots`;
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
      constraintText = `Avoid ${raw.forbiddenBallIds.length} forbidden ball${raw.forbiddenBallIds.length > 1 ? '' : 's'}`;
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

function generateChallengeForType(
  safeLevel: number,
  slotIndex: number,
  type: ChallengeType,
  seed: number
): ChallengeDef {
  const rng = seededRng(seed);
  const rewardCoins = challengeRewardCoins(safeLevel, slotIndex);
  const maxAttempts = MODES_CONFIG.challenges.validation.maxGenAttempts;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const attemptRng = seededRng(seed + attempt * 101);
    const raw = buildCandidateBallsForType(safeLevel, type, attemptRng);
    const candidate = buildChallengeDefObject({
      level: safeLevel,
      slotIndex,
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

  return buildFallbackValidChallenge(safeLevel, slotIndex, type, rng);
}

/**
 * Deterministically generates a single challenge for `(level, slotIndex)`.
 * - `slotIndex === 0` preserves the classic single-slot progression & unlock cadence.
 * - `slotIndex >= 1` picks distinct additional challenge types for the multi-challenge board.
 */
export function generateChallenge(level: number, slotIndex = 0): ChallengeDef {
  const safeLevel = Math.max(1, Math.floor(level));
  const safeSlot = Math.max(0, Math.floor(slotIndex));

  if (safeSlot === 0) {
    const seed = safeLevel * 7919 + 17;
    const rng = seededRng(seed);
    const type = pickChallengeTypeForLevel(safeLevel, rng);
    return generateChallengeForType(safeLevel, 0, type, seed);
  }

  // Pick distinct types for slots 0..safeSlot deterministically so no duplicates appear on the board
  const board = generateChallengeBoard(safeLevel, safeSlot + 1);
  return board[safeSlot];
}

export function rollChallengeSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff);
}

/**
 * Generates a single procedural challenge for `level` using a random seed.
 * The layout/type changes every time the player presses Play, while difficulty
 * continues to scale with the level.
 */
export function generateRandomChallenge(level: number, seedInput?: number): ChallengeDef {
  const safeLevel = Math.max(1, Math.floor(level));
  const rawSeed =
    seedInput === undefined || !Number.isFinite(seedInput)
      ? rollChallengeSeed()
      : Math.floor(seedInput);
  const safeSeed = ((rawSeed % 0x7fffffff) + 0x7fffffff) % 0x7fffffff;
  const rng = seededRng(safeSeed);
  const type = pickChallengeTypeForLevel(safeLevel, rng);
  const layoutSeed = (safeLevel * 7919 + 17 + safeSeed * 104729) % 0x7fffffff;
  return generateChallengeForType(safeLevel, 0, type, layoutSeed);
}

/**
 * Generates `count` (default 4) distinct, winnable challenges simultaneously so
 * the player can choose which rule set and layout to tackle at their current level.
 */
export function generateChallengeBoard(level: number, count = 4): ChallengeDef[] {
  const safeLevel = Math.max(1, Math.floor(level));
  const safeCount = Math.max(1, Math.min(6, Math.floor(count)));

  const primarySeed = safeLevel * 7919 + 17;
  const primaryRng = seededRng(primarySeed);
  const primaryType = pickChallengeTypeForLevel(safeLevel, primaryRng);

  const pool = getBoardTypePoolForLevel(safeLevel).filter((t) => t !== primaryType);
  const shuffleRng = seededRng(safeLevel * 1299709 + 31337);

  // Deterministic Fisher-Yates shuffle of remaining distinct types
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(shuffleRng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const chosenTypes: ChallengeType[] = [primaryType];
  for (let s = 1; s < safeCount; s++) {
    const nextType = pool[(s - 1) % pool.length] ?? primaryType;
    chosenTypes.push(nextType);
  }

  return chosenTypes.map((type, idx) => {
    const seed = idx === 0 ? primarySeed : safeLevel * 7919 + idx * 3571 + 17;
    return generateChallengeForType(safeLevel, idx, type, seed);
  });
}

export function createChallengeInitialRuntime(): ChallengeRuntimeState {
  return {
    shotsTaken: 0,
    targetPotsCount: 0,
    currentStreak: 0,
    bankPotsCount: 0,
    spinPotsCount: 0,
    orderedIndex: 0,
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
  } else if (
    challenge.type === 'no_foul_clear' ||
    challenge.type === 'avoid_forbidden' ||
    challenge.type === 'trick_layout'
  ) {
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
      ? 'Pocketed a forbidden guard ball'
      : 'Struck a forbidden guard ball first';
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

  // Ordered-pot enforcement: must strike the next ball first and never pot out of order
  let nextOrderedIndex = runtime.orderedIndex;
  if (challenge.type === 'ordered_pot' && challenge.orderedBallIds.length > 0) {
    const expectedId = challenge.orderedBallIds[runtime.orderedIndex];
    if (
      telemetry.firstContactBallId !== null &&
      expectedId !== undefined &&
      telemetry.firstContactBallId !== expectedId
    ) {
      return {
        finished: true,
        won: false,
        foul: true,
        failReason: `Must contact ball #${expectedId} first (hit #${telemetry.firstContactBallId})`,
        statusMessage: `Wrong ball first · Need #${expectedId}`,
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

    // Check pocketed order from telemetry events
    const pocketedOrder = telemetry.events
      .filter((ev) => ev.type === 'pocket' && challenge.targetBallIds.includes(ev.ballA))
      .map((ev) => ev.ballA);
    const seqToCheck = pocketedOrder.length > 0 ? pocketedOrder : targetPotsThisShot;

    for (const pottedId of seqToCheck) {
      const nextExpected = challenge.orderedBallIds[nextOrderedIndex];
      if (pottedId !== nextExpected) {
        return {
          finished: true,
          won: false,
          foul: false,
          failReason: `Out of order: potted #${pottedId} instead of #${nextExpected}`,
          statusMessage: `Out of order · Need #${nextExpected}`,
          ballInHand: false,
          nextState: {
            ...runtime,
            shotsTaken: nextShots,
            lastSpinX: spinX,
            lastSpinY: spinY,
          },
        };
      }
      nextOrderedIndex += 1;
    }
  }

  // Target-pocket enforcement: every target ball potted must drop into challenge.targetPocketId
  if (
    challenge.type === 'target_pocket' &&
    challenge.targetPocketId !== null &&
    targetPotsThisShot.length > 0
  ) {
    for (const id of targetPotsThisShot) {
      const pocketId = telemetry.pocketedBallPockets[id];
      if (pocketId !== challenge.targetPocketId) {
        const landedName =
          pocketId !== undefined && POCKETS[pocketId] ? POCKETS[pocketId].name : 'wrong pocket';
        return {
          finished: true,
          won: false,
          foul: false,
          failReason: `Ball #${id} dropped in ${landedName} instead of ${challenge.targetPocketLabel ?? 'target pocket'}`,
          statusMessage: `Wrong pocket · Target ${challenge.targetPocketLabel ?? 'pocket'}`,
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
    orderedIndex: nextOrderedIndex,
    lastSpinX: spinX,
    lastSpinY: spinY,
  };

  const potGoalReached =
    challenge.streakRequired !== null
      ? nextStreak >= challenge.streakRequired
      : challenge.type === 'ordered_pot'
      ? nextOrderedIndex >= challenge.requiredPots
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
  const nextBallText =
    challenge.type === 'ordered_pot' && challenge.orderedBallIds[nextOrderedIndex] !== undefined
      ? `Next #${challenge.orderedBallIds[nextOrderedIndex]} · `
      : '';

  return {
    finished: false,
    won: false,
    foul: false,
    failReason: null,
    statusMessage: `${nextBallText}${remainingPots} ball${remainingPots === 1 ? '' : 's'} left${shotsLeftText}`,
    ballInHand: false,
    nextState,
  };
}
