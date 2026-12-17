import {
  AimCandidate,
  findBankShotCandidates,
  findComboCandidates,
  findDirectPotCandidates,
  getPocketEntryPoint,
  isInsideTable,
  isSegmentClear,
} from '../core/aiming';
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
} from '../core/constants';
import { createEmptyTelemetry, stepPhysicsFrame, strikeCueBall } from '../core/physics';
import { POCKETS } from '../core/pockets';
import { findNearestValidCueSpot, isValidCuePlacement } from '../core/rack';
import type { Ball, ShotInput } from '../core/types';
import type { BotStyle } from '../modes/tournaments/types';
import type { BotTier, PlayerGroup, PoolVariant, RuleSet } from '../modes/types';

// ============================================================================
// 1. MASTER TUNABLE CONFIGURATION (Edit this section to tune all bot behavior)
// ============================================================================

export interface BotTierProfile {
  /** Number of top candidate shots tested with full physics simulation */
  physicsTries: number;
  /** How many alternative angles the cue stick scans visually before locking in */
  scanTargets: number;
  /** Subtle aim jitter (radians). Keep near 0 for sharp, reliable play */
  aimJitterRad: number;
  /** Subtle power jitter ratio */
  powerJitter: number;
  /** Spin presets tested on top candidates [spinY values] */
  spinYPresets: readonly number[];
  /** Side English presets tested on top candidates [spinX values] */
  spinXPresets: readonly number[];
  /** Power multipliers tested to hold cue-ball leave or clear pockets cleanly */
  powerMultipliers: readonly number[];
  /** Below this direct/combo heuristic score, bot checks banks/kicks/safeties */
  safetyThreshold: number;
  /** Whether the bot tries 2-ball combos & early 9-ball caroms */
  allowCombos: boolean;
  /** Whether the bot attempts 1-rail kick shots when snookered */
  allowKicks: boolean;
  /** Whether safety shots intentionally hide the cue ball behind blockers */
  snookerAware: boolean;
  /** Opening break power (0..1) */
  breakPower: number;
  /** Base visual thinking + aiming duration range (ms) */
  thinkMinMs: number;
  thinkMaxMs: number;
}

export const BOT_CONFIG = {
  /** Clean character display names (no "Bot", "AI", or difficulty tags) */
  names: {
    easy: 'Sam',
    medium: 'Marcus',
    hard: 'Viktor',
    pro: 'Sterling',
  } as Record<BotTier, string>,

  /** 20 distinctive opponent names for the 20 Championship arenas */
  championshipOpponents: [
    'Marcus',
    'Julian',
    'Nadia',
    'Mateo',
    'Elena',
    'Kai',
    'Freya',
    'Liam',
    'Camille',
    'Dante',
    'Aria',
    'Soren',
    'Kira',
    'Rafael',
    'Chloe',
    'Viktor',
    'Vega',
    'Sterling',
    'Lucian',
    'Monarch',
  ] as readonly string[],

  /** Shot power & speed floors (eliminates stalled/dud taps) */
  power: {
    minPlayPower: 0.25,
    minPotPower: 0.27,
    minSafetyPower: 0.36,
    minKickPower: 0.4,
    maxShotPower: 0.96,
    /** Desired arrival speed at pocket (px/s) for reliable pocket drops */
    arrivalSpeedPxPerSec: 285,
    rollDragPxPerSecSq: 130,
  },

  /** Full-table physics simulation scoring */
  physics: {
    maxSimFrames: 900,
    foulPenalty: -360,
    noRailDudPenalty: -280,
    winRackBonus: 1200,
    wrongEightOrEarlyEightPenalty: -1200,
    potBaseScore: 125,
    extraPotBonus: 22,
    nextShotScoreWeight: 0.52,
    noNextShotPenalty: -18,
    safetyHideWeight: 0.55,
    safetyNeutralBonus: 24,
  },

  /** Per-tier AI capability profiles */
  tiers: {
    easy: {
      physicsTries: 4,
      scanTargets: 1,
      aimJitterRad: 0.0028,
      powerJitter: 0.02,
      spinYPresets: [0, 0.45, -0.35],
      spinXPresets: [0],
      powerMultipliers: [1.0, 1.12],
      safetyThreshold: 22,
      allowCombos: true,
      allowKicks: true,
      snookerAware: false,
      breakPower: 0.82,
      thinkMinMs: 650,
      thinkMaxMs: 950,
    },
    medium: {
      physicsTries: 6,
      scanTargets: 1,
      aimJitterRad: 0.0014,
      powerJitter: 0.012,
      spinYPresets: [0, 0.62, -0.52, 0.2],
      spinXPresets: [0, -0.35, 0.35],
      powerMultipliers: [0.96, 1.0, 1.15],
      safetyThreshold: 28,
      allowCombos: true,
      allowKicks: true,
      snookerAware: true,
      breakPower: 0.89,
      thinkMinMs: 600,
      thinkMaxMs: 880,
    },
    hard: {
      physicsTries: 8,
      scanTargets: 2,
      aimJitterRad: 0.0007,
      powerJitter: 0.008,
      spinYPresets: [0, 0.72, -0.65, -0.18, 0.32],
      spinXPresets: [0, -0.45, 0.45],
      powerMultipliers: [0.94, 1.02, 1.18],
      safetyThreshold: 32,
      allowCombos: true,
      allowKicks: true,
      snookerAware: true,
      breakPower: 0.94,
      thinkMinMs: 550,
      thinkMaxMs: 820,
    },
    pro: {
      physicsTries: 10,
      scanTargets: 2,
      aimJitterRad: 0.0003,
      powerJitter: 0.005,
      spinYPresets: [0, 0.78, -0.7, -0.2, 0.35],
      spinXPresets: [0, -0.52, 0.52],
      powerMultipliers: [0.92, 1.04, 1.2],
      safetyThreshold: 34,
      allowCombos: true,
      allowKicks: true,
      snookerAware: true,
      breakPower: 0.97,
      thinkMinMs: 480,
      thinkMaxMs: 740,
    },
  } as Record<BotTier, BotTierProfile>,

  /** Push-out triggers in 9-Ball */
  pushOut: {
    offerScoreCutoff: 14,
    acceptCutoffByTier: {
      easy: 16,
      medium: 20,
      hard: 23,
      pro: 25,
    } as Record<BotTier, number>,
  },

  /** Human-like visual choreography durations (ms) shown on the table */
  choreography: {
    /** How long the faint hand slides the cue ball when placing ball-in-hand */
    ballPlaceMs: 360,
    /** Pause after placing ball before cue stick appears and scans */
    afterPlacePauseMs: 80,
    /** Time spent rotating/sweeping cue stick per look */
    scanStepMs: 185,
    /** Fine micro-adjustment settle time on final line */
    aimRefineMs: 145,
    /** Time to visually dial English/follow/draw spin on cue ball */
    spinAdjustMs: 140,
    /** Smooth cue-stick pullback duration right before strike */
    pullbackMs: 200,
    /** Brief lock pause at peak pullback before releasing strike */
    preStrikeHoldMs: 55,
  },
} as const;

export const BOT_NAMES: Record<BotTier, string> = BOT_CONFIG.names;
export const CHAMPIONSHIP_OPPONENT_NAMES = BOT_CONFIG.championshipOpponents;

export function getBotDisplayName(tier: BotTier): string {
  return BOT_CONFIG.names[tier] ?? 'Marcus';
}

