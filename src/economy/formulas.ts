import { BotTier, ECONOMY_CONFIG } from './config';

export type EconomyRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CueStatProfile {
  aimLength: number;
  power: number;
  spin: number;
}

export interface PriceableItem {
  rarity: EconomyRarity;
  tierRank: number;
  countInRarity: number;
  cue?: CueStatProfile;
}

export interface MatchBonusStats {
  ballsPotted?: number;
  cleanClearance?: boolean;
  breakAndRun?: boolean;
}

export interface MatchRewardBreakdown {
  base: number;
  bonuses: number;
  total: number;
}

export interface MatchPayoutBreakdown extends MatchRewardBreakdown {
  prize: number;
  fee: number;
  net: number;
}

/**
 * Expected base + bonus earnings per match for a bot difficulty tier.
 * Uses assumedWinRate by default and assumes 3 balls potted + 10% clean clearance chance.
 */
export function avgEarnPerMatch(
  tier: BotTier,
  winRate: number = ECONOMY_CONFIG.assumedWinRate
): number {
  const win = ECONOMY_CONFIG.winReward[tier];
  const clampedWinRate = Math.max(0, Math.min(1, winRate));
  const baseExpected =
    clampedWinRate * win +
    (1 - clampedWinRate) * win * ECONOMY_CONFIG.lossRewardRatio;
  const estimatedBonus =
    3 * ECONOMY_CONFIG.perBallPotted + 0.1 * ECONOMY_CONFIG.cleanClearance;
  return baseExpected + estimatedBonus;
}

export function getReferenceEarn(): number {
  return avgEarnPerMatch('medium');
}

/**
 * Normalizes cue stats relative to the baseline cue (1.0 / 1.0 / 1.0)
 * against max upgrades (+0.65 aim, +0.16 power, +0.35 spin).
 */
export function statFactor(cue: CueStatProfile): number {
  const normAim = Math.max(0, (cue.aimLength - 1) / 0.65);
  const normPower = Math.max(0, (cue.power - 1) / 0.16);
  const normSpin = Math.max(0, (cue.spin - 1) / 0.35);
  const avgNormalized = (normAim + normPower + normSpin) / 3;
  return 1 + 0.8 * avgNormalized;
}

/**
 * Maps a 1-indexed tierRank within a rarity group (countInRarity items) to [0..1].
 */
export function rarityPosition(tierRank: number, countInRarity: number): number {
  if (countInRarity <= 1) return 0.5;
  const clamped = Math.max(1, Math.min(countInRarity, tierRank));
  return (clamped - 1) / (countInRarity - 1);
}

export function roundToIncrement(
  value: number,
  increment: number = ECONOMY_CONFIG.roundTo
): number {
  if (value <= 0) return 0;
  return Math.round(value / increment) * increment;
}

/**
 * Computes item coin price from target match count, medium reference earn,
 * and cue stat multiplier (if applicable).
 */
export function itemPrice(item: PriceableItem): number {
  if (item.rarity === 'common') return 0;

  const range = ECONOMY_CONFIG.targetMatches[item.rarity];
  const pos = rarityPosition(item.tierRank, item.countInRarity);
  const targetMatches = range[0] + (range[1] - range[0]) * pos;
  const statMult = item.cue ? statFactor(item.cue) : 1;

  return roundToIncrement(targetMatches * getReferenceEarn() * statMult);
}

/**
 * Computes base + bonus match reward (excluding entry fee prize).
 * On loss, only base loss reward is paid (no bonuses).
 */
export function matchReward(
  result: 'win' | 'loss',
  tier: BotTier,
  stats: MatchBonusStats = {}
): MatchRewardBreakdown {
  const winBase = ECONOMY_CONFIG.winReward[tier];
  if (result === 'loss') {
    const base = Math.round(winBase * ECONOMY_CONFIG.lossRewardRatio);
    return { base, bonuses: 0, total: base };
  }

  const balls = Math.max(0, stats.ballsPotted ?? 0);
  const bonuses =
    balls * ECONOMY_CONFIG.perBallPotted +
    (stats.cleanClearance ? ECONOMY_CONFIG.cleanClearance : 0) +
    (stats.breakAndRun ? ECONOMY_CONFIG.breakAndRun : 0);

  return {
    base: winBase,
    bonuses,
    total: winBase + bonuses,
  };
}

export function entryFee(tier: BotTier): number {
  return ECONOMY_CONFIG.winReward[tier] * ECONOMY_CONFIG.entryFeeMultiplier;
}

export function matchPrize(tier: BotTier): number {
  return Math.round(entryFee(tier) * ECONOMY_CONFIG.prizeMultiplier);
}

export function matchPayout(
  result: 'win' | 'loss',
  tier: BotTier,
  stats: MatchBonusStats = {}
): MatchPayoutBreakdown {
  const reward = matchReward(result, tier, stats);
  const fee = entryFee(tier);
  const prize = result === 'win' ? matchPrize(tier) : 0;
  const gross = reward.total + prize;
  return {
    ...reward,
    prize,
    fee,
    net: gross - fee,
  };
}

export function stageReward(
  world: number,
  stars: number,
  firstClear: boolean
): number {
  if (stars <= 0) return 0;
  const base = ECONOMY_CONFIG.careerStageBase * world;
  const extraStars = Math.max(0, Math.min(2, stars - 1));
  const withStars = base * (1 + extraStars * ECONOMY_CONFIG.starBonus);
  const finalAmount = firstClear ? withStars : withStars * ECONOMY_CONFIG.replayRatio;
  return Math.round(finalAmount);
}

export function worldCompletionBonus(world: number): number {
  return 5 * ECONOMY_CONFIG.careerStageBase * world;
}

export function unlockWalletThreshold(tier: BotTier): number {
  return entryFee(tier) * ECONOMY_CONFIG.unlockWalletMultiplier;
}

export function isTierUnlocked(wallet: number, tier: BotTier): boolean {
  return wallet >= unlockWalletThreshold(tier);
}

export function dailyLoginReward(streakDay: number): number {
  const table = ECONOMY_CONFIG.dailyLogin;
  const idx = ((Math.max(1, streakDay) - 1) % table.length + table.length) % table.length;
  return table[idx];
}
