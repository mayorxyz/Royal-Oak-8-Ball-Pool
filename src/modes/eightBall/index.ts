import { HARD_MIN_SHOT_TIME_SEC, computeTourShotTimeSec } from '../../core/shotTimer';
import { GameMode } from '../types';
import {
  computeEightBallBotShot,
  eightBallBotPlaceCueBall,
} from './bot';
import { EIGHT_BALL_CONFIG } from './config';
import { getEightBallQuickPlayRuleSet, getEightBallRuleSet } from './ruleLevels';
import {
  computeEightBallStars,
  evaluateEightBallTurn,
  getEightBallLegalTargetIds,
  requiresEightBallPocketCall,
} from './rules';
import {
  EIGHT_BALL_STAGES,
  createEightBallQuickPlayRack,
  createEightBallStageRack,
  getEightBallStageById,
  getEightBallWorldStages,
} from './stages';
import { EIGHT_BALL_WORLDS, getEightBallWorld } from './worlds';

export const eightBallMode: GameMode = {
  id: EIGHT_BALL_CONFIG.id,
  label: EIGHT_BALL_CONFIG.label,
  shortLabel: EIGHT_BALL_CONFIG.shortLabel,
  description: EIGHT_BALL_CONFIG.description,
  worlds: EIGHT_BALL_WORLDS,
  stages: EIGHT_BALL_STAGES,
  getWorld: getEightBallWorld,
  getStage: getEightBallStageById,
  getWorldStages: getEightBallWorldStages,
  getRuleSetForStage: getEightBallRuleSet,
  getShotTimeForStage: (stageNum: number) =>
    computeTourShotTimeSec(
      stageNum,
      EIGHT_BALL_CONFIG.stageShotTimeMax,
      EIGHT_BALL_CONFIG.stageShotTimeMin
    ),
  getQuickPlayShotTime: (tier) =>
    Math.max(HARD_MIN_SHOT_TIME_SEC, EIGHT_BALL_CONFIG.quickPlayShotTime[tier]),
  getQuickPlayRuleSet: getEightBallQuickPlayRuleSet,
  createStageRack: createEightBallStageRack,
  createQuickPlayRack: createEightBallQuickPlayRack,
  getLegalTargetIds: getEightBallLegalTargetIds,
  requiresPocketCall: requiresEightBallPocketCall,
  evaluateTurn: evaluateEightBallTurn,
  computeStars: computeEightBallStars,
  computeBotShot: computeEightBallBotShot,
  botPlaceCueBall: eightBallBotPlaceCueBall,
};
