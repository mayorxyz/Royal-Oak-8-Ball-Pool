import {
  decideBotPushOutAccept,
  getLowestNineBall as engineGetLowest,
  planBotTurn,
  rateNineBallShot,
  solveBotCuePlacement,
  type BotTurnPlan,
} from '../../ai/botEngine';
import type { Ball, ShotInput } from '../../core/types';
import type { BotTier, PlayerGroup, RuleSet } from '../types';

export const getLowestNineBall = engineGetLowest;

export function getNineBallLegalTargetIds(
  balls: Ball[],
  _playerGroup: PlayerGroup,
  _isBreak: boolean
): number[] {
  const lowest = getLowestNineBall(balls);
  return lowest ? [lowest.id] : [];
}

/** Plays the shot on a copy of the table and rates the result via centralized botEngine. */
export function rateShot(balls: Ball[], shot: ShotInput): number {
  return rateNineBallShot(balls, shot);
}

export function planNineBallBotTurn(params: {
  balls: Ball[];
  botGroup: PlayerGroup;
  difficulty: BotTier;
  isBreak: boolean;
  errorScale: number;
  safetyEnabled?: boolean;
  snookerEnabled?: boolean;
  ruleSet?: RuleSet;
  pushOutAvailable?: boolean;
  hasBallInHand?: boolean;
  kitchenOnly?: boolean;
}): BotTurnPlan {
  return planBotTurn(
    {
      balls: params.balls,
      gameType: 'nineBall',
      botGroup: params.botGroup,
      difficulty: params.difficulty,
      isBreak: params.isBreak,
      errorScale: params.errorScale,
      safetyEnabled: params.safetyEnabled,
      snookerEnabled: params.snookerEnabled,
      ruleSet: params.ruleSet,
      pushOutAvailable: params.pushOutAvailable,
    },
    {
      hasBallInHand: params.hasBallInHand,
      kitchenOnly: params.kitchenOnly,
    }
  );
}

export function computeNineBallBotShot(params: {
  balls: Ball[];
  botGroup: PlayerGroup;
  difficulty: BotTier;
  isBreak: boolean;
  errorScale: number;
  safetyEnabled?: boolean;
  snookerEnabled?: boolean;
  ruleSet?: RuleSet;
  pushOutAvailable?: boolean;
}): { shot: ShotInput; calledPocketId: number | null; isPushOut?: boolean } {
  const plan = planNineBallBotTurn(params);
  return {
    shot: plan.shot,
    calledPocketId: plan.calledPocketId,
    isPushOut: plan.isPushOut,
  };
}

export function botDecideNineBallPushOutAccept(balls: Ball[], difficulty: BotTier): boolean {
  return decideBotPushOutAccept(balls, difficulty);
}

export function nineBallBotPlaceCueBall(
  balls: Ball[],
  _botGroup: PlayerGroup,
  kitchenOnly: boolean
): { x: number; y: number } {
  return solveBotCuePlacement(balls, 'nineBall', null, kitchenOnly);
}