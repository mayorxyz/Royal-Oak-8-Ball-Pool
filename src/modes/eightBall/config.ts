import { BotTier } from '../types';

export const EIGHT_BALL_CONFIG = {
  id: 'eightBall' as const,
  label: '8-Ball Tour',
  shortLabel: '8-Ball',
  description: 'Classic solids & stripes across 10 venues and escalating rules.',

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
    easy: { angle: 0.082, power: 0.17 },
    medium: { angle: 0.036, power: 0.09 },
    hard: { angle: 0.018, power: 0.05 },
    pro: { angle: 0.0085, power: 0.028 },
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