export function getChampionshipOpponentName(index1Based: number): string {
  const idx = Math.max(0, Math.floor(index1Based) - 1);
  return (
    BOT_CONFIG.championshipOpponents[idx % BOT_CONFIG.championshipOpponents.length] ??
    'Marcus'
  );
}

// ============================================================================
// 2. TYPES & CHOREOGRAPHY PLAN INTERFACES
// ============================================================================

export interface BotPlanTimings {
  placeMs: number;
  afterPlacePauseMs: number;
  scanStepMs: number;
  aimRefineMs: number;
  spinAdjustMs: number;
  pullbackMs: number;
  preStrikeHoldMs: number;
}

function makePlanTimings(hasPlacement: boolean, hasSpin: boolean): BotPlanTimings {
  return {
    placeMs: hasPlacement ? BOT_CONFIG.choreography.ballPlaceMs : 0,
    afterPlacePauseMs: hasPlacement ? BOT_CONFIG.choreography.afterPlacePauseMs : 0,
    scanStepMs: BOT_CONFIG.choreography.scanStepMs,
    aimRefineMs: BOT_CONFIG.choreography.aimRefineMs,
    spinAdjustMs: hasSpin ? BOT_CONFIG.choreography.spinAdjustMs : 65,
    pullbackMs: BOT_CONFIG.choreography.pullbackMs,
    preStrikeHoldMs: BOT_CONFIG.choreography.preStrikeHoldMs,
  };
}

export interface BotTurnPlan {
  shot: ShotInput;
  calledPocketId: number | null;
  isPushOut?: boolean;
  selectedKind: AimCandidate['kind'] | 'break';
  /** Present when bot has ball-in-hand and should visibly glide cue ball there */
  cuePlacement?: {
    from: { x: number; y: number };
    to: { x: number; y: number };
  };
  /** Angles the cue stick sweeps through before settling on final shot.angle */
  scanAngles: number[];
  /** Small angle offset right before final settle (gives human fine-aim feel) */
  refineStartAngle: number;
  timings: BotPlanTimings;
}

export interface BotShotContext {
  balls: Ball[];
  gameType: PoolVariant;
  botGroup: PlayerGroup;
  difficulty: BotTier;
  isBreak: boolean;
  errorScale?: number;
  safetyEnabled?: boolean;
  snookerEnabled?: boolean;
  ruleSet?: RuleSet;
  pushOutAvailable?: boolean;
  /** Optional explicit overrides (used by Championship ladder or Tournaments) */
  aimErrorRadOverride?: number;
  powerJitterOverride?: number;
  botStyle?: BotStyle;
  shortlistOverride?: number;
  spinXChoicesOverride?: readonly number[];
  spinYChoicesOverride?: readonly number[];
  powerBoostsOverride?: readonly number[];
  safetyCutoffOverride?: number;
  safetyBonusOverride?: number;
  potWeightOverride?: number;
  positionWeightOverride?: number;
}

// ============================================================================
// 3. POOL RULE & GEOMETRY HELPERS
// ============================================================================

export function getEightBallGroup(id: number): 'cue' | 'solid' | 'stripe' | 'eight' {
  if (id === 0) return 'cue';
  if (id === 8) return 'eight';
  if (id >= 1 && id <= 7) return 'solid';
  return 'stripe';
}

export function getEightBallLegalTargets(
  balls: Ball[],
  playerGroup: PlayerGroup
): Ball[] {
  const active = balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking);
  if (playerGroup === null) {
    return active.filter((b) => b.id !== 8);
  }
  const groupBalls = active.filter((b) => getEightBallGroup(b.id) === playerGroup);
  if (groupBalls.length === 0) {
    return active.filter((b) => b.id === 8);
  }
  return groupBalls;
}

export function getLowestNineBall(balls: Ball[]): Ball | null {
  let lowest: Ball | null = null;
  for (const b of balls) {
    if (b.id < 1 || b.id > 9 || b.pocketed || b.sinking) continue;
    if (!lowest || b.id < lowest.id) {
      lowest = b;
    }
  }
  return lowest;
}

export function getLegalTargetsForGame(
  balls: Ball[],
  gameType: PoolVariant,
  botGroup: PlayerGroup
): Ball[] {
  if (gameType === 'nineBall') {
    const low = getLowestNineBall(balls);
    return low ? [low] : [];
  }
  return getEightBallLegalTargets(balls, botGroup);
}

function gaussianRandom(): number {
  const u1 = Math.max(1e-7, Math.random());
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(-2.2, Math.min(2.2, z));
}

function cloneBallsForSim(balls: Ball[]): Ball[] {
  return balls.map((b) => ({
    ...b,
    orientation: [...b.orientation],
  }));
}

/** Ensures every shot has enough realistic speed to reach target + cushion cleanly. */
function enforcePowerFloor(rawPower: number, kind: AimCandidate['kind']): number {
  const floor =
    kind === 'safety'
      ? BOT_CONFIG.power.minSafetyPower
      : kind === 'bank' || kind === 'combo'
      ? Math.max(BOT_CONFIG.power.minPotPower, 0.34)
      : BOT_CONFIG.power.minPotPower;
  return Math.max(floor, Math.min(BOT_CONFIG.power.maxShotPower, rawPower));
}

function powerForDistance(cueDist: number, objDist: number, alignment: number): number {
  const objSpeed =
    1.4 *
    Math.sqrt(
      BOT_CONFIG.power.arrivalSpeedPxPerSec ** 2 +
        2 * BOT_CONFIG.power.rollDragPxPerSecSq * objDist
    );
  const impact = objSpeed / (0.5 * (1 + BALL_RESTITUTION) * Math.max(0.24, alignment));
  const speed = Math.min(
    Math.sqrt(impact ** 2 + 2 * SLIDING_DECEL * cueDist),
    1.4 * Math.sqrt(impact ** 2 + 2 * BOT_CONFIG.power.rollDragPxPerSecSq * cueDist)
  );
  const t = (speed - MIN_SHOT_SPEED) / (MAX_SHOT_SPEED - MIN_SHOT_SPEED);
  return Math.pow(
    Math.max(BOT_CONFIG.power.minPlayPower, Math.min(0.92, t)),
    1 / 1.35
  );
}

// ============================================================================
// 4. CANDIDATE SOLVERS (Direct, Bank, Combo, 1-Rail Kick, Tactical Safety)
// ============================================================================

/**
 * 1-Rail Cue-Ball Kick Shot Solver:
 * When blocking balls obstruct direct lines to the legal target(s), reflect target ball
 * across top/bottom/left/right cushions to find clean 1-rail paths (including kick-pots!).
 */
