import { BotTier } from '../types';

export const NINE_BALL_CONFIG = {
  id: 'nineBall' as const,
  label: '9-Ball Tour',
  shortLabel: '9-Ball',
  description: 'Fast rotation pool — hit the lowest ball first, combo or run out to the 9.',

  // Shot timer (seconds, floor 15s enforced in core/shotTimer)
  stageShotTimeMax: 60,
  stageShotTimeMin: 15,
  quickPlayShotTime: {
    easy: 45,
    medium: 35,
    hard: 25,
    pro: 15,
  } as Record<BotTier, number>,

  // Bot difficulty tiers & error scaling
  tierCutoffs: {
    easyMax: 20,
    mediumMax: 45,
    hardMax: 75,
  },
  tierBaseError: {
    easy: { angle: 0.084, power: 0.17 },
    medium: { angle: 0.038, power: 0.095 },
    hard: { angle: 0.019, power: 0.052 },
    pro: { angle: 0.009, power: 0.028 },
  } as Record<BotTier, { angle: number; power: number }>,
  withinTierLerpDrop: 0.2,
  bossErrorMultiplier: 0.9,

  // Bot strategy unlocks
  safetyUnlockStage: 40,
  snookerUnlockStage: 70,
  botThinkMs: { min: 1000, max: 2400 },

  // Aim guide — full assist on every stage of every world
  guideMaxMultiplier: 1.0,
  guideMinMultiplier: 1.0,
  firstContactOnlyFromStage: 999,
  guideOffOnBossFromStage: 999,

  // Break ownership
  playerBreakMaxStage: 40,
  alternateBreakMaxStage: 70,
  botBreakBossFromStage: 71,

  // Quick Play standard rules
  quickPlayRuleLevel: 3 as const,
};
