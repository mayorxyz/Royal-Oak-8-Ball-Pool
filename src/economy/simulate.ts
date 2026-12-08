import { BALL_SET_SKINS, CUE_SKINS, Rarity, TABLE_SKINS, getPrice } from '../data/skins';
import { BotTier, ECONOMY_CONFIG } from './config';
import { dailyLoginReward, entryFee, isTierUnlocked, matchPayout } from './formulas';

export interface SimulationConfig {
  playersPerProfile: number;
  days: number;
  winRates: number[];
  matchesPerDayOptions: number[];
}

export interface SimulatedProfileResult {
  id: string;
  winRate: number;
  matchesPerDay: number;
  coinsEarnedPerDay: number;
  daysToFirstRare: number | null;
  daysToFirstEpic: number | null;
  daysToFirstLegendary: number | null;
  daysToBuyAll: number | null;
  finalWalletAvg: number;
  walletCurve: number[]; // length days + 1 (day 0..D)
}

export interface SimulationOutput {
  config: SimulationConfig;
  profiles: SimulatedProfileResult[];
  warnings: string[];
}

const DEFAULT_SIM_CONFIG: SimulationConfig = {
  playersPerProfile: 40,
  days: 60,
  winRates: [0.3, 0.5, 0.7],
  matchesPerDayOptions: [5, 15, 30],
};

function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface CatalogEntry {
  id: string;
  rarity: Rarity;
  price: number;
}

function getAllPurchasableItemsSorted(): CatalogEntry[] {
  const all: CatalogEntry[] = [
    ...CUE_SKINS.map((c) => ({ id: c.id, rarity: c.rarity, price: getPrice(c) })),
    ...TABLE_SKINS.map((t) => ({ id: t.id, rarity: t.rarity, price: getPrice(t) })),
    ...BALL_SET_SKINS.map((b) => ({ id: b.id, rarity: b.rarity, price: getPrice(b) })),
  ];
  return all.filter((x) => x.price > 0).sort((a, b) => a.price - b.price);
}

function chooseBestTier(wallet: number): BotTier | null {
  const tiers: BotTier[] = ['pro', 'hard', 'medium', 'easy'];
  for (const tier of tiers) {
    if (isTierUnlocked(wallet, tier) && wallet >= entryFee(tier)) {
      return tier;
    }
  }
  return null;
}

