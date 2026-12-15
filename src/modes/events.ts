import { BotTier, ECONOMY_CONFIG } from '../economy/config';
import { getLocalDayKey } from '../economy/wallet';
import { PoolVariant } from '../modes/types';

export type EventFormat = 'daily_spotlight' | 'knockout_cup' | 'speed_blitz' | 'precision_run';

export interface EventMilestone {
  id: string;
  pointsRequired: number;
  rewardType: 'coins' | 'spin_token' | 'boost_2x' | 'mystery_crate';
  rewardAmount: number;
  label: string;
}

export interface LiveEventDef {
  id: string;
  title: string;
  subtitle: string;
  format: EventFormat;
  poolVariant: PoolVariant;
  botTier: BotTier;
  botName: string;
  tableSkinId: string;
  shotTimeSec: number;
  entryFee: number;
  winPoints: number;
  lossPoints: number;
  cleanBonusPoints: number;
  winCoinMultiplier: number;
  bracketRounds: number; // 1 for standard repeating, 3 for Knockout Cup
  cadenceLabel: string;
  endsInLabel: string;
  trophyName: string;
  rulesNote: string;
  milestones: EventMilestone[];
}

export interface EventProgressRecord {
  points: number;
  matchesPlayed: number;
  wins: number;
  bracketRound: number; // 1..bracketRounds
  claimedMilestoneIds: string[];
  trophyEarned: boolean;
}

function getDayNumber(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1);
  return Math.floor((date.getTime() - start.getTime()) / 86_400_000) + 1;
}