export function findKickShotCandidates(
  cue: Ball,
  legalTargets: Ball[],
  balls: Ball[]
): AimCandidate[] {
  const candidates: AimCandidate[] = [];
  const clearRadius = BALL_RADIUS * 1.88;
  const minX = BALL_RADIUS;
  const maxX = TABLE_WIDTH - BALL_RADIUS;
  const minY = BALL_RADIUS;
  const maxY = TABLE_HEIGHT - BALL_RADIUS;

  for (const target of legalTargets) {
    // Also aim slightly past center toward likely pocket or center of ball
    const aimPoints: Array<{ x: number; y: number; pocketId: number | null; bonus: number }> = [
      { x: target.x, y: target.y, pocketId: null, bonus: 0 },
    ];

    for (const p of POCKETS) {
      const pt = getPocketEntryPoint(p);
      const tpx = pt.x - target.x;
      const tpy = pt.y - target.y;
      const tpDist = Math.hypot(tpx, tpy);
      if (tpDist > 1 && isSegmentClear(target.x, target.y, pt.x, pt.y, balls, [0, target.id], clearRadius)) {
        const ghostX = target.x - (tpx / tpDist) * BALL_RADIUS * 2;
        const ghostY = target.y - (tpy / tpDist) * BALL_RADIUS * 2;
        if (isInsideTable(ghostX, ghostY)) {
          aimPoints.push({ x: ghostX, y: ghostY, pocketId: p.id, bonus: 22 });
        }
      }
    }

    for (const ap of aimPoints) {
      const mirrors = [
        { x: ap.x, y: minY - (ap.y - minY) / CUSHION_RESTITUTION, rail: 'top' as const },
        { x: ap.x, y: maxY + (maxY - ap.y) / CUSHION_RESTITUTION, rail: 'bottom' as const },
        { x: minX - (ap.x - minX) / CUSHION_RESTITUTION, y: ap.y, rail: 'left' as const },
        { x: maxX + (maxX - ap.x) / CUSHION_RESTITUTION, y: ap.y, rail: 'right' as const },
      ];

      for (const mp of mirrors) {
        const dx = mp.x - cue.x;
        const dy = mp.y - cue.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) continue;
        const ux = dx / dist;
        const uy = dy / dist;

        let bx = cue.x;
        let by = cue.y;
        if (mp.rail === 'top' || mp.rail === 'bottom') {
          const wallY = mp.rail === 'top' ? minY : maxY;
          if (Math.abs(uy) < 0.12) continue;
          const tWall = (wallY - cue.y) / uy;
          if (tWall <= 0) continue;
          bx = cue.x + ux * tWall;
          by = wallY;
        } else {
          const wallX = mp.rail === 'left' ? minX : maxX;
          if (Math.abs(ux) < 0.12) continue;
          const tWall = (wallX - cue.x) / ux;
          if (tWall <= 0) continue;
          bx = wallX;
          by = cue.y + uy * tWall;
        }

        if (bx < minX + 18 || bx > maxX - 18 || by < minY + 18 || by > maxY - 18) {
          continue; // Avoid rail-jaw pocket corners on kicks
        }
        if (!isSegmentClear(cue.x, cue.y, bx, by, balls, [0], clearRadius)) continue;
        if (!isSegmentClear(bx, by, ap.x, ap.y, balls, [0, target.id], clearRadius)) continue;

        const leg1 = Math.hypot(bx - cue.x, by - cue.y);
        const leg2 = Math.hypot(ap.x - bx, ap.y - by);
        const pwr = Math.max(
          BOT_CONFIG.power.minKickPower,
          powerForDistance(leg1 + leg2, 160, 0.72)
        );

        candidates.push({
          targetId: target.id,
          pocketId: ap.pocketId,
          angle: Math.atan2(uy, ux),
          power: pwr,
          spinX: 0,
          spinY: 0,
          score: 14 + ap.bonus - (leg1 + leg2) * 0.015,
          alignment: 0.72,
          kind: ap.pocketId !== null ? 'bank' : 'safety',
        });
      }
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

/**
 * Upgraded Tactical Safety Solver:
 * Ensures adequate speed to reach a rail after legal contact, prefers snooker clusters
 * and thin-edge rail tucks rather than leaving slow easy shots in mid-table.
 */
export function findTacticalSafetyCandidates(
  cue: Ball,
  legalTargets: Ball[],
  balls: Ball[],
  snookerAware: boolean
): AimCandidate[] {
  const clearRadius = BALL_RADIUS * 1.88;
  const nonTargets = balls.filter(
    (b) => b.id !== 0 && !b.pocketed && !b.sinking && !legalTargets.some((t) => t.id === b.id)
  );

  const out: AimCandidate[] = [];
  for (const target of legalTargets) {
    const dx = target.x - cue.x;
    const dy = target.y - cue.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) continue;

    const clear = isSegmentClear(cue.x, cue.y, target.x, target.y, balls, [0, target.id], clearRadius);
    if (!clear) continue;

    const baseAngle = Math.atan2(dy, dx);
    // Test clean center-ball containment and thin edge cuts that send cue/object to cushion
    const maxEdgeOffset = Math.atan2(BALL_RADIUS * 1.45, dist);
    const ratios = [-0.75, -0.45, 0.45, 0.75, 0];

    for (const r of ratios) {
      const off = maxEdgeOffset * r;
      const angle = baseAngle + off;
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      let score = 20 - dist * 0.012;

      if (snookerAware && nonTargets.length > 0) {
        const deflectX = -uy;
        const deflectY = ux;
        for (const blk of nonTargets) {
          const bdx = blk.x - target.x;
          const bdy = blk.y - target.y;
          const bLen = Math.hypot(bdx, bdy);
          if (bLen > 24 && bLen < 310) {
            const dot = Math.abs((bdx / bLen) * deflectX + (bdy / bLen) * deflectY);
            if (dot > 0.7) score += 14;
          }
        }
      }

      // Thin cuts need firmer speed so object ball/cue ball guaranteed reaches a cushion
      const baseSafetyPower =
        Math.abs(r) > 0.5
          ? Math.max(BOT_CONFIG.power.minSafetyPower, 0.44 + dist * 0.00018)
          : Math.max(BOT_CONFIG.power.minSafetyPower, 0.38 + dist * 0.00015);

      out.push({
        targetId: target.id,
        pocketId: null,
        angle,
        power: Math.min(0.72, baseSafetyPower),
        spinX: 0,
        spinY: Math.abs(r) < 0.2 ? -0.35 : 0,
        score,
        alignment: Math.max(0.4, 1 - Math.abs(r) * 0.5),
        kind: 'safety',
      });
    }
  }

  return out.sort((a, b) => b.score - a.score);
}

/**
 * Guaranteed non-dud sweep fallback when tightly snookered:
 * Scans angles around cushions and open lanes instead of shooting blindly through blockers.
 */
function findDesperationKickCandidates(
  cue: Ball,
  legalTargets: Ball[],
  balls: Ball[]
): AimCandidate[] {
  const candidates = findKickShotCandidates(cue, legalTargets, balls);
  if (candidates.length > 0) return candidates;

  // Sweep 24 angles around the table looking for any clean rail bank/contact path
  const out: AimCandidate[] = [];
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    out.push({
      targetId: legalTargets[0]?.id ?? 1,
      pocketId: null,
      angle,
      power: 0.54,
      spinX: 0,
      spinY: 0,
      score: -40,
      alignment: 0.5,
      kind: 'safety',
    });
  }
  return out;
}

// ============================================================================
// 5. FULL-TABLE PHYSICS SIMULATOR & SPIN OPTIMIZER
// ============================================================================

export interface SimulatedShotEvaluation {
  score: number;
  foul: boolean;
  wonRack: boolean;
  pocketedLegalCount: number;
  /** Exact pocket ID where the first legal target ball dropped during physics simulation */
  detectedPocketId: number | null;
}

