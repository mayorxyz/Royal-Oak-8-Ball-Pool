import { HARD_MIN_SHOT_TIME_SEC, computeTourShotTimeSec } from '../../core/shotTimer';
import { GameMode } from '../types';
import {
  botDecideNineBallPushOutAccept,
  computeNineBallBotShot,
  getNineBallLegalTargetIds,
  nineBallBotPlaceCueBall,
} from './bot';
import { NINE_BALL_CONFIG } from './config';
import { getNineBallQuickPlayRuleSet, getNineBallRuleSet } from './ruleLevels';
import {
  computeNineBallStars,
  evaluateNineBallTurn,
  requiresNineBallPocketCall,
} from './rules';
import {
  NINE_BALL_STAGES,
  createNineBallQuickPlayRack,
  createNineBallStageRack,
  getNineBallStageById,
  getNineBallWorldStages,
} from './stages';
import { NINE_BALL_WORLDS, getNineBallWorld } from './worlds';

export const nineBallMode: GameMode = {
  id: NINE_BALL_CONFIG.id,
  label: NINE_BALL_CONFIG.label,
  shortLabel: NINE_BALL_CONFIG.shortLabel,
  description: NINE_BALL_CONFIG.description,
  worlds: NINE_BALL_WORLDS,
  stages: NINE_BALL_STAGES,
  getWorld: getNineBallWorld,
  getStage: getNineBallStageById,
  getWorldStages: getNineBallWorldStages,
  getRuleSetForStage: getNineBallRuleSet,
  getShotTimeForStage: (stageNum: number) =>
    computeTourShotTimeSec(
      stageNum,
      NINE_BALL_CONFIG.stageShotTimeMax,
      NINE_BALL_CONFIG.stageShotTimeMin
    ),
  getQuickPlayShotTime: (tier) =>
    Math.max(HARD_MIN_SHOT_TIME_SEC, NINE_BALL_CONFIG.quickPlayShotTime[tier]),
  getQuickPlayRuleSet: getNineBallQuickPlayRuleSet,
  createStageRack: createNineBallStageRack,
  createQuickPlayRack: createNineBallQuickPlayRack,
  getLegalTargetIds: getNineBallLegalTargetIds,
  requiresPocketCall: requiresNineBallPocketCall,
  evaluateTurn: evaluateNineBallTurn,
  computeStars: computeNineBallStars,
  computeBotShot: computeNineBallBotShot,
  botDecidePushOutAccept: botDecideNineBallPushOutAccept,
  botPlaceCueBall: nineBallBotPlaceCueBall,
};
