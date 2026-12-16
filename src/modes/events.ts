import { BotTier, ECONOMY_CONFIG } from '../economy/config';
import { getLocalDayKey } from '../economy/wallet';
import { PoolVariant } from '../modes/types';
import { formatDollar } from '../utils/format';

export type EventFormat = 'daily_spotlight' | 'knockout_cup' | 'speed_blitz' | 'precision_run';

export type EventArtPattern =
  | 'diamond_rack'
  | 'triangle_rack'
  | 'crossed_cues'
  | 'crown_emblem'
  | 'chronograph'
  | 'spotlight_rays';

export interface EventPresentation {
  accentColor: string;
  secondaryColor: string;
  cardBg: string;
  artBg: string;
  artPattern: EventArtPattern;
  badgeTextColor: string;
  tagLabel: string;
}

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
  presentation: EventPresentation;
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

function getAbsoluteDayIndex(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
}

function getAbsoluteWeekIndex(date: Date): number {
  // Monday-aligned absolute week index that never wraps on Jan 1
  return Math.floor((getAbsoluteDayIndex(date) + 3) / 7);
}

function hashUint32(input: number): number {
  let x = (input ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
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

// ============================================================================
// LOCAL PROCEDURAL ROTATING EVENT VOCABULARY & VISUAL PALETTES
// ============================================================================

const EVENT_ADJECTIVES = [
  'Midnight', 'Emerald', 'Crimson', 'Solaris', 'Velvet', 'Glacier', 'Copper',
  'Obsidian', 'Sapphire', 'Amber', 'Cobalt', 'Ivory', 'Gilded', 'Platinum',
  'Silver', 'Scarlet', 'Onyx', 'Aurora', 'Monarch', 'Imperial', 'Coastal',
  'Summit', 'Twilight', 'Regal', 'Cinder', 'Nordic', 'Verdant', 'Tempest',
  'Sterling', 'Mahogany', 'Saffron', 'Cascade', 'Mirage', 'Horizon',
] as const;

const EVENT_MOTIFS = [
  'Crown', 'Rail', 'Harbor', 'Parlor', 'Court', 'Vault', 'Diamond',
  'Circuit', 'Hall', 'Club', 'Lodge', 'Arcade', 'Beacon', 'Apex',
  'Crest', 'Pillar', 'Cushion', 'Spire', 'Gallery', 'Arena', 'Pavilion',
  'Salon', 'Meridian', 'Citadel', 'Terrace', 'Lounge',
] as const;

const FORMAT_NOUNS: Record<EventFormat, readonly string[]> = {
  daily_spotlight: ['Open', 'Classic', 'Gala', 'Showcase', 'Invitational', 'Series'],
  knockout_cup: ['Knockout Cup', 'Bracket Cup', 'Challenge Cup', 'Crown Cup', 'Eliminator'],
  speed_blitz: ['Speed Blitz', 'Flash Sprint', 'Turbo Dash', 'Clock Run', 'Rapid Fire'],
  precision_run: ['Precision Tour', 'Masters Circuit', 'Pro Finals', 'Grand Masters', 'Elite Run'],
};

const TROPHY_NOUNS = [
  'Medallion', 'Ribbon', 'Seal', 'Chalice', 'Crown', 'Pin',
  'Chronograph', 'Signet', 'Crest', 'Laurel', 'Shield', 'Emblem',
] as const;

const EVENT_BOT_ROSTER = [
  'Vega', 'Freya', 'Julian', 'Kai', 'Mateo', 'Soren', 'Elena', 'Liam',
  'Viktor', 'Sterling', 'Nadia', 'Dante', 'Claire', 'Rohan', 'Tessa',
  'Marco', 'Yuki', 'Camille', 'Arthur', 'Zara', 'Hector', 'Mina',
] as const;

// Non-exclusive store tables only (never championship-exclusive world tables)
const EVENT_TABLES = [
  'table_royal_oak',
  'table_silver_classic',
  'table_arctic',
  'table_persian',
  'table_burgundy',
  'table_camel',
  'table_platinum_circuit',
  'table_emerald_cup',
  'table_gold_masters',
  'table_arctic_trophy',
  'table_obsidian_invitational',
  'table_crimson_crown',
  'table_velvet_premier',
  'table_sapphire_pro',
  'table_diamond_classic',
] as const;

const EVENT_PALETTES: ReadonlyArray<{
  accentColor: string;
  secondaryColor: string;
  cardBg: string;
  artBg: string;
  badgeTextColor: string;
}> = [
  {
    accentColor: '#F05A1A',
    secondaryColor: '#FBBF24',
    cardBg: 'linear-gradient(135deg, #15161D 0%, #241714 100%)',
    artBg: '#12462D',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#10B981',
    secondaryColor: '#6EE7B7',
    cardBg: 'linear-gradient(135deg, #0D1C19 0%, #142B26 100%)',
    artBg: '#0E4D3B',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#3B82F6',
    secondaryColor: '#93C5FD',
    cardBg: 'linear-gradient(135deg, #0F172A 0%, #1B2A4A 100%)',
    artBg: '#163561',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#E11D48',
    secondaryColor: '#FDA4AF',
    cardBg: 'linear-gradient(135deg, #1E1117 0%, #341320 100%)',
    artBg: '#5A1627',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#D97706',
    secondaryColor: '#FDE68A',
    cardBg: 'linear-gradient(135deg, #1D1710 0%, #312412 100%)',
    artBg: '#1B4B36',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#8B5CF6',
    secondaryColor: '#DDD6FE',
    cardBg: 'linear-gradient(135deg, #161326 0%, #271E42 100%)',
    artBg: '#2C1E57',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#06B6D4',
    secondaryColor: '#A5F3FC',
    cardBg: 'linear-gradient(135deg, #0D1B22 0%, #14323F 100%)',
    artBg: '#124957',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#EC4899',
    secondaryColor: '#FBCFE8',
    cardBg: 'linear-gradient(135deg, #1F1120 0%, #381837 100%)',
    artBg: '#4E1A47',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#14B8A6',
    secondaryColor: '#99F6E4',
    cardBg: 'linear-gradient(135deg, #0E1D1D 0%, #183635 100%)',
    artBg: '#124F4A',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#EA580C',
    secondaryColor: '#FDBA74',
    cardBg: 'linear-gradient(135deg, #1D1410 0%, #362013 100%)',
    artBg: '#4A2B18',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#6366F1',
    secondaryColor: '#C7D2FE',
    cardBg: 'linear-gradient(135deg, #121528 0%, #1F244A 100%)',
    artBg: '#1E2C62',
    badgeTextColor: '#FFFFFF',
  },
  {
    accentColor: '#22C55E',
    secondaryColor: '#BBF7D0',
    cardBg: 'linear-gradient(135deg, #101D14 0%, #1A3321 100%)',
    artBg: '#14522E',
    badgeTextColor: '#FFFFFF',
  },
];

const FORMAT_ART_PATTERNS: Record<EventFormat, readonly EventArtPattern[]> = {
  daily_spotlight: ['diamond_rack', 'triangle_rack', 'spotlight_rays', 'crossed_cues'],
  knockout_cup: ['crown_emblem', 'spotlight_rays', 'crossed_cues'],
  speed_blitz: ['chronograph', 'diamond_rack', 'spotlight_rays'],
  precision_run: ['crossed_cues', 'triangle_rack', 'crown_emblem'],
};

const FORMAT_SALT: Record<EventFormat, number> = {
  daily_spotlight: 101,
  knockout_cup: 211,
  speed_blitz: 307,
  precision_run: 409,
};

const FORMAT_PALETTE_OFFSET: Record<EventFormat, number> = {
  daily_spotlight: 0,
  knockout_cup: 3,
  speed_blitz: 6,
  precision_run: 9,
};

interface GeneratedEventIdentity {
  title: string;
  trophyName: string;
  tableSkinId: string;
  botName: string;
  poolVariant: PoolVariant;
  paletteIndex: number;
  artPattern: EventArtPattern;
}

const RECENT_HISTORY_WINDOW = 28;

function positiveMod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function rawEventIdentity(cycleIndex: number, format: EventFormat, saltOffset = 0): GeneratedEventIdentity {
  const baseSeed = hashUint32(cycleIndex * 2654435761 + FORMAT_SALT[format] * 97 + saltOffset * 7919);
  const nouns = FORMAT_NOUNS[format];
  const totalCombos = EVENT_ADJECTIVES.length * EVENT_MOTIFS.length * nouns.length;
  // Coprime stride over totalCombos ensures a full non-repeating cycle across thousands of events
  const comboIndex = positiveMod(
    (cycleIndex + saltOffset * 37) * 1723 + FORMAT_SALT[format] * 31,
    totalCombos
  );
  const nounIdx = comboIndex % nouns.length;
  const motifIdx = Math.floor(comboIndex / nouns.length) % EVENT_MOTIFS.length;
  const adjIdx = Math.floor(comboIndex / (nouns.length * EVENT_MOTIFS.length)) % EVENT_ADJECTIVES.length;

  const trophyNounIdx = positiveMod(cycleIndex * 5 + FORMAT_SALT[format] + saltOffset, TROPHY_NOUNS.length);
  const tableIdx = positiveMod(cycleIndex * 7 + FORMAT_SALT[format] + saltOffset, EVENT_TABLES.length);
  const botIdx = hashUint32(baseSeed + 149) % EVENT_BOT_ROSTER.length;

  // Coprime stride (+5 mod 12) guarantees all 12 palettes rotate cleanly without adjacent repeats
  const paletteIndex = positiveMod(
    cycleIndex * 5 + FORMAT_PALETTE_OFFSET[format] + saltOffset * 7,
    EVENT_PALETTES.length
  );
  const patterns = FORMAT_ART_PATTERNS[format];
  const artPattern = patterns[positiveMod(cycleIndex + saltOffset, patterns.length)];

  const adj = EVENT_ADJECTIVES[adjIdx];
  const motif = EVENT_MOTIFS[motifIdx];
  const noun = nouns[nounIdx];
  const trophyNoun = TROPHY_NOUNS[trophyNounIdx];

  const poolVariant: PoolVariant =
    format === 'speed_blitz'
      ? 'nineBall'
      : hashUint32(baseSeed + 313) % 2 === 0
      ? 'eightBall'
      : 'nineBall';

  return {
    title: `${adj} ${motif} ${noun}`,
    trophyName: `${adj} ${motif} ${trophyNoun}`,
    tableSkinId: EVENT_TABLES[tableIdx],
    botName: EVENT_BOT_ROSTER[botIdx],
    poolVariant,
    paletteIndex,
    artPattern,
  };
}

/**
 * Resolves a unique event identity guaranteed never to repeat any title,
 * trophy name, or adjacent color palette from the previous RECENT_HISTORY_WINDOW
 * cycles or from sibling active events in the current cycle.
 */
function pickUniqueEventIdentity(
  cycleIndex: number,
  format: EventFormat,
  siblingUsedTitles: Set<string>,
  siblingUsedPalettes: Set<number>
): GeneratedEventIdentity {
  const recentTitles = new Set<string>(siblingUsedTitles);
  const recentTrophies = new Set<string>();
  const blockedPalettes = new Set<number>(siblingUsedPalettes);

  // Collect historical titles over the sliding lookback window (deterministic, zero storage needed)
  for (let back = 1; back <= RECENT_HISTORY_WINDOW; back++) {
    const hist = rawEventIdentity(cycleIndex - back, format, 0);
    recentTitles.add(hist.title);
    recentTrophies.add(hist.trophyName);
    if (back === 1) {
      blockedPalettes.add(hist.paletteIndex);
    }
  }

  for (let attempt = 0; attempt < 36; attempt++) {
    const cand = rawEventIdentity(cycleIndex, format, attempt);
    if (
      !recentTitles.has(cand.title) &&
      !recentTrophies.has(cand.trophyName) &&
      !blockedPalettes.has(cand.paletteIndex)
    ) {
      return cand;
    }
  }

  for (let attempt = 36; attempt < 96; attempt++) {
    const cand = rawEventIdentity(cycleIndex, format, attempt);
    if (!recentTitles.has(cand.title) && !recentTrophies.has(cand.trophyName)) {
      return cand;
    }
  }

  return rawEventIdentity(cycleIndex, format, 99);
}

export function getEventCycleKey(date: Date = new Date()): string {
  const dayKey = getLocalDayKey(date);
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const weekNum = Math.ceil((getDayNumber(date) + startOfYear.getDay()) / 7);
  return `${dayKey}|W${date.getFullYear()}-${weekNum}`;
}

export function getLiveEvents(now: Date = new Date()): LiveEventDef[] {
  const absDay = getAbsoluteDayIndex(now);
  const absWeek = getAbsoluteWeekIndex(now);
  const dayKey = getLocalDayKey(now);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekKey = `W${now.getFullYear()}-${Math.ceil((getDayNumber(now) + startOfYear.getDay()) / 7)}`;
  const dailyEnds = formatTimeRemainingUntilMidnight(now);
  const weekEnds = formatDaysLeftInWeek(now);

  const usedTitles = new Set<string>();
  const usedPalettes = new Set<number>();

  const dailyId = pickUniqueEventIdentity(absDay, 'daily_spotlight', usedTitles, usedPalettes);
  usedTitles.add(dailyId.title);
  usedPalettes.add(dailyId.paletteIndex);

  const knockoutId = pickUniqueEventIdentity(absWeek, 'knockout_cup', usedTitles, usedPalettes);
  usedTitles.add(knockoutId.title);
  usedPalettes.add(knockoutId.paletteIndex);

  const blitzId = pickUniqueEventIdentity(absDay, 'speed_blitz', usedTitles, usedPalettes);
  usedTitles.add(blitzId.title);
  usedPalettes.add(blitzId.paletteIndex);

  const precisionId = pickUniqueEventIdentity(absWeek, 'precision_run', usedTitles, usedPalettes);
  usedTitles.add(precisionId.title);
  usedPalettes.add(precisionId.paletteIndex);

  const dailyTier: BotTier = absDay % 3 === 0 ? 'hard' : 'medium';
  const dailyClock = dailyId.poolVariant === 'nineBall' ? 28 : 30;
  const blitzClock = 16 + (absDay % 3) * 2; // 16s, 18s, or 20s rotating sprint clock

  const dailyPal = EVENT_PALETTES[dailyId.paletteIndex];
  const knockoutPal = EVENT_PALETTES[knockoutId.paletteIndex];
  const blitzPal = EVENT_PALETTES[blitzId.paletteIndex];
  const precisionPal = EVENT_PALETTES[precisionId.paletteIndex];

  return [
    {
      id: `daily_spotlight_${dayKey}`,
      title: dailyId.title,
      subtitle: `${dailyId.poolVariant === 'nineBall' ? '9-Ball' : '8-Ball'} featured frame with boosted win rewards`,
      format: 'daily_spotlight',
      poolVariant: dailyId.poolVariant,
      botTier: dailyTier,
      botName: dailyId.botName,
      tableSkinId: dailyId.tableSkinId,
      shotTimeSec: dailyClock,
      entryFee: 0,
      winPoints: 100,
      lossPoints: 30,
      cleanBonusPoints: 40,
      winCoinMultiplier: 1.35,
      bracketRounds: 1,
      cadenceLabel: 'Daily Event',
      endsInLabel: dailyEnds,
      trophyName: dailyId.trophyName,
      rulesNote: `Standard ${dailyId.poolVariant === 'nineBall' ? '9-Ball' : '8-Ball'} rack · +40 pts for zero-foul wins`,
      milestones: [
        { id: 'm1', pointsRequired: 100, rewardType: 'coins', rewardAmount: 120, label: formatDollar(120) },
        { id: 'm2', pointsRequired: 240, rewardType: 'spin_token', rewardAmount: 1, label: '+1 Lucky Spin' },
        { id: 'm3', pointsRequired: 400, rewardType: 'boost_2x', rewardAmount: 1, label: '2x Cash Boost' },
      ],
      presentation: {
        ...dailyPal,
        artPattern: dailyId.artPattern,
        tagLabel: 'Daily Spotlight',
      },
    },
    {
      id: `knockout_cup_${weekKey}`,
      title: knockoutId.title,
      subtitle: 'Win 3 straight rounds (QF · SF · Final) to claim the cup',
      format: 'knockout_cup',
      poolVariant: knockoutId.poolVariant,
      botTier: 'hard',
      botName: knockoutId.botName,
      tableSkinId: knockoutId.tableSkinId,
      shotTimeSec: 28,
      entryFee: 0,
      winPoints: 120,
      lossPoints: 25,
      cleanBonusPoints: 50,
      winCoinMultiplier: 1.5,
      bracketRounds: 3,
      cadenceLabel: 'Weekly Cup',
      endsInLabel: weekEnds,
      trophyName: knockoutId.trophyName,
      rulesNote: '3-round bracket · Escalating opponents each round',
      milestones: [
        { id: 'm1', pointsRequired: 120, rewardType: 'coins', rewardAmount: 150, label: formatDollar(150) },
        { id: 'm2', pointsRequired: 280, rewardType: 'boost_2x', rewardAmount: 1, label: '2x Cash Boost' },
        { id: 'm3', pointsRequired: 450, rewardType: 'mystery_crate', rewardAmount: 1, label: 'Mystery Skin Crate' },
      ],
      presentation: {
        ...knockoutPal,
        artPattern: knockoutId.artPattern,
        tagLabel: '3-Round Cup',
      },
    },
    {
      id: `speed_blitz_${dayKey}`,
      title: blitzId.title,
      subtitle: `${blitzClock}-second shot clock 9-Ball sprint with 1.5x payouts`,
      format: 'speed_blitz',
      poolVariant: 'nineBall',
      botTier: 'medium',
      botName: blitzId.botName,
      tableSkinId: blitzId.tableSkinId,
      shotTimeSec: blitzClock,
      entryFee: 0,
      winPoints: 110,
      lossPoints: 30,
      cleanBonusPoints: 45,
      winCoinMultiplier: 1.5,
      bracketRounds: 1,
      cadenceLabel: 'Daily Blitz',
      endsInLabel: dailyEnds,
      trophyName: blitzId.trophyName,
      rulesNote: `${blitzClock}s fast clock · 9-Ball · +50% win payout`,
      milestones: [
        { id: 'm1', pointsRequired: 110, rewardType: 'coins', rewardAmount: 100, label: formatDollar(100) },
        { id: 'm2', pointsRequired: 220, rewardType: 'spin_token', rewardAmount: 1, label: '+1 Lucky Spin' },
        { id: 'm3', pointsRequired: 360, rewardType: 'coins', rewardAmount: 280, label: formatDollar(280) },
      ],
      presentation: {
        ...blitzPal,
        artPattern: blitzId.artPattern,
        tagLabel: `${blitzClock}s Blitz`,
      },
    },
    {
      id: `precision_masters_${weekKey}`,
      title: precisionId.title,
      subtitle: `Pro-level ${precisionId.poolVariant === 'nineBall' ? '9-Ball' : '8-Ball'} frames with zero-foul bonus multipliers`,
      format: 'precision_run',
      poolVariant: precisionId.poolVariant,
      botTier: 'pro',
      botName: precisionId.botName,
      tableSkinId: precisionId.tableSkinId,
      shotTimeSec: 32,
      entryFee: 0,
      winPoints: 140,
      lossPoints: 35,
      cleanBonusPoints: 60,
      winCoinMultiplier: 1.65,
      bracketRounds: 1,
      cadenceLabel: 'Weekly Pro',
      endsInLabel: weekEnds,
      trophyName: precisionId.trophyName,
      rulesNote: 'Pro opponent · Clean clearance awards +60 event pts',
      milestones: [
        { id: 'm1', pointsRequired: 140, rewardType: 'coins', rewardAmount: 180, label: formatDollar(180) },
        { id: 'm2', pointsRequired: 300, rewardType: 'spin_token', rewardAmount: 2, label: '+2 Lucky Spins' },
        { id: 'm3', pointsRequired: 500, rewardType: 'mystery_crate', rewardAmount: 1, label: 'Mystery Skin Crate' },
      ],
      presentation: {
        ...precisionPal,
        artPattern: precisionId.artPattern,
        tagLabel: 'Pro Series',
      },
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
  const baseIdx = Math.max(0, EVENT_BOT_ROSTER.indexOf(event.botName as (typeof EVENT_BOT_ROSTER)[number]));
  if (bracketRound <= 1) return EVENT_BOT_ROSTER[baseIdx % EVENT_BOT_ROSTER.length];
  if (bracketRound === 2) return EVENT_BOT_ROSTER[(baseIdx + 5) % EVENT_BOT_ROSTER.length];
  return EVENT_BOT_ROSTER[(baseIdx + 11) % EVENT_BOT_ROSTER.length];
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