export function evaluateShotWithPhysics(
  balls: Ball[],
  gameType: PoolVariant,
  botGroup: PlayerGroup,
  shot: ShotInput,
  cushionRequired = true
): SimulatedShotEvaluation {
  const sim = cloneBallsForSim(balls);
  const cueBefore = sim.find((b) => b.id === 0);
  const startCueX = cueBefore?.x ?? 0;
  const startCueY = cueBefore?.y ?? 0;

  const legalIds = getLegalTargetsForGame(sim, gameType, botGroup).map((b) => b.id);
  const telemetry = createEmptyTelemetry();

  if (!strikeCueBall(sim, shot)) {
    return {
      score: -999,
      foul: true,
      wonRack: false,
      pocketedLegalCount: 0,
      detectedPocketId: null,
    };
  }

  for (let frame = 0; frame < BOT_CONFIG.physics.maxSimFrames; frame++) {
    if (!stepPhysicsFrame(sim, telemetry).active) break;
  }

  const first = telemetry.firstContactBallId;
  const potted = telemetry.pocketedBallIds;
  const noCushionFoul =
    (gameType === 'nineBall' || cushionRequired) &&
    potted.length === 0 &&
    !telemetry.railHitAfterContact;

  // 8-ball group/early-8 legality + 9-ball lowest-ball legality
  if (gameType === 'nineBall') {
    const targetId = legalIds[0] ?? null;
    const foul =
      telemetry.cueScratched ||
      telemetry.ballOffTable ||
      first === null ||
      first !== targetId ||
      noCushionFoul;

    if (potted.includes(9)) {
      return {
        score: foul ? BOT_CONFIG.physics.foulPenalty : BOT_CONFIG.physics.winRackBonus,
        foul,
        wonRack: !foul,
        pocketedLegalCount: foul ? 0 : potted.length,
        detectedPocketId: telemetry.pocketedBallPockets[9] ?? null,
      };
    }

    if (foul) {
      return {
        score: noCushionFoul ? BOT_CONFIG.physics.noRailDudPenalty : BOT_CONFIG.physics.foulPenalty,
        foul: true,
        wonRack: false,
        pocketedLegalCount: 0,
        detectedPocketId: null,
      };
    }

    const firstPotted = potted[0];
    const detectedPocketId =
      firstPotted !== undefined ? telemetry.pocketedBallPockets[firstPotted] ?? null : null;

    const cue = sim.find((b) => b.id === 0);
    const next = getLowestNineBall(sim);
    if (!cue || !next) {
      return {
        score: potted.length > 0 ? BOT_CONFIG.physics.potBaseScore : 0,
        foul: false,
        wonRack: false,
        pocketedLegalCount: potted.length,
        detectedPocketId,
      };
    }

    const reply = findDirectPotCandidates(cue, [next], sim, {
      avoidScratch: true,
      highAccuracy: true,
    })[0];

    if (potted.length > 0) {
      const nextBonus = reply
        ? reply.score * BOT_CONFIG.physics.nextShotScoreWeight
        : BOT_CONFIG.physics.noNextShotPenalty;
      return {
        score:
          BOT_CONFIG.physics.potBaseScore +
          (potted.length - 1) * BOT_CONFIG.physics.extraPotBonus +
          nextBonus,
        foul: false,
        wonRack: false,
        pocketedLegalCount: potted.length,
        detectedPocketId,
      };
    }

    // Legal non-pot (safety): reward hiding or leaving weak reply for opponent
    const cueMoved = Math.hypot(cue.x - startCueX, cue.y - startCueY);
    const stallPenalty = cueMoved < 25 ? -35 : 0;
    const hideScore = reply
      ? -reply.score * BOT_CONFIG.physics.safetyHideWeight
      : BOT_CONFIG.physics.safetyNeutralBonus;
    return {
      score: hideScore + stallPenalty,
      foul: false,
      wonRack: false,
      pocketedLegalCount: 0,
      detectedPocketId: null,
    };
  }

  // ================= 8-BALL EVALUATION =================
  const baseFoul =
    telemetry.cueScratched ||
    telemetry.ballOffTable ||
    first === null ||
    !legalIds.includes(first) ||
    noCushionFoul;

  if (potted.includes(8)) {
    const legalEight = !baseFoul && legalIds.includes(8);
    return {
      score: legalEight
        ? BOT_CONFIG.physics.winRackBonus
        : BOT_CONFIG.physics.wrongEightOrEarlyEightPenalty,
      foul: !legalEight,
      wonRack: legalEight,
      pocketedLegalCount: legalEight ? 1 : 0,
      detectedPocketId: telemetry.pocketedBallPockets[8] ?? null,
    };
  }

  if (baseFoul) {
    return {
      score: noCushionFoul ? BOT_CONFIG.physics.noRailDudPenalty : BOT_CONFIG.physics.foulPenalty,
      foul: true,
      wonRack: false,
      pocketedLegalCount: 0,
      detectedPocketId: null,
    };
  }

  const ownPotted = potted.filter((id) => legalIds.includes(id));
  const detectedPocketId =
    ownPotted.length > 0
      ? telemetry.pocketedBallPockets[ownPotted[0]] ?? null
      : null;

  let score = 0;
  const cue = sim.find((b) => b.id === 0);

  if (ownPotted.length > 0) {
    score =
      BOT_CONFIG.physics.potBaseScore +
      (ownPotted.length - 1) * BOT_CONFIG.physics.extraPotBonus;
    if (cue) {
      // Determine group after claiming on open table
      let nextGroup = botGroup;
      if (nextGroup === null) {
        const g = getEightBallGroup(ownPotted[0]);
        if (g === 'solid' || g === 'stripe') nextGroup = g;
      }
      const nextTargets = getEightBallLegalTargets(sim, nextGroup);
      const nextCand = findDirectPotCandidates(cue, nextTargets, sim, {
        avoidScratch: true,
        highAccuracy: true,
      })[0];
      score += nextCand
        ? nextCand.score * BOT_CONFIG.physics.nextShotScoreWeight
        : BOT_CONFIG.physics.noNextShotPenalty;
    }
  } else if (cue) {
    const cueMoved = Math.hypot(cue.x - startCueX, cue.y - startCueY);
    if (cueMoved < 25) score -= 35;

    if (botGroup !== null) {
      const oppGroup: PlayerGroup = botGroup === 'solid' ? 'stripe' : 'solid';
      const oppReply = findDirectPotCandidates(
        cue,
        getEightBallLegalTargets(sim, oppGroup),
        sim,
        { avoidScratch: true }
      )[0];
      score += oppReply
        ? -oppReply.score * BOT_CONFIG.physics.safetyHideWeight
        : BOT_CONFIG.physics.safetyNeutralBonus;
    }
  }

  return {
    score,
    foul: false,
    wonRack: false,
    pocketedLegalCount: ownPotted.length,
    detectedPocketId,
  };
}

export function rateEightBallShot(balls: Ball[], group: PlayerGroup, shot: ShotInput): number {
  return evaluateShotWithPhysics(balls, 'eightBall', group, shot, true).score;
}

export function rateNineBallShot(balls: Ball[], shot: ShotInput): number {
  return evaluateShotWithPhysics(balls, 'nineBall', null, shot, true).score;
}

// ============================================================================
// 6. SMART BALL-IN-HAND PLACEMENT SOLVER
// ============================================================================