function formatTimeRemainingUntilMidnight(now: Date): string {
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const diffMin = Math.max(1, Math.floor((end.getTime() - now.getTime()) / 60_000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m left`;
}

function formatDaysLeftInWeek(now: Date): string {
  const day = now.getDay(); // 0=Sun..6=Sat
  const daysLeft = day === 0 ? 1 : 8 - day;
  if (daysLeft === 1) return formatTimeRemainingUntilMidnight(now);
  return `${daysLeft}d left`;
}

const DAILY_SPOTLIGHTS: Array<{
  title: string;
  subtitle: string;
  poolVariant: PoolVariant;
  botTier: BotTier;
  botName: string;
  tableSkinId: string;
  trophyName: string;
}> = [
  {
    title: 'Silver Classic Open',
    subtitle: '9-Ball rack showdown on the Silver Classic table',
    poolVariant: 'nineBall',
    botTier: 'medium',
    botName: 'Vega (Arcade Pro)',
    tableSkinId: 'table_silver_classic',
    trophyName: 'Silver Classic Ribbon',
  },
  {
    title: 'Arctic Frost Classic',
    subtitle: 'Crisp 8-Ball call-pocket duel on Arctic Frost cloth',
    poolVariant: 'eightBall',
    botTier: 'medium',
    botName: 'Freya (Alpine)',
    tableSkinId: 'table_arctic',
    trophyName: 'Arctic Crest Pin',
  },
  {
    title: 'Persian Court Gala',
    subtitle: 'High-stakes 8-Ball clash on gilded Persian crimson felt',
    poolVariant: 'eightBall',
    botTier: 'hard',
    botName: 'Julian (Imperial)',
    tableSkinId: 'table_persian',
    trophyName: 'Persian Court Seal',
  },
  {
    title: 'Parlor Burgundy Invitational',
    subtitle: 'Net-pocket 9-Ball match with bonus clearance points',
    poolVariant: 'nineBall',
    botTier: 'medium',
    botName: 'Kai (Harbor)',
    tableSkinId: 'table_burgundy',
    trophyName: 'Burgundy Anchor Cup',
  },
  {
    title: 'Camel Cashmere Shootout',
    subtitle: 'Warm cashmere baize 8-Ball clash with extra pot coin bonuses',
    poolVariant: 'eightBall',
    botTier: 'hard',
    botName: 'Mateo (Cantina)',
    tableSkinId: 'table_camel',
    trophyName: 'Cashmere Star',
  },
  {
    title: 'Platinum Telemetry Series',
    subtitle: 'Precision 9-Ball sprint on Platinum Circuit baize',
    poolVariant: 'nineBall',
    botTier: 'hard',
    botName: 'Soren (Platinum)',
    tableSkinId: 'table_platinum_circuit',
    trophyName: 'Platinum Circuit Badge',
  },
  {
    title: 'Emerald Cup Showcase',
    subtitle: 'Center-stage 8-Ball showcase with boosted coin payouts',
    poolVariant: 'eightBall',
    botTier: 'pro',
    botName: 'Elena (Grandmaster)',
    tableSkinId: 'table_emerald_cup',
    trophyName: 'Emerald Showcase Medallion',
  },
];

export function getEventCycleKey(date: Date = new Date()): string {
  // Milestones/daily cycle track by local calendar week + day so daily & weekly events persist appropriately
  const dayKey = getLocalDayKey(date);
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const weekNum = Math.ceil((getDayNumber(date) + startOfYear.getDay()) / 7);
  return `${dayKey}|W${date.getFullYear()}-${weekNum}`;
}

export function getLiveEvents(now: Date = new Date()): LiveEventDef[] {
  const dayNum = getDayNumber(now);
  const daily = DAILY_SPOTLIGHTS[dayNum % DAILY_SPOTLIGHTS.length];
  const dayKey = getLocalDayKey(now);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekKey = `W${now.getFullYear()}-${Math.ceil((getDayNumber(now) + startOfYear.getDay()) / 7)}`;
  const dailyEnds = formatTimeRemainingUntilMidnight(now);
  const weekEnds = formatDaysLeftInWeek(now);

  return [
    {
      id: `daily_spotlight_${dayKey}`,
      title: daily.title,
      subtitle: daily.subtitle,
      format: 'daily_spotlight',
      poolVariant: daily.poolVariant,
      botTier: daily.botTier,
      botName: daily.botName,
      tableSkinId: daily.tableSkinId,
      shotTimeSec: 30,
      entryFee: 0,
      winPoints: 100,
      lossPoints: 30,
      cleanBonusPoints: 40,
      winCoinMultiplier: 1.35,
      bracketRounds: 1,
      cadenceLabel: 'Daily Event',
      endsInLabel: dailyEnds,
      trophyName: daily.trophyName,
      rulesNote: 'Standard rack · +40 pts for zero-foul wins',
      milestones: [
        { id: 'm1', pointsRequired: 100, rewardType: 'coins', rewardAmount: 120, label: '120 Coins' },
        { id: 'm2', pointsRequired: 240, rewardType: 'spin_token', rewardAmount: 1, label: '+1 Lucky Spin' },
        { id: 'm3', pointsRequired: 400, rewardType: 'boost_2x', rewardAmount: 1, label: '2x Coin Boost' },
      ],
    },
    {
      id: `knockout_cup_${weekKey}`,
      title: 'Royal Knockout Cup',
      subtitle: 'Win 3 straight rounds (QF · SF · Final) to claim the cup',
      format: 'knockout_cup',
      poolVariant: 'eightBall',
      botTier: 'hard',
      botName: 'Knockout Rival',
      tableSkinId: 'table_gold_masters',
      shotTimeSec: 28,
      entryFee: 0,
      winPoints: 120,
      lossPoints: 25,
      cleanBonusPoints: 50,
      winCoinMultiplier: 1.5,
      bracketRounds: 3,
      cadenceLabel: 'Weekly Cup',
      endsInLabel: weekEnds,
      trophyName: 'Royal Knockout Cup',
      rulesNote: '3-round bracket · Escalating AI opponents each round',
      milestones: [
        { id: 'm1', pointsRequired: 120, rewardType: 'coins', rewardAmount: 150, label: '150 Coins' },
        { id: 'm2', pointsRequired: 280, rewardType: 'boost_2x', rewardAmount: 1, label: '2x Coin Boost' },
        { id: 'm3', pointsRequired: 450, rewardType: 'mystery_crate', rewardAmount: 1, label: 'Mystery Skin Crate' },
      ],
    },
    {
      id: `speed_blitz_${dayKey}`,
      title: 'Speed Pool Blitz',
      subtitle: '18-second shot clock 9-Ball sprint with 1.5x coin payouts',
      format: 'speed_blitz',
      poolVariant: 'nineBall',
      botTier: 'medium',
      botName: 'Dash (Blitz)',
      tableSkinId: 'table_arctic_trophy',
      shotTimeSec: 18,
      entryFee: 0,
      winPoints: 110,
      lossPoints: 30,
      cleanBonusPoints: 45,
      winCoinMultiplier: 1.5,
      bracketRounds: 1,
      cadenceLabel: 'Daily Blitz',
      endsInLabel: dailyEnds,
      trophyName: 'Blitz Chronograph',
      rulesNote: '18s fast clock · 9-Ball · +50% win coins',
      milestones: [
        { id: 'm1', pointsRequired: 110, rewardType: 'coins', rewardAmount: 100, label: '100 Coins' },
        { id: 'm2', pointsRequired: 220, rewardType: 'spin_token', rewardAmount: 1, label: '+1 Lucky Spin' },
        { id: 'm3', pointsRequired: 360, rewardType: 'coins', rewardAmount: 280, label: '280 Coins' },
      ],
    },
    {
      id: `precision_masters_${weekKey}`,
      title: 'Masters Precision Circuit',
      subtitle: 'Pro-level 8-Ball frames with zero-foul bonus multipliers',
      format: 'precision_run',
      poolVariant: 'eightBall',
      botTier: 'pro',
      botName: 'Sterling (Masters)',
      tableSkinId: 'table_obsidian_invitational',
      shotTimeSec: 32,
      entryFee: 0,
      winPoints: 140,
      lossPoints: 35,
      cleanBonusPoints: 60,
      winCoinMultiplier: 1.65,
      bracketRounds: 1,
      cadenceLabel: 'Weekly Pro',
      endsInLabel: weekEnds,
      trophyName: 'Obsidian Masters Crown',
      rulesNote: 'Pro opponent · Clean clearance awards +60 event pts',
      milestones: [
        { id: 'm1', pointsRequired: 140, rewardType: 'coins', rewardAmount: 180, label: '180 Coins' },
        { id: 'm2', pointsRequired: 300, rewardType: 'spin_token', rewardAmount: 2, label: '+2 Lucky Spins' },
        { id: 'm3', pointsRequired: 500, rewardType: 'mystery_crate', rewardAmount: 1, label: 'Mystery Skin Crate' },
      ],
    },
  ];
}

export function getLiveEventById(id: string | null | undefined, now: Date = new Date()): LiveEventDef | undefined {
  if (!id) return undefined;
  return getLiveEvents(now).find((e) => e.id === id);
}

export function getEffectiveEventTier(event: LiveEventDef, bracketRound: number): BotTier {
  if (event.format !== 'knockout_cup') return event.botTier;
  if (bracketRound <= 1) return 'medium';
  if (bracketRound === 2) return 'hard';
  return 'pro';
}

export function getEffectiveEventBotName(event: LiveEventDef, bracketRound: number): string {
  if (event.format !== 'knockout_cup') return event.botName;
  if (bracketRound <= 1) return 'QF · Liam';
  if (bracketRound === 2) return 'SF · Viktor';
  return 'Final · Sterling';
}

export function computeEventMatchReward(params: {
  event: LiveEventDef;
  won: boolean;
  ballsPocketedByUser: number;
  cleanClearance: boolean;
  breakAndRun: boolean;
  bracketRound: number;
}): {
  baseCoins: number;
  bonusCoins: number;
  totalCoins: number;
  pointsEarned: number;
} {
  const tier = getEffectiveEventTier(params.event, params.bracketRound);
  const winBase = ECONOMY_CONFIG.winReward[tier];
  if (!params.won) {
    const lossCoins = Math.round(winBase * ECONOMY_CONFIG.lossRewardRatio);
    return {
      baseCoins: lossCoins,
      bonusCoins: 0,
      totalCoins: lossCoins,
      pointsEarned: params.event.lossPoints,
    };
  }

  const scaledBase = Math.round(winBase * params.event.winCoinMultiplier);
  const bonusCoins =
    Math.max(0, params.ballsPocketedByUser) * ECONOMY_CONFIG.perBallPotted +
    (params.cleanClearance ? ECONOMY_CONFIG.cleanClearance : 0) +
    (params.breakAndRun ? ECONOMY_CONFIG.breakAndRun : 0);
  const pointsEarned =
    params.event.winPoints + (params.cleanClearance ? params.event.cleanBonusPoints : 0);

  return {
    baseCoins: scaledBase,
    bonusCoins,
    totalCoins: scaledBase + bonusCoins,
    pointsEarned,
  };
}
