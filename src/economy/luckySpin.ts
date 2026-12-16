import { ECONOMY_CONFIG } from './config';
import { getLocalDayKey } from './wallet';

export type SpinRewardKind =
  | 'coins'
  | 'boost_2x'
  | 'spin_token'
  | 'mystery_crate'
  | 'spotlight_skin'
  | 'club_xp';

export interface SpinSlice {
  id: string;
  label: string;
  shortLabel: string;
  kind: SpinRewardKind;
  amount: number;
  weight: number;
  color: string;
  textColor: string;
  skinCategory?: 'cue' | 'table' | 'balls';
  skinRarity?: 'rare' | 'epic';
}

export interface DailySpinWheelConfig {
  dayKey: string;
  dayOfWeek: number; // 0 (Sun) .. 6 (Sat)
  themeTitle: string;
  themeSubtitle: string;
  slices: SpinSlice[];
}

function hashDayKey(dayKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface DayThemeTemplate {
  title: string;
  subtitle: string;
  slices: Omit<SpinSlice, 'id' | 'color' | 'textColor'>[];
}

// 7 distinct 12-wedge daily reward schedules so each day offers packed, fresh prizes
const WEEKLY_THEMES: DayThemeTemplate[] = [
  // Sunday (0)
  {
    title: 'Sunday Grand Showcase',
    subtitle: 'Epic table & cue drops, double crates & $1,250 jackpot',
    slices: [
      { label: '1,250 Coins', shortLabel: '$1,250', kind: 'coins', amount: 1250, weight: 4 },
      { label: '100 Coins', shortLabel: '$100', kind: 'coins', amount: 100, weight: 18 },
      { label: 'Mystery Skin Crate', shortLabel: 'Crate', kind: 'mystery_crate', amount: 1, weight: 11 },
      { label: '150 Club XP', shortLabel: '+150 XP', kind: 'club_xp', amount: 150, weight: 12 },
      { label: 'Epic Table Drop', shortLabel: 'Epic Tbl', kind: 'spotlight_skin', amount: 1, weight: 5, skinCategory: 'table', skinRarity: 'epic' },
      { label: '2x Cash Boost', shortLabel: '2x Boost', kind: 'boost_2x', amount: 1, weight: 12 },
      { label: '400 Coins', shortLabel: '$400', kind: 'coins', amount: 400, weight: 9 },
      { label: 'Bonus Spin Token', shortLabel: '+1 Spin', kind: 'spin_token', amount: 1, weight: 7 },
      { label: 'Rare Cue Drop', shortLabel: 'Rare Cue', kind: 'spotlight_skin', amount: 1, weight: 7, skinCategory: 'cue', skinRarity: 'rare' },
      { label: '225 Coins', shortLabel: '$225', kind: 'coins', amount: 225, weight: 12 },
      { label: '2x Mystery Crates', shortLabel: '2x Crate', kind: 'mystery_crate', amount: 2, weight: 4 },
      { label: '750 Coins', shortLabel: '$750', kind: 'coins', amount: 750, weight: 6 },
    ],
  },
  // Monday (1)
  {
    title: 'Monday Bankroll Kickoff',
    subtitle: 'Stacked cash wedges, 2x boosters & starter rare skins',
    slices: [
      { label: '1,000 Coins', shortLabel: '$1,000', kind: 'coins', amount: 1000, weight: 5 },
      { label: '75 Coins', shortLabel: '$75', kind: 'coins', amount: 75, weight: 18 },
      { label: '2x Cash Boost', shortLabel: '2x Boost', kind: 'boost_2x', amount: 1, weight: 12 },
      { label: '200 Coins', shortLabel: '$200', kind: 'coins', amount: 200, weight: 14 },
      { label: 'Rare Cue Drop', shortLabel: 'Rare Cue', kind: 'spotlight_skin', amount: 1, weight: 7, skinCategory: 'cue', skinRarity: 'rare' },
      { label: '120 Club XP', shortLabel: '+120 XP', kind: 'club_xp', amount: 120, weight: 11 },
      { label: 'Bonus Spin Token', shortLabel: '+1 Spin', kind: 'spin_token', amount: 1, weight: 8 },
      { label: 'Mystery Skin Crate', shortLabel: 'Crate', kind: 'mystery_crate', amount: 1, weight: 8 },
      { label: '500 Coins', shortLabel: '$500', kind: 'coins', amount: 500, weight: 7 },
      { label: 'Rare Ball Set', shortLabel: 'Ball Set', kind: 'spotlight_skin', amount: 1, weight: 6, skinCategory: 'balls', skinRarity: 'rare' },
      { label: '+2 Spin Tokens', shortLabel: '+2 Spins', kind: 'spin_token', amount: 2, weight: 4 },
      { label: '325 Coins', shortLabel: '$325', kind: 'coins', amount: 325, weight: 10 },
    ],
  },
  // Tuesday (2)
  {
    title: 'Tuesday Cue & Felt Wheel',
    subtitle: 'Extra skin crates, rare cue/ball/table drops & cash',
    slices: [
      { label: 'Rare Ball Set', shortLabel: 'Ball Set', kind: 'spotlight_skin', amount: 1, weight: 8, skinCategory: 'balls', skinRarity: 'rare' },
      { label: '125 Coins', shortLabel: '$125', kind: 'coins', amount: 125, weight: 16 },
      { label: 'Mystery Skin Crate', shortLabel: 'Crate', kind: 'mystery_crate', amount: 1, weight: 12 },
      { label: '300 Coins', shortLabel: '$300', kind: 'coins', amount: 300, weight: 12 },
      { label: 'Rare Cue Drop', shortLabel: 'Rare Cue', kind: 'spotlight_skin', amount: 1, weight: 8, skinCategory: 'cue', skinRarity: 'rare' },
      { label: '90 Coins', shortLabel: '$90', kind: 'coins', amount: 90, weight: 14 },
      { label: 'Bonus Spin Token', shortLabel: '+1 Spin', kind: 'spin_token', amount: 1, weight: 8 },
      { label: '650 Coins', shortLabel: '$650', kind: 'coins', amount: 650, weight: 6 },
      { label: 'Rare Table Drop', shortLabel: 'Rare Tbl', kind: 'spotlight_skin', amount: 1, weight: 7, skinCategory: 'table', skinRarity: 'rare' },
      { label: '2x Cash Boost', shortLabel: '2x Boost', kind: 'boost_2x', amount: 1, weight: 10 },
      { label: '200 Club XP', shortLabel: '+200 XP', kind: 'club_xp', amount: 200, weight: 9 },
      { label: '2x Mystery Crates', shortLabel: '2x Crate', kind: 'mystery_crate', amount: 2, weight: 4 },
    ],
  },
  // Wednesday (3)
  {
    title: 'Midweek Double Boost',
    subtitle: 'Stacked 2x Cash Boost packs, spin tokens & $900 top wedge',
    slices: [
      { label: '2x Cash Boost (x2)', shortLabel: '2x (x2)', kind: 'boost_2x', amount: 2, weight: 8 },
      { label: '100 Coins', shortLabel: '$100', kind: 'coins', amount: 100, weight: 16 },
      { label: '+2 Spin Tokens', shortLabel: '+2 Spins', kind: 'spin_token', amount: 2, weight: 7 },
      { label: '225 Coins', shortLabel: '$225', kind: 'coins', amount: 225, weight: 13 },
      { label: '2x Cash Boost', shortLabel: '2x Boost', kind: 'boost_2x', amount: 1, weight: 13 },
      { label: '180 Club XP', shortLabel: '+180 XP', kind: 'club_xp', amount: 180, weight: 11 },
      { label: 'Mystery Skin Crate', shortLabel: 'Crate', kind: 'mystery_crate', amount: 1, weight: 8 },
      { label: '900 Coins', shortLabel: '$900', kind: 'coins', amount: 900, weight: 5 },
      { label: 'Epic Cue Drop', shortLabel: 'Epic Cue', kind: 'spotlight_skin', amount: 1, weight: 4, skinCategory: 'cue', skinRarity: 'epic' },
      { label: '450 Coins', shortLabel: '$450', kind: 'coins', amount: 450, weight: 8 },
      { label: 'Bonus Spin Token', shortLabel: '+1 Spin', kind: 'spin_token', amount: 1, weight: 9 },
      { label: '150 Coins', shortLabel: '$150', kind: 'coins', amount: 150, weight: 14 },
    ],
  },
  // Thursday (4)
  {
    title: 'Thursday Club Rally',
    subtitle: 'Mega Club XP surges, cash stacks & featured table drops',
    slices: [
      { label: '350 Club XP', shortLabel: '+350 XP', kind: 'club_xp', amount: 350, weight: 7 },
      { label: '110 Coins', shortLabel: '$110', kind: 'coins', amount: 110, weight: 16 },
      { label: 'Rare Table Drop', shortLabel: 'Rare Tbl', kind: 'spotlight_skin', amount: 1, weight: 8, skinCategory: 'table', skinRarity: 'rare' },
      { label: '180 Club XP', shortLabel: '+180 XP', kind: 'club_xp', amount: 180, weight: 13 },
      { label: '425 Coins', shortLabel: '$425', kind: 'coins', amount: 425, weight: 10 },
      { label: '2x Cash Boost', shortLabel: '2x Boost', kind: 'boost_2x', amount: 1, weight: 11 },
      { label: 'Bonus Spin Token', shortLabel: '+1 Spin', kind: 'spin_token', amount: 1, weight: 8 },
      { label: 'Mystery Skin Crate', shortLabel: 'Crate', kind: 'mystery_crate', amount: 1, weight: 8 },
      { label: '850 Coins', shortLabel: '$850', kind: 'coins', amount: 850, weight: 5 },
      { label: '250 Club XP', shortLabel: '+250 XP', kind: 'club_xp', amount: 250, weight: 10 },
      { label: 'Epic Ball Set', shortLabel: 'Epic Ball', kind: 'spotlight_skin', amount: 1, weight: 5, skinCategory: 'balls', skinRarity: 'epic' },
      { label: '250 Coins', shortLabel: '$250', kind: 'coins', amount: 250, weight: 12 },
    ],
  },
  // Friday (5)
  {
    title: 'Friday High-Roller Vault',
    subtitle: '$1,500 vault jackpot, Epic Cue drop & stacked cash wedges',
    slices: [
      { label: '1,500 Coins', shortLabel: '$1,500', kind: 'coins', amount: 1500, weight: 3 },
      { label: '150 Coins', shortLabel: '$150', kind: 'coins', amount: 150, weight: 18 },
      { label: '450 Coins', shortLabel: '$450', kind: 'coins', amount: 450, weight: 10 },
      { label: '2x Cash Boost', shortLabel: '2x Boost', kind: 'boost_2x', amount: 1, weight: 12 },
      { label: 'Epic Cue Drop', shortLabel: 'Epic Cue', kind: 'spotlight_skin', amount: 1, weight: 5, skinCategory: 'cue', skinRarity: 'epic' },
      { label: '275 Coins', shortLabel: '$275', kind: 'coins', amount: 275, weight: 13 },
      { label: 'Mystery Skin Crate', shortLabel: 'Crate', kind: 'mystery_crate', amount: 1, weight: 9 },
      { label: 'Bonus Spin Token', shortLabel: '+1 Spin', kind: 'spin_token', amount: 1, weight: 8 },
      { label: '800 Coins', shortLabel: '$800', kind: 'coins', amount: 800, weight: 6 },
      { label: '2x Cash Boost (x2)', shortLabel: '2x (x2)', kind: 'boost_2x', amount: 2, weight: 6 },
      { label: '220 Club XP', shortLabel: '+220 XP', kind: 'club_xp', amount: 220, weight: 9 },
      { label: '+2 Spin Tokens', shortLabel: '+2 Spins', kind: 'spin_token', amount: 2, weight: 5 },
    ],
  },
  // Saturday (6)
  {
    title: 'Saturday Championship Spin',
    subtitle: 'Double crates, Epic Ball & Table drops & $1,200 cash prize',
    slices: [
      { label: 'Mystery Skin Crate', shortLabel: 'Crate', kind: 'mystery_crate', amount: 1, weight: 11 },
      { label: '140 Coins', shortLabel: '$140', kind: 'coins', amount: 140, weight: 16 },
      { label: 'Epic Ball Set', shortLabel: 'Epic Ball', kind: 'spotlight_skin', amount: 1, weight: 6, skinCategory: 'balls', skinRarity: 'epic' },
      { label: '350 Coins', shortLabel: '$350', kind: 'coins', amount: 350, weight: 12 },
      { label: '2x Cash Boost', shortLabel: '2x Boost', kind: 'boost_2x', amount: 1, weight: 12 },
      { label: '250 Club XP', shortLabel: '+250 XP', kind: 'club_xp', amount: 250, weight: 10 },
      { label: '1,200 Coins', shortLabel: '$1,200', kind: 'coins', amount: 1200, weight: 4 },
      { label: 'Bonus Spin Token', shortLabel: '+1 Spin', kind: 'spin_token', amount: 1, weight: 8 },
      { label: 'Epic Table Drop', shortLabel: 'Epic Tbl', kind: 'spotlight_skin', amount: 1, weight: 5, skinCategory: 'table', skinRarity: 'epic' },
      { label: '600 Coins', shortLabel: '$600', kind: 'coins', amount: 600, weight: 7 },
      { label: '2x Mystery Crates', shortLabel: '2x Crate', kind: 'mystery_crate', amount: 2, weight: 4 },
      { label: '200 Coins', shortLabel: '$200', kind: 'coins', amount: 200, weight: 13 },
    ],
  },
];

// 12 high-contrast, crisp wedges harmonized with the app's dark/orange/emerald/navy aesthetic
const SLICE_PALETTE: Array<{ bg: string; fg: string }> = [
  { bg: '#F05A1A', fg: '#FFFFFF' },
  { bg: '#14151A', fg: '#FFFFFF' },
  { bg: '#FFFFFF', fg: '#111111' },
  { bg: '#15803D', fg: '#FFFFFF' },
  { bg: '#F4F4F6', fg: '#111111' },
  { bg: '#1D4ED8', fg: '#FFFFFF' },
  { bg: '#FFF1EA', fg: '#C2410C' },
  { bg: '#27272A', fg: '#FFFFFF' },
  { bg: '#D97706', fg: '#FFFFFF' },
  { bg: '#ECFEFF', fg: '#0F766E' },
  { bg: '#7C3AED', fg: '#FFFFFF' },
  { bg: '#FEF3C7', fg: '#92400E' },
];

export function getDailySpinWheel(date: Date = new Date()): DailySpinWheelConfig {
  const dayKey = getLocalDayKey(date);
  const dow = date.getDay();
  const template = WEEKLY_THEMES[dow];
  const rng = createRng(hashDayKey(dayKey));

  // Scale coin amounts slightly on day-to-day rotation (+0%..+20% rounded cleanly) so consecutive weeks feel fresh
  const coinScale = 1 + Math.floor(rng() * 3) * 0.1;

  // Deterministic cyclic rotation of wedges by date hash so the top slot varies each day
  const rot = Math.floor(rng() * template.slices.length);
  const rotated = template.slices.map((_, i) => template.slices[(i + rot) % template.slices.length]);

  const slices: SpinSlice[] = rotated.map((raw, idx) => {
    const pal = SLICE_PALETTE[idx % SLICE_PALETTE.length];
    let amount = raw.amount;
    let label = raw.label;
    let shortLabel = raw.shortLabel;

    if (raw.kind === 'coins') {
      amount = Math.max(ECONOMY_CONFIG.roundTo, Math.round((raw.amount * coinScale) / 25) * 25);
      label = `$${amount.toLocaleString('en-US')}`;
      shortLabel = `$${amount.toLocaleString('en-US')}`;
    } else if (raw.kind === 'boost_2x') {
      label = label.replace(/Coin Boost/gi, 'Cash Boost');
    } else if (raw.kind === 'club_xp') {
      label = `${amount.toLocaleString('en-US')} Club XP`;
      shortLabel = `+${amount.toLocaleString('en-US')} XP`;
    }

    return {
      ...raw,
      id: `${dayKey}_slice_${idx}`,
      amount,
      label,
      shortLabel,
      color: pal.bg,
      textColor: pal.fg,
    };
  });

  return {
    dayKey,
    dayOfWeek: dow,
    themeTitle: template.title,
    themeSubtitle: template.subtitle,
    slices,
  };
}

export function getUpcomingSpinPreview(date: Date = new Date()): DailySpinWheelConfig {
  const tomorrow = new Date(date);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return getDailySpinWheel(tomorrow);
}

export function pickWeightedSpinSlice(
  wheel: DailySpinWheelConfig,
  randomFn: () => number = Math.random
): { index: number; slice: SpinSlice } {
  const totalWeight = wheel.slices.reduce((sum, s) => sum + Math.max(1, s.weight), 0);
  let r = randomFn() * totalWeight;
  for (let i = 0; i < wheel.slices.length; i++) {
    r -= Math.max(1, wheel.slices[i].weight);
    if (r <= 0) {
      return { index: i, slice: wheel.slices[i] };
    }
  }
  return { index: 0, slice: wheel.slices[0] };
}