export function solveBotCuePlacement(
  balls: Ball[],
  gameType: PoolVariant,
  botGroup: PlayerGroup,
  kitchenOnly: boolean
): { x: number; y: number } {
  const legalTargets = getLegalTargetsForGame(balls, gameType, botGroup);
  let bestPos: { x: number; y: number } | null = null;
  let bestScore = -Infinity;

  for (const target of legalTargets) {
    for (const pocket of POCKETS) {
      const pt = getPocketEntryPoint(pocket);
      const dx = pt.x - target.x;
      const dy = pt.y - target.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;

      if (!isSegmentClear(target.x, target.y, pt.x, pt.y, balls, [0, target.id], BALL_RADIUS * 1.88)) {
        continue;
      }

      // Check straight behind + subtle ±12° cut angles for natural next-ball shape
      const baseBackAngle = Math.atan2(-uy, -ux);
      for (const cutDelta of [0, -0.2, 0.2]) {
        const bx = Math.cos(baseBackAngle + cutDelta);
        const by = Math.sin(baseBackAngle + cutDelta);
        for (const distBehind of [120, 175, 88, 235]) {
          const cx = target.x + bx * (BALL_RADIUS * 2 + distBehind);
          const cy = target.y + by * (BALL_RADIUS * 2 + distBehind);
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
          if (!clear) continue;

          let score = 140 - len * 0.04 - Math.abs(cutDelta) * 28;
          // Prefer comfortable mid-range distance over cramped or super-long
          score -= Math.abs(distBehind - 140) * 0.08;
          if (!pocket.isCorner && Math.abs(uy) < 0.35) score -= 45;

          if (score > bestScore) {
            bestScore = score;
            bestPos = { x: cx, y: cy };
          }
        }
      }
    }
  }

  if (bestPos) return bestPos;

  // Fallback: valid spot with clear line of sight to any legal target
  for (const target of legalTargets) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      for (const dist of [130, 190, 90]) {
        const cx = target.x + Math.cos(ang) * dist;
        const cy = target.y + Math.sin(ang) * dist;
        if (!isValidCuePlacement(cx, cy, balls, kitchenOnly)) continue;
        if (isSegmentClear(cx, cy, target.x, target.y, balls, [0, target.id], BALL_RADIUS * 1.86)) {
          return { x: cx, y: cy };
        }
      }
    }
  }

  return findNearestValidCueSpot(HEAD_STRING_X - 45, CENTER_Y, balls, kitchenOnly);
}

/**
 * Selects a legal break cue-ball position strictly behind HEAD_STRING_X.
 */
export function solveBotBreakPlacement(
  balls: Ball[],
  gameType: PoolVariant
): { x: number; y: number } {
  const candidates =
    gameType === 'nineBall'
      ? [
          { x: HEAD_STRING_X - 24, y: CENTER_Y - 56 },
          { x: HEAD_STRING_X - 24, y: CENTER_Y + 56 },
          { x: HEAD_STRING_X - 30, y: CENTER_Y },
        ]
      : [
          { x: HEAD_STRING_X - 28, y: CENTER_Y },
          { x: HEAD_STRING_X - 24, y: CENTER_Y - 22 },
          { x: HEAD_STRING_X - 24, y: CENTER_Y + 22 },
        ];
  const preferred = candidates[Math.floor(Math.random() * candidates.length)] ?? candidates[0];
  if (isValidCuePlacement(preferred.x, preferred.y, balls, true)) {
    return preferred;
  }
  for (const spot of candidates) {
    if (isValidCuePlacement(spot.x, spot.y, balls, true)) {
      return spot;
    }
  }
  return findNearestValidCueSpot(HEAD_STRING_X - 30, CENTER_Y, balls, true);
}

// ============================================================================
// 7. UNIFIED BOT SHOT & CHOREOGRAPHY PLANNER
// ============================================================================

function buildBreakPlan(
  balls: Ball[],
  cue: Ball,
  ctx: BotShotContext,
  tierCfg: BotTierProfile,
  cuePlacement?: { from: { x: number; y: number }; to: { x: number; y: number } }
): BotTurnPlan {
  const target =
    ctx.gameType === 'nineBall'
      ? getLowestNineBall(balls)
      : balls.find((b) => !b.pocketed && !b.sinking && b.id !== 0);

  const baseAngle = target ? Math.atan2(target.y - cue.y, target.x - cue.x) : 0;
  const breakSpinY = ctx.botStyle === 'position' ? -0.18 : ctx.difficulty === 'pro' ? -0.1 : 0;
  const breakSpinX = ctx.botStyle === 'attacker' ? 0.16 : 0;
  const jitter = ctx.aimErrorRadOverride ?? tierCfg.aimJitterRad;

  const finalAngle = baseAngle + gaussianRandom() * Math.min(0.006, jitter);
  const power = Math.max(
    0.82,
    Math.min(0.98, tierCfg.breakPower + (ctx.botStyle === 'attacker' ? 0.03 : 0))
  );

  return {
    shot: { angle: finalAngle, power, spinX: breakSpinX, spinY: breakSpinY },
    calledPocketId: null,
    selectedKind: 'break',
    cuePlacement,
    scanAngles: [finalAngle + 0.08, finalAngle - 0.04],
    refineStartAngle: finalAngle + 0.025,
    timings: {
      placeMs: cuePlacement ? BOT_CONFIG.choreography.ballPlaceMs : 0,
      afterPlacePauseMs: cuePlacement ? BOT_CONFIG.choreography.afterPlacePauseMs : 0,
      scanStepMs: 165,
      aimRefineMs: 140,
      spinAdjustMs: breakSpinX !== 0 || breakSpinY !== 0 ? 110 : 0,
      pullbackMs: 210,
      preStrikeHoldMs: 55,
    },
  };
}

function gatherAllCandidates(
  cue: Ball,
  balls: Ball[],
  ctx: BotShotContext,
  tierCfg: BotTierProfile,
  legalTargets: Ball[]
): {
  candidates: AimCandidate[];
  bestDirectScore: number;
  comboCount: number;
} {
  const direct = findDirectPotCandidates(cue, legalTargets, balls, {
    avoidScratch: true,
    highAccuracy: true,
  });

  const combos = tierCfg.allowCombos
    ? ctx.gameType === 'nineBall'
      ? (() => {
          const nine = balls.find((b) => b.id === 9 && !b.pocketed && !b.sinking);
          const low = legalTargets[0];
          return nine && low && nine.id !== low.id
            ? findComboCandidates(cue, [low], [nine], balls)
            : [];
        })()
      : findComboCandidates(cue, legalTargets, legalTargets, balls)
    : [];

  const candidates: AimCandidate[] = [...direct, ...combos];
  const bestDirectScore = direct[0]?.score ?? -999;

  // Banks if direct shots are tough, missing, or attacker style wants extra lines
  if (
    candidates.length === 0 ||
    bestDirectScore < 28 ||
    ctx.botStyle === 'attacker'
  ) {
    candidates.push(...findBankShotCandidates(cue, legalTargets, balls));
  }

  // 1-Rail Kick shots whenever direct sight is tight/snookered or no clean pot exists
  if (tierCfg.allowKicks && (candidates.length === 0 || bestDirectScore < 18)) {
    candidates.push(...findKickShotCandidates(cue, legalTargets, balls));
  }

  // Tactical safety / snooker options when direct pot is tough
  const safetyCutoff = ctx.safetyCutoffOverride ?? tierCfg.safetyThreshold;
  const safetyEnabled = ctx.safetyEnabled ?? true;
  if (safetyEnabled && (bestDirectScore < safetyCutoff || candidates.length === 0 || ctx.botStyle === 'defender')) {
    candidates.push(
      ...findTacticalSafetyCandidates(
        cue,
        legalTargets,
        balls,
        ctx.snookerEnabled ?? tierCfg.snookerAware
      ).slice(0, 3)
    );
  }

  if (candidates.length === 0) {
    candidates.push(...findDesperationKickCandidates(cue, legalTargets, balls));
  }

  // Enforce power floor across all geometric candidates so no weak duds get simulated
  for (const c of candidates) {
    c.power = enforcePowerFloor(c.power, c.kind);
  }

  candidates.sort((a, b) => b.score - a.score);
  return { candidates, bestDirectScore, comboCount: combos.length };
}