export function runEconomySimulation(
  partialConfig: Partial<SimulationConfig> = {}
): SimulationOutput {
  const config: SimulationConfig = {
    ...DEFAULT_SIM_CONFIG,
    ...partialConfig,
  };

  const catalog = getAllPurchasableItemsSorted();
  const totalCatalogCount = catalog.length;
  const easyFee = entryFee('easy');

  const profiles: SimulatedProfileResult[] = [];

  for (let wIdx = 0; wIdx < config.winRates.length; wIdx++) {
    for (let mIdx = 0; mIdx < config.matchesPerDayOptions.length; mIdx++) {
      const winRate = config.winRates[wIdx];
      const matchesPerDay = config.matchesPerDayOptions[mIdx];

      const curveSums = new Array<number>(config.days + 1).fill(0);
      let totalCoinsEarnedSum = 0;
      const rareDays: number[] = [];
      const epicDays: number[] = [];
      const legDays: number[] = [];
      const allDays: number[] = [];

      for (let p = 0; p < config.playersPerProfile; p++) {
        const rng = createRng(10007 + wIdx * 997 + mIdx * 313 + p * 79);
        let wallet = ECONOMY_CONFIG.startingCoins;
        let totalEarned = 0;
        const owned = new Set<string>();
        let firstRareDay: number | null = null;
        let firstEpicDay: number | null = null;
        let firstLegDay: number | null = null;
        let buyAllDay: number | null = null;

        curveSums[0] += wallet;

        for (let day = 1; day <= config.days; day++) {
          // 1. Daily login reward (assumed daily active player in sim)
          const daily = dailyLoginReward(day);
          wallet += daily;
          totalEarned += daily;

          let floorUsedToday = false;

          // 2. Play matchesPerDay matches
          for (let m = 0; m < matchesPerDay; m++) {
            const tier = chooseBestTier(wallet);
            if (!tier) {
              // Practice fallback up to daily cap
              wallet += ECONOMY_CONFIG.practiceReward;
              totalEarned += ECONOMY_CONFIG.practiceReward;
              continue;
            }

            const fee = entryFee(tier);
            wallet -= fee;

            const won = rng() < winRate;
            const ballsPotted = won ? 4 + Math.floor(rng() * 4) : Math.floor(rng() * 4);
            const cleanClearance = won && rng() < 0.1;
            const breakAndRun = won && rng() < 0.03;

            const payout = matchPayout(won ? 'win' : 'loss', tier, {
              ballsPotted,
              cleanClearance,
              breakAndRun,
            });
            const credited = payout.total + payout.prize;
            wallet += credited;
            totalEarned += credited;

            if (!won && wallet < easyFee && !floorUsedToday) {
              const topUp = easyFee - wallet;
              wallet += topUp;
              totalEarned += topUp;
              floorUsedToday = true;
            }
          }

          // 3. Buy next affordable skins in progression order (reserving easy entry fee so player stays solvent)
          for (const item of catalog) {
            if (owned.has(item.id)) continue;
            if (wallet - item.price >= easyFee) {
              wallet -= item.price;
              owned.add(item.id);
              if (item.rarity === 'rare' && firstRareDay === null) firstRareDay = day;
              if (item.rarity === 'epic' && firstEpicDay === null) firstEpicDay = day;
              if (item.rarity === 'legendary' && firstLegDay === null) firstLegDay = day;
              if (owned.size === totalCatalogCount && buyAllDay === null) buyAllDay = day;
            }
          }

          curveSums[day] += wallet;
        }

        totalCoinsEarnedSum += totalEarned;
        if (firstRareDay !== null) rareDays.push(firstRareDay);
        if (firstEpicDay !== null) epicDays.push(firstEpicDay);
        if (firstLegDay !== null) legDays.push(firstLegDay);
        if (buyAllDay !== null) allDays.push(buyAllDay);
      }

      const avg = (arr: number[]) =>
        arr.length > 0
          ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1))
          : null;

      profiles.push({
        id: `wr_${winRate}_m_${matchesPerDay}`,
        winRate,
        matchesPerDay,
        coinsEarnedPerDay: Math.round(totalCoinsEarnedSum / (config.playersPerProfile * config.days)),
        daysToFirstRare: avg(rareDays),
        daysToFirstEpic: avg(epicDays),
        daysToFirstLegendary: avg(legDays),
        daysToBuyAll: avg(allDays),
        finalWalletAvg: Math.round(curveSums[config.days] / config.playersPerProfile),
        walletCurve: curveSums.map((sum) => Math.round(sum / config.playersPerProfile)),
      });
    }
  }

  // Balance warnings on baseline profile: winRate = 0.5, matchesPerDay = 15
  const warnings: string[] = [];
  const baseline = profiles.find(
    (p) => Math.abs(p.winRate - 0.5) < 0.001 && p.matchesPerDay === 15
  );
  if (baseline) {
    if (baseline.daysToFirstLegendary !== null && baseline.daysToFirstLegendary < 5) {
      warnings.push(
        `Pacing warning: First legendary is reached in ${baseline.daysToFirstLegendary} days (< 5 days) at 50% win rate and 15 matches/day.`
      );
    } else if (baseline.daysToFirstLegendary === null || baseline.daysToFirstLegendary > 45) {
      warnings.push(
        `Pacing warning: First legendary takes ${
          baseline.daysToFirstLegendary !== null
            ? `${baseline.daysToFirstLegendary} days`
            : `more than ${config.days} days`
        } (> 45 days) at 50% win rate and 15 matches/day.`
      );
    }
  }

  return { config, profiles, warnings };
}
