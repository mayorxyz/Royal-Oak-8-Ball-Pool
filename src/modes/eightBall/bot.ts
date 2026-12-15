import {
  getEightBallGroup as engineGetGroup,
  getEightBallLegalTargets as engineGetTargets,
  planBotTurn,
  rateEightBallShot,
  solveBotCuePlacement,
  type BotTurnPlan,
} from '../../ai/botEngine';
import type { Ball, ShotInput } from '../../core/types';
import type { BotTier, PlayerGroup, RuleSet } from '../types';

export const getEightBallGroup = engineGetGroup;
export const getEightBallLegalTargets = engineGetTargets;

/** Plays the shot on a copy of the table and rates the result via centralized botEngine. */
export function rateShot(balls: Ball[], group: PlayerGroup, shot: ShotInput): number {
  return rateEightBallShot(balls, group, shot);
}

export function planEightBallBotTurn(params: {
  balls: Ball[];
  botGroup: PlayerGroup;
  difficulty: BotTier;
  isBreak: boolean;
  errorScale: number;
  safetyEnabled?: boolean;
  snookerEnabled?: boolean;
  ruleSet?: RuleSet;
  hasBallInHand?: boolean;
  kitchenOnly?: boolean;
}): BotTurnPlan {
  return planBotTurn(
    {
      balls: params.balls,
      gameType: 'eightBall',
      botGroup: params.botGroup,
      difficulty: params.difficulty,
      isBreak: params.isBreak,
      errorScale: params.errorScale,
      safetyEnabled: params.safetyEnabled,
      snookerEnabled: params.snookerEnabled,
      ruleSet: params.ruleSet,
    },
    {
      hasBallInHand: params.hasBallInHand,
      kitchenOnly: params.kitchenOnly,
    }
  );
}

export function computeEightBallBotShot(params: {
  balls: Ball[];
  botGroup: PlayerGroup;
  difficulty: BotTier;
  isBreak: boolean;
  errorScale: number;
  safetyEnabled?: boolean;
  snookerEnabled?: boolean;
  ruleSet?: RuleSet;
}): { shot: ShotInput; calledPocketId: number | null } {
  const plan = planEightBallBotTurn(params);
  return {
    shot: plan.shot,
    calledPocketId: plan.calledPocketId,
  };
}

export function eightBallBotPlaceCueBall(
  balls: Ball[],
  botGroup: PlayerGroup,
  kitchenOnly: boolean
): { x: number; y: number } {
  return solveBotCuePlacement(balls, 'eightBall', botGroup, kitchenOnly);
}