function pickScanAngles(
  candidates: AimCandidate[],
  finalAngle: number,
  maxScans: number
): number[] {
  const scans: number[] = [];
  const minAngularSeparation = 0.14; // ~8 deg so visual stick sweep is distinct & natural

  for (const c of candidates) {
    if (scans.length >= maxScans) break;
    const diffFinal = Math.abs(Math.atan2(Math.sin(c.angle - finalAngle), Math.cos(c.angle - finalAngle)));
    if (diffFinal < minAngularSeparation) continue;
    const dup = scans.some(
      (a) => Math.abs(Math.atan2(Math.sin(a - c.angle), Math.cos(a - c.angle))) < minAngularSeparation
    );
    if (!dup) scans.push(c.angle);
  }

  if (scans.length === 0) {
    // At least one realistic glance across the table before lining up
    scans.push(finalAngle + (Math.random() < 0.5 ? 0.28 : -0.28));
  }
  return scans;
}

/**
 * Synchronous bot shot + choreography planner (Tour, QuickPlay, Championships, Events, Clubs).
 */
export function planBotTurn(
  ctx: BotShotContext,
  options?: {
    hasBallInHand?: boolean;
    kitchenOnly?: boolean;
  }
): BotTurnPlan {
  const workingBalls = cloneBallsForSim(ctx.balls);
  const tierCfg = BOT_CONFIG.tiers[ctx.difficulty];

  let cuePlacement: BotTurnPlan['cuePlacement'];
  let cue = workingBalls.find((b) => b.id === 0);
  const effectiveKitchenOnly = Boolean(options?.kitchenOnly || ctx.isBreak);

  if (
    cue &&
    (options?.hasBallInHand ||
      cue.pocketed ||
      (effectiveKitchenOnly && !isValidCuePlacement(cue.x, cue.y, workingBalls, true)))
  ) {
    const rawFromX = cue.pocketed ? HEAD_STRING_X - 30 : cue.x;
    const rawFromY = cue.pocketed ? CENTER_Y : cue.y;
    const from = isValidCuePlacement(rawFromX, rawFromY, workingBalls, effectiveKitchenOnly)
      ? { x: rawFromX, y: rawFromY }
      : findNearestValidCueSpot(rawFromX, rawFromY, workingBalls, effectiveKitchenOnly);
    const rawTo = ctx.isBreak
      ? solveBotBreakPlacement(workingBalls, ctx.gameType)
      : solveBotCuePlacement(
          workingBalls,
          ctx.gameType,
          ctx.botGroup,
          effectiveKitchenOnly
        );
    const to = isValidCuePlacement(rawTo.x, rawTo.y, workingBalls, effectiveKitchenOnly)
      ? rawTo
      : findNearestValidCueSpot(rawTo.x, rawTo.y, workingBalls, effectiveKitchenOnly);
    cuePlacement = { from, to };
    cue.pocketed = false;
    cue.sinking = false;
    cue.sinkProgress = 0;
    cue.sinkPocketId = null;
    cue.vx = 0;
    cue.vy = 0;
    cue.x = to.x;
    cue.y = to.y;
  }

  cue = workingBalls.find((b) => b.id === 0);
  if (!cue || cue.pocketed) {
    return {
      shot: { angle: 0, power: 0.72, spinX: 0, spinY: 0 },
      calledPocketId: 2,
      selectedKind: 'direct',
      cuePlacement,
      scanAngles: [0.22],
      refineStartAngle: -0.05,
      timings: makePlanTimings(Boolean(cuePlacement), false),
    };
  }

  if (ctx.isBreak) {
    return buildBreakPlan(workingBalls, cue, ctx, tierCfg, cuePlacement);
  }

  const legalTargets = getLegalTargetsForGame(workingBalls, ctx.gameType, ctx.botGroup);
  if (legalTargets.length === 0) {
    return {
      shot: { angle: 0, power: 0.52, spinX: 0, spinY: 0 },
      calledPocketId: null,
      selectedKind: 'safety',
      cuePlacement,
      scanAngles: [0.18],
      refineStartAngle: -0.04,
      timings: makePlanTimings(Boolean(cuePlacement), false),
    };
  }

  const { candidates, bestDirectScore, comboCount } = gatherAllCandidates(
    cue,
    workingBalls,
    ctx,
    tierCfg,
    legalTargets
  );

  // 9-ball push-out after break when no good pot or combo exists
  if (
    ctx.gameType === 'nineBall' &&
    ctx.pushOutAvailable &&
    bestDirectScore < BOT_CONFIG.pushOut.offerScoreCutoff &&
    comboCount === 0 &&
    ctx.botStyle !== 'attacker'
  ) {
    const pushAngle = Math.atan2(CENTER_Y - cue.y, TABLE_WIDTH * 0.56 - cue.x);
    return {
      shot: { angle: pushAngle, power: 0.38, spinX: 0, spinY: -0.15 },
      calledPocketId: null,
      isPushOut: true,
      selectedKind: 'safety',
      cuePlacement,
      scanAngles: [candidates[0]?.angle ?? pushAngle + 0.35],
      refineStartAngle: pushAngle - 0.04,
      timings: makePlanTimings(Boolean(cuePlacement), true),
    };
  }

  const shortlistSize = ctx.shortlistOverride ?? tierCfg.physicsTries;
  const shortlist = candidates.slice(0, shortlistSize);
  const bestSafety = candidates.find((c) => c.kind === 'safety');
  if (bestSafety && !shortlist.includes(bestSafety)) {
    shortlist.push(bestSafety);
  }

  const cushionRequired = ctx.ruleSet?.cushionRequired ?? true;
  const spinXs = ctx.spinXChoicesOverride ?? tierCfg.spinXPresets;
  const spinYs = ctx.spinYChoicesOverride ?? tierCfg.spinYPresets;
  const boosts = ctx.powerBoostsOverride ?? tierCfg.powerMultipliers;
  const potWeight = ctx.potWeightOverride ?? 1;
  const posWeight = ctx.positionWeightOverride ?? 1;
  const safetyBonus = ctx.safetyBonusOverride ?? 0;

  const scoreEval = (
    cand: AimCandidate,
    evalSim: SimulatedShotEvaluation,
    sx: number,
    sy: number
  ): number => {
    const candidateBias =
      cand.score * (cand.kind === 'safety' ? 0.22 : 0.2 * potWeight);
    const sBias = cand.kind === 'safety' ? safetyBonus : 0;
    const posBonus =
      evalSim.score > 90 && evalSim.score < 900
        ? (evalSim.score - 100) * (posWeight - 1)
        : 0;
    const englishCost = Math.abs(sx) * 1.2 + Math.abs(sy) * 0.4;
    return evalSim.score + candidateBias + sBias + posBonus - englishCost;
  };

  let chosen = shortlist[0];
  let bestScore = -Infinity;
  let chosenPocketId: number | null = chosen.pocketId ?? null;
  const nonSafetyRanked: Array<{ cand: AimCandidate; score: number }> = [];

  // Phase A: Fast neutral-spin sweep over every shortlisted candidate (~5-11 sims)
  for (const cand of shortlist) {
    const powerTries = cand.kind === 'safety' ? [1.0, 1.15] : [1.0];
    let candBest = -Infinity;
    for (const boost of powerTries) {
      const power = enforcePowerFloor(cand.power * boost, cand.kind);
      const evalSim = evaluateShotWithPhysics(
        workingBalls,
        ctx.gameType,
        ctx.botGroup,
        { angle: cand.angle, power, spinX: 0, spinY: 0 },
        cushionRequired
      );
      const totalScore = scoreEval(cand, evalSim, 0, 0);
      if (totalScore > candBest) candBest = totalScore;
      if (totalScore > bestScore) {
        bestScore = totalScore;
        chosen = { ...cand, power, spinX: 0, spinY: 0 };
        chosenPocketId =
          cand.kind === 'safety'
            ? evalSim.detectedPocketId
            : evalSim.detectedPocketId ?? cand.pocketId ?? 2;
      }
    }
    if (cand.kind !== 'safety') {
      nonSafetyRanked.push({ cand, score: candBest });
    }
  }

  // Phase B: Spin & power optimization on top 2 non-safety candidates
  nonSafetyRanked.sort((a, b) => b.score - a.score);
  const refineCandidates = nonSafetyRanked.slice(0, 2).map((r) => r.cand);
  for (const cand of refineCandidates) {
    for (const sx of spinXs) {
      for (const sy of spinYs) {
        for (const boost of boosts) {
          if (sx === 0 && sy === 0 && Math.abs(boost - 1.0) < 1e-6) continue;
          const power = enforcePowerFloor(cand.power * boost, cand.kind);
          const evalSim = evaluateShotWithPhysics(
            workingBalls,
            ctx.gameType,
            ctx.botGroup,
            { angle: cand.angle, power, spinX: sx, spinY: sy },
            cushionRequired
          );
          const totalScore = scoreEval(cand, evalSim, sx, sy);
          if (totalScore > bestScore) {
            bestScore = totalScore;
            chosen = { ...cand, power, spinX: sx, spinY: sy };
            chosenPocketId = evalSim.detectedPocketId ?? cand.pocketId ?? 2;
          }
        }
      }
    }
  }

  const baseError =
    ctx.aimErrorRadOverride ?? tierCfg.aimJitterRad * (ctx.errorScale ?? 1);
  const strain = 1 + (1 - chosen.alignment) * 0.3;
  const finalAngle = chosen.angle + gaussianRandom() * baseError * strain;
  const powerNoise = 1 + gaussianRandom() * (ctx.powerJitterOverride ?? tierCfg.powerJitter);
  const finalPower = enforcePowerFloor(chosen.power * powerNoise, chosen.kind);

  const scanAngles = pickScanAngles(candidates, finalAngle, tierCfg.scanTargets);
  const refineOffset = (Math.random() < 0.5 ? 1 : -1) * (0.045 + Math.random() * 0.04);

  return {
    shot: {
      angle: finalAngle,
      power: finalPower,
      spinX: chosen.spinX,
      spinY: chosen.spinY,
    },
    calledPocketId: chosen.kind === 'safety' ? chosenPocketId : chosenPocketId ?? 2,
    selectedKind: chosen.kind,
    cuePlacement,
    scanAngles,
    refineStartAngle: finalAngle + refineOffset,
    timings: makePlanTimings(
      Boolean(cuePlacement),
      chosen.spinX !== 0 || chosen.spinY !== 0
    ),
  };
}

