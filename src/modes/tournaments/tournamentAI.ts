import {
  AimCandidate,
  chooseBotCuePlacement,
  findBankShotCandidates,
  findComboCandidates,
  findDirectPotCandidates,
  findSafetyCandidate,
  isSegmentClear,
} from '../../core/aiming';
import { BALL_RADIUS, CENTER_Y, TABLE_WIDTH } from '../../core/constants';
import { Ball, ShotInput } from '../../core/types';
import {
  getEightBallLegalTargets,
  rateShot as rateEightBallShot,
} from '../eightBall/bot';
import {
  getLowestNineBall,
  rateShot as rateNineBallShot,
} from '../nineBall/bot';
import type { PlayerGroup, PoolVariant } from '../types';
import type { BotStyle } from './types';

export interface TournamentBotShotParams {
  balls: Ball[];
  gameType: PoolVariant;
  botGroup: PlayerGroup;
  tournamentIndex: number; // 1..6
  roundIndex: number; // 0..totalRounds-1
  totalRounds: number;
  botStyle: BotStyle;
  botRating: number;
  isBreak: boolean;
  pushOutAvailable?: boolean;
  signal?: AbortSignal;
  /** Time-slice budget in ms before yielding back to UI loop (0 = no yield for fast unit tests). */
  frameBudgetMs?: number;
}

export interface TournamentBotShotResult {
  shot: ShotInput;
  calledPocketId: number | null;
  isPushOut?: boolean;
  selectedKind: AimCandidate['kind'] | 'break';
  aimErrorRad: number;
  thinkDelayMs: number;
}

function gaussianRandom(): number {
  const u1 = Math.max(1e-7, Math.random());
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(-2.2, Math.min(2.2, z));
}

/**
 * Scales aim error smoothly from ~0.004 rad (Tournament 1 Round 1)
 * down to 0.0003 rad (Tournament 6 Final). Never uses easy/hobbyist error floors.
 */
