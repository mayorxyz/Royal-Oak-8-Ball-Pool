export type BotTier = 'easy' | 'medium' | 'hard' | 'pro';
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export const ECONOMY_CONFIG = {
  assumedWinRate: 0.5,
  winReward: {
    easy: 30,
    medium: 50,
    hard: 80,
    pro: 120,
  } as Record<BotTier, number>,
  lossRewardRatio: 0.25,
  perBallPotted: 5,
  cleanClearance: 20,
  breakAndRun: 15,
  careerStageBase: 100, // × world number
  replayRatio: 0.25,
  starBonus: 0.5, // per extra star above 1
  dailyLogin: [50, 75, 100, 125, 150, 200, 400] as readonly number[],
  achievements: {
    bronze: 100,
    silver: 250,
    gold: 500,
    platinum: 1000,
  } as Record<AchievementTier, number>,
  targetMatches: {
    common: 0,
    rare: [15, 25] as readonly [number, number],
    epic: [35, 50] as readonly [number, number],
    legendary: [80, 110] as readonly [number, number],
  },
  entryFeeMultiplier: 2,
  prizeMultiplier: 1.8,
  unlockWalletMultiplier: 3,
  practiceReward: 10,
  practiceDailyCap: 10,
  roundTo: 50,
  startingCoins: 250,
} as const;