/**
 * Time-sliced Async Bot Turn Planner (used by Tournaments so UI remains 60fps during deep search).
 */
export async function planBotTurnAsync(
  ctx: BotShotContext,
  options?: {
    hasBallInHand?: boolean;
    kitchenOnly?: boolean;
    signal?: AbortSignal;
    frameBudgetMs?: number;
  }
): Promise<BotTurnPlan> {
  const frameBudgetMs = options?.frameBudgetMs ?? 6;
  const signal = options?.signal;
  const workingBalls = cloneBallsForSim(ctx.balls);
  const tierCfg = BOT_CONFIG.tiers[ctx.difficulty];

  let cuePlacement: BotTurnPlan['cuePlacement'];
  let cue = workingBalls.find((b) => b.id === 0);
  const effectiveKitchenOnly = Boolean(options?.kitchenOnly || ctx.isBreak);

  if (
    cue &&
    (options?.hasBallInHand ||
      cue.pocketed ||
      (effectiveKitchenOnly && !isValidCuePlacement(cue.x, cue.y, workingBalls, true)))
  ) {
    const rawFromX = cue.pocketed ? HEAD_STRING_X - 30 : cue.x;
    const rawFromY = cue.pocketed ? CENTER_Y : cue.y;
    const from = isValidCuePlacement(rawFromX, rawFromY, workingBalls, effectiveKitchenOnly)
      ? { x: rawFromX, y: rawFromY }
      : findNearestValidCueSpot(rawFromX, rawFromY, workingBalls, effectiveKitchenOnly);
    const rawTo = ctx.isBreak
      ? solveBotBreakPlacement(workingBalls, ctx.gameType)
      : solveBotCuePlacement(
          workingBalls,
          ctx.gameType,
          ctx.botGroup,
          effectiveKitchenOnly
        );
    const to = isValidCuePlacement(rawTo.x, rawTo.y, workingBalls, effectiveKitchenOnly)
      ? rawTo
      : findNearestValidCueSpot(rawTo.x, rawTo.y, workingBalls, effectiveKitchenOnly);
    cuePlacement = { from, to };
    cue.pocketed = false;
    cue.sinking = false;
    cue.sinkProgress = 0;
    cue.sinkPocketId = null;
    cue.vx = 0;
    cue.vy = 0;
    cue.x = to.x;
    cue.y = to.y;
  }

  cue = workingBalls.find((b) => b.id === 0);
  if (!cue || cue.pocketed) {
    return {
      shot: { angle: 0, power: 0.75, spinX: 0, spinY: 0 },
      calledPocketId: 2,
      selectedKind: 'direct',
      cuePlacement,
      scanAngles: [0.2],
      refineStartAngle: -0.04,
      timings: makePlanTimings(Boolean(cuePlacement), false),
    };
  }

  if (ctx.isBreak) {
    return buildBreakPlan(workingBalls, cue, ctx, tierCfg, cuePlacement);
  }

  const legalTargets = getLegalTargetsForGame(workingBalls, ctx.gameType, ctx.botGroup);
  if (legalTargets.length === 0) {
    return {
      shot: { angle: 0, power: 0.55, spinX: 0, spinY: 0 },
      calledPocketId: null,
      selectedKind: 'safety',
      cuePlacement,
      scanAngles: [0.2],
      refineStartAngle: -0.04,
      timings: makePlanTimings(Boolean(cuePlacement), false),
    };
  }

  const { candidates, bestDirectScore, comboCount } = gatherAllCandidates(
    cue,
    workingBalls,
    ctx,
    tierCfg,
    legalTargets
  );

  if (
    ctx.gameType === 'nineBall' &&
    ctx.pushOutAvailable &&
    bestDirectScore < BOT_CONFIG.pushOut.offerScoreCutoff &&
    comboCount === 0 &&
    ctx.botStyle !== 'attacker'
  ) {
    const pushAngle = Math.atan2(CENTER_Y - cue.y, TABLE_WIDTH * 0.56 - cue.x);
    return {
      shot: { angle: pushAngle, power: 0.38, spinX: 0, spinY: -0.15 },
      calledPocketId: null,
      isPushOut: true,
      selectedKind: 'safety',
      cuePlacement,
      scanAngles: [candidates[0]?.angle ?? pushAngle + 0.35],
      refineStartAngle: pushAngle - 0.04,
      timings: makePlanTimings(Boolean(cuePlacement), true),
    };
  }

  const shortlistSize = ctx.shortlistOverride ?? tierCfg.physicsTries;
  const shortlist = candidates.slice(0, shortlistSize);
  const bestSafety = candidates.find((c) => c.kind === 'safety');
  if (bestSafety && !shortlist.includes(bestSafety)) {
    shortlist.push(bestSafety);
  }

  const cushionRequired = ctx.ruleSet?.cushionRequired ?? true;
  const spinXs = ctx.spinXChoicesOverride ?? tierCfg.spinXPresets;
  const spinYs = ctx.spinYChoicesOverride ?? tierCfg.spinYPresets;
  const boosts = ctx.powerBoostsOverride ?? tierCfg.powerMultipliers;
  const potWeight = ctx.potWeightOverride ?? 1;
  const posWeight = ctx.positionWeightOverride ?? 1;
  const safetyBonus = ctx.safetyBonusOverride ?? 0;

  const scoreEval = (
    cand: AimCandidate,
    evalSim: SimulatedShotEvaluation,
    sx: number,
    sy: number
  ): number => {
    const candidateBias =
      cand.score * (cand.kind === 'safety' ? 0.22 : 0.2 * potWeight);
    const sBias = cand.kind === 'safety' ? safetyBonus : 0;
    const posBonus =
      evalSim.score > 90 && evalSim.score < 900
        ? (evalSim.score - 100) * (posWeight - 1)
        : 0;
    const englishCost = Math.abs(sx) * 1.2 + Math.abs(sy) * 0.4;
    return evalSim.score + candidateBias + sBias + posBonus - englishCost;
  };

  let chosen = shortlist[0];
  let bestScore = -Infinity;
  let chosenPocketId: number | null = chosen.pocketId ?? null;
  let sliceStart = Date.now();
  const nonSafetyRanked: Array<{ cand: AimCandidate; score: number }> = [];

  const maybeYield = async (): Promise<void> => {
    if (frameBudgetMs > 0 && Date.now() - sliceStart >= frameBudgetMs) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      sliceStart = Date.now();
    }
  };

  const abortedFallback = (): BotTurnPlan => ({
    shot: {
      angle: chosen.angle,
      power: enforcePowerFloor(chosen.power, chosen.kind),
      spinX: chosen.spinX,
      spinY: chosen.spinY,
    },
    calledPocketId: chosenPocketId,
    selectedKind: chosen.kind,
    cuePlacement,
    scanAngles: [chosen.angle],
    refineStartAngle: chosen.angle,
    timings: makePlanTimings(
      Boolean(cuePlacement),
      chosen.spinX !== 0 || chosen.spinY !== 0
    ),
  });

  // Phase A: Fast neutral-spin sweep over every shortlisted candidate
  for (const cand of shortlist) {
    const powerTries = cand.kind === 'safety' ? [1.0, 1.15] : [1.0];
    let candBest = -Infinity;
    for (const boost of powerTries) {
      if (signal?.aborted) return abortedFallback();
      const power = enforcePowerFloor(cand.power * boost, cand.kind);
      const evalSim = evaluateShotWithPhysics(
        workingBalls,
        ctx.gameType,
        ctx.botGroup,
        { angle: cand.angle, power, spinX: 0, spinY: 0 },
        cushionRequired
      );
      const totalScore = scoreEval(cand, evalSim, 0, 0);
      if (totalScore > candBest) candBest = totalScore;
      if (totalScore > bestScore) {
        bestScore = totalScore;
        chosen = { ...cand, power, spinX: 0, spinY: 0 };
        chosenPocketId =
          cand.kind === 'safety'
            ? evalSim.detectedPocketId
            : evalSim.detectedPocketId ?? cand.pocketId ?? 2;
      }
      await maybeYield();
    }
    if (cand.kind !== 'safety') {
      nonSafetyRanked.push({ cand, score: candBest });
    }
  }

  // Phase B: Spin & power optimization on top 2 non-safety candidates
  nonSafetyRanked.sort((a, b) => b.score - a.score);
  const refineCandidates = nonSafetyRanked.slice(0, 2).map((r) => r.cand);
  for (const cand of refineCandidates) {
    for (const sx of spinXs) {
      for (const sy of spinYs) {
        for (const boost of boosts) {
          if (sx === 0 && sy === 0 && Math.abs(boost - 1.0) < 1e-6) continue;
          if (signal?.aborted) return abortedFallback();
          const power = enforcePowerFloor(cand.power * boost, cand.kind);
          const evalSim = evaluateShotWithPhysics(
            workingBalls,
            ctx.gameType,
            ctx.botGroup,
            { angle: cand.angle, power, spinX: sx, spinY: sy },
            cushionRequired
          );
          const totalScore = scoreEval(cand, evalSim, sx, sy);
          if (totalScore > bestScore) {
            bestScore = totalScore;
            chosen = { ...cand, power, spinX: sx, spinY: sy };
            chosenPocketId = evalSim.detectedPocketId ?? cand.pocketId ?? 2;
          }
          await maybeYield();
        }
      }
    }
  }

  const baseError =
    ctx.aimErrorRadOverride ?? tierCfg.aimJitterRad * (ctx.errorScale ?? 1);
  const strain = 1 + (1 - chosen.alignment) * 0.3;
  const finalAngle = chosen.angle + gaussianRandom() * baseError * strain;
  const powerNoise = 1 + gaussianRandom() * (ctx.powerJitterOverride ?? tierCfg.powerJitter);
  const finalPower = enforcePowerFloor(chosen.power * powerNoise, chosen.kind);

  const scanAngles = pickScanAngles(candidates, finalAngle, tierCfg.scanTargets);
  const refineOffset = (Math.random() < 0.5 ? 1 : -1) * (0.045 + Math.random() * 0.04);

  return {
    shot: {
      angle: finalAngle,
      power: finalPower,
      spinX: chosen.spinX,
      spinY: chosen.spinY,
    },
    calledPocketId: chosen.kind === 'safety' ? chosenPocketId : chosenPocketId ?? 2,
    selectedKind: chosen.kind,
    cuePlacement,
    scanAngles,
    refineStartAngle: finalAngle + refineOffset,
    timings: makePlanTimings(
      Boolean(cuePlacement),
      chosen.spinX !== 0 || chosen.spinY !== 0
    ),
  };
}

export function decideBotPushOutAccept(
  balls: Ball[],
  difficulty: BotTier,
  botStyle?: BotStyle
): boolean {
  const cue = balls.find((b) => b.id === 0);
  const lowest = getLowestNineBall(balls);
  if (!cue || !lowest) return true;
  const direct = findDirectPotCandidates(cue, [lowest], balls, {
    avoidScratch: true,
    highAccuracy: true,
  });
  const baseCutoff = BOT_CONFIG.pushOut.acceptCutoffByTier[difficulty] ?? 20;
  const styleOffset =
    botStyle === 'attacker' ? -6 : botStyle === 'defender' ? 6 : 0;
  return (direct[0]?.score ?? -999) >= baseCutoff + styleOffset;
}