export function computeTournamentAimErrorRad(
  tournamentIndex: number,
  roundIndex: number,
  totalRounds: number,
  botRating = 80
): number {
  const tClamped = Math.max(1, Math.min(6, tournamentIndex));
  const roundFrac = totalRounds > 1 ? Math.max(0, Math.min(1, roundIndex / (totalRounds - 1))) : 0;
  // Smooth progression 0.0 (T1 R1) -> 1.0 (T6 Final)
  const p = Math.max(0, Math.min(1, (tClamped - 1 + roundFrac * 0.85) / 5.85));
  const base = 0.004 * Math.pow(0.0003 / 0.004, p);
  // Subtle rating modulation (+/- 8%) while guarding exact bounds
  const ratingFactor = 1 - ((Math.max(60, Math.min(99, botRating)) - 80) / 100) * 0.2;
  return Math.max(0.0003, Math.min(0.0042, base * ratingFactor));
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function cloneBallsForSim(balls: Ball[]): Ball[] {
  return balls.map((b) => ({
    ...b,
    orientation: [...b.orientation],
  }));
}

function getStyleThresholds(style: BotStyle, tournamentIndex: number) {
  const tierBoost = (tournamentIndex - 1) * 1.6;
  if (style === 'attacker') {
    return {
      safetyCutoff: 12 + tierBoost * 0.4,
      safetyBonus: -8,
      potWeight: 1.15,
      positionWeight: 0.9,
      spinYChoices: [0, 0.72, -0.55],
      spinXChoices: [0, -0.42, 0.42],
      powerBoosts: [1.0, 1.16],
      shortlistSize: Math.min(6, 3 + Math.floor(tournamentIndex / 2)),
    };
  }
  if (style === 'defender') {
    return {
      safetyCutoff: 34 + tierBoost,
      safetyBonus: 26,
      potWeight: 0.95,
      positionWeight: 1.05,
      spinYChoices: [0, -0.65, 0.48],
      spinXChoices: [0, -0.5, 0.5],
      powerBoosts: [0.94, 1.06],
      shortlistSize: Math.min(6, 3 + Math.floor(tournamentIndex / 2)),
    };
  }
  // 'position' specialist
  return {
    safetyCutoff: 24 + tierBoost * 0.7,
    safetyBonus: 10,
    potWeight: 1.0,
    positionWeight: 1.28,
    spinYChoices: [0, 0.78, -0.7, 0.3],
    spinXChoices: [0, -0.55, 0.55],
    powerBoosts: [0.92, 1.04, 1.18],
    shortlistSize: Math.min(7, 4 + Math.floor(tournamentIndex / 2)),
  };
}

export async function computeTournamentBotShotAsync(
  params: TournamentBotShotParams
): Promise<TournamentBotShotResult> {
  const {
    balls,
    gameType,
    botGroup,
    tournamentIndex,
    roundIndex,
    totalRounds,
    botStyle,
    botRating,
    isBreak,
    pushOutAvailable = false,
    signal,
    frameBudgetMs = 6,
  } = params;

  const aimErrorRad = computeTournamentAimErrorRad(
    tournamentIndex,
    roundIndex,
    totalRounds,
    botRating
  );

  // Sharp, confident think times (shorter on final sharks)
  const thinkBase = Math.max(700, 1250 - tournamentIndex * 85 - roundIndex * 40);
  const thinkDelayMs = thinkBase + Math.random() * 450;

  const cue = balls.find((b) => b.id === 0);
  if (!cue || cue.pocketed) {
    return {
      shot: { angle: 0, power: 0.75, spinX: 0, spinY: 0 },
      calledPocketId: 2,
      selectedKind: 'direct',
      aimErrorRad,
      thinkDelayMs,
    };
  }

  // Opening break shot
  if (isBreak) {
    const target =
      gameType === 'nineBall'
        ? getLowestNineBall(balls)
        : balls.find((b) => !b.pocketed && b.id !== 0);
    const baseAngle = target ? Math.atan2(target.y - cue.y, target.x - cue.x) : 0;
    const breakPower = Math.min(0.98, 0.89 + tournamentIndex * 0.015);
    const breakSpinX = botStyle === 'attacker' ? 0.18 : 0;
    const breakSpinY = botStyle === 'position' ? -0.18 : -0.08;
    return {
      shot: {
        angle: baseAngle + gaussianRandom() * Math.min(0.008, aimErrorRad * 2),
        power: breakPower,
        spinX: breakSpinX,
        spinY: breakSpinY,
      },
      calledPocketId: null,
      selectedKind: 'break',
      aimErrorRad,
      thinkDelayMs,
    };
  }

  const legalTargets =
    gameType === 'nineBall'
      ? (() => {
          const low = getLowestNineBall(balls);
          return low ? [low] : [];
        })()
      : getEightBallLegalTargets(balls, botGroup);

  if (legalTargets.length === 0) {
    return {
      shot: { angle: 0, power: 0.55, spinX: 0, spinY: 0 },
      calledPocketId: null,
      selectedKind: 'safety',
      aimErrorRad,
      thinkDelayMs,
    };
  }

  const styleCfg = getStyleThresholds(botStyle, tournamentIndex);

  const direct = findDirectPotCandidates(cue, legalTargets, balls, {
    avoidScratch: true,
    highAccuracy: true,
  });

  const combos =
    gameType === 'nineBall'
      ? (() => {
          const nine = balls.find((b) => b.id === 9 && !b.pocketed && !b.sinking);
          const low = legalTargets[0];
          return nine && low && nine.id !== low.id
            ? findComboCandidates(cue, [low], [nine], balls)
            : [];
        })()
      : findComboCandidates(cue, legalTargets, legalTargets, balls);

  const candidates: AimCandidate[] = [...direct, ...combos];
  const bestPotScore = candidates[0]?.score ?? -999;

  // Consider 9-ball push-out if table offers no reasonable direct pot
  if (
    gameType === 'nineBall' &&
    pushOutAvailable &&
    bestPotScore < 16 &&
    combos.length === 0 &&
    botStyle !== 'attacker'
  ) {
    const pushAngle = Math.atan2(CENTER_Y - cue.y, TABLE_WIDTH * 0.56 - cue.x);
    return {
      shot: { angle: pushAngle, power: 0.34, spinX: 0, spinY: -0.15 },
      calledPocketId: null,
      isPushOut: true,
      selectedKind: 'safety',
      aimErrorRad,
      thinkDelayMs,
    };
  }

  // Banks if direct shots look tough or attacker wants aggressive cut/bank
  if (candidates.length === 0 || bestPotScore < 26 || botStyle === 'attacker') {
    candidates.push(...findBankShotCandidates(cue, legalTargets, balls));
  }

  // Always include safety/snooker candidate when pot is below threshold or defender plays
  const snookerEnabled = tournamentIndex >= 2 || botStyle === 'defender';
  if (bestPotScore < styleCfg.safetyCutoff || candidates.length === 0 || botStyle === 'defender') {
    const safety = findSafetyCandidate(cue, legalTargets, balls, snookerEnabled);
    if (safety) candidates.push(safety);
  }

  // Legal contact fallback
  if (candidates.length === 0) {
    for (const target of legalTargets) {
      const dx = target.x - cue.x;
      const dy = target.y - cue.y;
      const clear = isSegmentClear(
        cue.x,
        cue.y,
        target.x,
        target.y,
        balls,
        [0, target.id],
        BALL_RADIUS * 1.75
      );
      candidates.push({
        targetId: target.id,
        pocketId: null,
        angle: Math.atan2(dy, dx),
        power: 0.42,
        spinX: 0,
        spinY: 0,
        score: (clear ? 12 : -45) - Math.hypot(dx, dy) * 0.02,
        alignment: 1,
        kind: 'safety',
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const shortlist = candidates.slice(0, styleCfg.shortlistSize);
  const safetyCand = candidates.find((c) => c.kind === 'safety');
  if (safetyCand && !shortlist.some((s) => s === safetyCand)) {
    shortlist.push(safetyCand);
  }

  const simBalls = cloneBallsForSim(balls);
  let chosen = shortlist[0];
  let bestScore = -Infinity;
  let sliceStart = Date.now();

  for (const cand of shortlist) {
    const spinXs = cand.kind === 'safety' ? [0] : styleCfg.spinXChoices;
    const spinYs =
      cand.kind === 'safety' ? [0, -0.35] : styleCfg.spinYChoices;
    const boosts = cand.kind === 'safety' ? [1.0] : styleCfg.powerBoosts;

    for (const sx of spinXs) {
      for (const sy of spinYs) {
        for (const boost of boosts) {
          if (signal?.aborted) {
            return {
              shot: {
                angle: chosen.angle,
                power: chosen.power,
                spinX: chosen.spinX,
                spinY: chosen.spinY,
              },
              calledPocketId: chosen.pocketId ?? 2,
              selectedKind: chosen.kind,
              aimErrorRad,
              thinkDelayMs,
            };
          }

          const power = Math.max(0.16, Math.min(0.96, cand.power * boost));
          const testShot: ShotInput = {
            angle: cand.angle,
            power,
            spinX: sx,
            spinY: sy,
          };

          const rawSimScore =
            gameType === 'nineBall'
              ? rateNineBallShot(simBalls, testShot)
              : rateEightBallShot(simBalls, botGroup, testShot);

          const candidateBias =
            cand.score * (cand.kind === 'safety' ? 0.25 : 0.2 * styleCfg.potWeight);
          const safetyBias = cand.kind === 'safety' ? styleCfg.safetyBonus : 0;
          const posBonus =
            rawSimScore > 90 && rawSimScore < 900
              ? (rawSimScore - 100) * (styleCfg.positionWeight - 1)
              : 0;

          // Subtle preference against extreme english unless it meaningfully improves outcome
          const englishPenalty = Math.abs(sx) * 1.4;
          const totalScore = rawSimScore + candidateBias + safetyBias + posBonus - englishPenalty;

          if (totalScore > bestScore) {
            bestScore = totalScore;
            chosen = {
              ...cand,
              power,
              spinX: sx,
              spinY: sy,
            };
          }

          if (frameBudgetMs > 0 && Date.now() - sliceStart >= frameBudgetMs) {
            await yieldToMainThread();
            sliceStart = Date.now();
          }
        }
      }
    }
  }

  // Apply realistic precision error (0.004 rad down to 0.0003 rad), no physics rigging
  const strain = 1 + (1 - chosen.alignment) * 0.35;
  const finalAngle = chosen.angle + gaussianRandom() * aimErrorRad * strain;
  const powerJitter = 1 + gaussianRandom() * (0.012 + aimErrorRad * 4.5);
  const finalPower = Math.max(0.15, Math.min(0.96, chosen.power * powerJitter));

  return {
    shot: {
      angle: finalAngle,
      power: finalPower,
      spinX: chosen.spinX,
      spinY: chosen.spinY,
    },
    calledPocketId: chosen.kind === 'safety' ? null : chosen.pocketId ?? 2,
    selectedKind: chosen.kind,
    aimErrorRad,
    thinkDelayMs,
  };
}

export function tournamentBotDecidePushOutAccept(
  balls: Ball[],
  botStyle: BotStyle
): boolean {
  const cue = balls.find((b) => b.id === 0);
  const lowest = getLowestNineBall(balls);
  if (!cue || !lowest) return true;
  const direct = findDirectPotCandidates(cue, [lowest], balls, {
    avoidScratch: true,
    highAccuracy: true,
  });
  const threshold = botStyle === 'attacker' ? 14 : botStyle === 'defender' ? 28 : 22;
  return (direct[0]?.score ?? -999) >= threshold;
}

export function tournamentBotPlaceCueBall(
  balls: Ball[],
  gameType: PoolVariant,
  botGroup: PlayerGroup,
  kitchenOnly: boolean
): { x: number; y: number } {
  const targets =
    gameType === 'nineBall'
      ? (() => {
          const low = getLowestNineBall(balls);
          return low ? [low] : [];
        })()
      : getEightBallLegalTargets(balls, botGroup);
  return chooseBotCuePlacement(balls, targets, kitchenOnly);
}
