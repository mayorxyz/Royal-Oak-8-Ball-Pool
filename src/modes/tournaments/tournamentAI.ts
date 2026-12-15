import {
  decideBotPushOutAccept,
  planBotTurnAsync,
  solveBotCuePlacement,
  type BotTurnPlan,
} from '../../ai/botEngine';
import type { AimCandidate } from '../../core/aiming';
import type { Ball, ShotInput } from '../../core/types';
import type { BotTier, PlayerGroup, PoolVariant } from '../types';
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
  hasBallInHand?: boolean;
  kitchenOnly?: boolean;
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
  plan: BotTurnPlan;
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
  const p = Math.max(0, Math.min(1, (tClamped - 1 + roundFrac * 0.85) / 5.85));
  const base = 0.004 * Math.pow(0.0003 / 0.004, p);
  const ratingFactor = 1 - ((Math.max(60, Math.min(99, botRating)) - 80) / 100) * 0.2;
  return Math.max(0.0003, Math.min(0.0042, base * ratingFactor));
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
    hasBallInHand = false,
    kitchenOnly = false,
    signal,
    frameBudgetMs = 6,
  } = params;

  const aimErrorRad = computeTournamentAimErrorRad(
    tournamentIndex,
    roundIndex,
    totalRounds,
    botRating
  );

  const thinkBase = Math.max(700, 1250 - tournamentIndex * 85 - roundIndex * 40);
  const thinkDelayMs = thinkBase + Math.random() * 450;
  const styleCfg = getStyleThresholds(botStyle, tournamentIndex);
  const difficulty: BotTier =
    tournamentIndex >= 5 ? 'pro' : tournamentIndex >= 3 ? 'hard' : 'medium';

  const plan = await planBotTurnAsync(
    {
      balls,
      gameType,
      botGroup,
      difficulty,
      isBreak,
      pushOutAvailable,
      botStyle,
      aimErrorRadOverride: aimErrorRad,
      powerJitterOverride: 0.012 + aimErrorRad * 4.5,
      shortlistOverride: styleCfg.shortlistSize,
      spinXChoicesOverride: styleCfg.spinXChoices,
      spinYChoicesOverride: styleCfg.spinYChoices,
      powerBoostsOverride: styleCfg.powerBoosts,
      safetyCutoffOverride: styleCfg.safetyCutoff,
      safetyBonusOverride: styleCfg.safetyBonus,
      potWeightOverride: styleCfg.potWeight,
      positionWeightOverride: styleCfg.positionWeight,
      snookerEnabled: tournamentIndex >= 2 || botStyle === 'defender',
    },
    {
      hasBallInHand,
      kitchenOnly,
      signal,
      frameBudgetMs,
    }
  );

  return {
    shot: plan.shot,
    calledPocketId: plan.calledPocketId,
    isPushOut: plan.isPushOut,
    selectedKind: plan.selectedKind,
    aimErrorRad,
    thinkDelayMs,
    plan,
  };
}

export function tournamentBotDecidePushOutAccept(
  balls: Ball[],
  botStyle: BotStyle
): boolean {
  return decideBotPushOutAccept(balls, 'hard', botStyle);
}

export function tournamentBotPlaceCueBall(
  balls: Ball[],
  gameType: PoolVariant,
  botGroup: PlayerGroup,
  kitchenOnly: boolean
): { x: number; y: number } {
  return solveBotCuePlacement(balls, gameType, botGroup, kitchenOnly);
}
