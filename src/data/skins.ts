import { itemPrice } from '../economy/formulas';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type CuePattern =
  | 'wood'
  | 'burl'
  | 'carbon'
  | 'pearl'
  | 'gloss'
  | 'shaft'
  | 'carbonshaft';

export type WrapStyle = 'linen' | 'leather' | 'irish' | 'rubber';
export type InlayStyle = 'dot' | 'diamond' | 'point' | 'spear' | 'ring';

export interface CueSegment {
  color: string;
  pattern: CuePattern;
}

export interface CueSkin {
  id: string;
  name: string;
  description: string;
  rarity: Rarity;
  tierRank: number;
  readonly price: number;
  // Gameplay stats (1.0 = baseline)
  aimLength: number;
  power: number;
  spin: number;
  // Legacy visual styling (kept for compatibility)
  buttColor: string;
  wrapColor: string;
  shaftColor: string;
  ferruleColor: string;
  accentColor: string;
  // Upgraded procedural cue rendering fields
  segments?: [CueSegment, CueSegment, CueSegment, CueSegment];
  wrapStyle?: WrapStyle;
  inlay?: InlayStyle;
  inlayColor?: string;
  ringColor?: string;
  tipColor?: string;
}

export interface TableClothSkin {
  id: string;
  name: string;
  description: string;
  rarity: Rarity;
  tierRank: number;
  readonly price: number;
  feltPrimary: string;
  feltSecondary: string;
  railWoodLight: string;
  railWoodDark: string;
  railTrim: string;
  pocketType?: 'drop' | 'net';
  centerLogo?: string;
  feltNoise?: number;
  vignette?: number;
}

export interface BallSetSkin {
  id: string;
  name: string;
  description: string;
  rarity: Rarity;
  tierRank: number;
  readonly price: number;
  cueBallColor: string;
  numberBadgeBg: string;
  stripeBandWidth: number;
  colors: Record<number, string>;
  finish?: 'gloss' | 'matte' | 'pearl' | 'metallic';
  numberFont?: 'sans' | 'mono';
  badgeRing?: string;
  cueBallMark?: 'none' | 'red-dot';
}

type RawCueSkin = Omit<CueSkin, 'price'>;
type RawTableSkin = Omit<TableClothSkin, 'price'>;
type RawBallSetSkin = Omit<BallSetSkin, 'price'>;

export function darkenHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const factor = Math.max(0, Math.min(1, 1 - amount));
  const r = Math.round(((num >> 16) & 255) * factor);
  const g = Math.round(((num >> 8) & 255) * factor);
  const b = Math.round((num & 255) * factor);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const RAW_CUE_SKINS: RawCueSkin[] = [
  {
    id: 'cue_maple_classic',
    name: 'House Maple',
    description: 'Reliable seasoned hardrock maple house cue with balanced response.',
    rarity: 'common',
    tierRank: 1,
    aimLength: 1.0,
    power: 1.0,
    spin: 1.0,
    buttColor: '#5c3317',
    wrapColor: '#1f1b18',
    shaftColor: '#e8d2ad',
    ferruleColor: '#f8fafc',
    accentColor: '#c29b61',
    segments: [
      { color: '#5c3317', pattern: 'wood' },
      { color: '#1f1b18', pattern: 'wood' },
      { color: '#5c3317', pattern: 'wood' },
      { color: '#e8d2ad', pattern: 'shaft' },
    ],
    wrapStyle: 'linen',
    inlay: 'dot',
    inlayColor: '#c29b61',
    ringColor: '#c29b61',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_ash_snooker',
    name: 'Ash Precision',
    description: 'Tight-grain ash shaft that extends your visual aim sightline.',
    rarity: 'rare',
    tierRank: 1,
    aimLength: 1.22,
    power: 1.04,
    spin: 1.08,
    buttColor: '#2c1e16',
    wrapColor: '#3b2d23',
    shaftColor: '#eddab7',
    ferruleColor: '#f8fafc',
    accentColor: '#d4af37',
    segments: [
      { color: '#2c1e16', pattern: 'wood' },
      { color: '#3b2d23', pattern: 'wood' },
      { color: '#2c1e16', pattern: 'wood' },
      { color: '#eddab7', pattern: 'shaft' },
    ],
    wrapStyle: 'leather',
    inlay: 'diamond',
    inlayColor: '#d4af37',
    ringColor: '#d4af37',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_walnut_break',
    name: 'Walnut Heavy',
    description: 'Forward-weighted American walnut butt built for authoritative breaks.',
    rarity: 'rare',
    tierRank: 2,
    aimLength: 1.15,
    power: 1.12,
    spin: 1.1,
    buttColor: '#432818',
    wrapColor: '#141414',
    shaftColor: '#e5caa0',
    ferruleColor: '#f8fafc',
    accentColor: '#b45309',
    segments: [
      { color: '#432818', pattern: 'wood' },
      { color: '#141414', pattern: 'wood' },
      { color: '#432818', pattern: 'wood' },
      { color: '#e5caa0', pattern: 'shaft' },
    ],
    wrapStyle: 'linen',
    inlay: 'ring',
    inlayColor: '#b45309',
    ringColor: '#b45309',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_carbon_strike',
    name: 'Carbon Strike',
    description: 'Woven carbon-fiber composite cue engineered for stiff, low-deflection energy transfer.',
    rarity: 'rare',
    tierRank: 3,
    aimLength: 1.2,
    power: 1.08,
    spin: 1.12,
    buttColor: '#1a1a1a',
    wrapColor: '#b91c1c',
    shaftColor: '#2a2a2a',
    ferruleColor: '#f8fafc',
    accentColor: '#cbd5e1',
    segments: [
      { color: '#1a1a1a', pattern: 'carbon' },
      { color: '#b91c1c', pattern: 'carbon' },
      { color: '#1a1a1a', pattern: 'carbon' },
      { color: '#2a2a2a', pattern: 'carbonshaft' },
    ],
    wrapStyle: 'rubber',
    inlay: 'ring',
    inlayColor: '#cbd5e1',
    ringColor: '#cbd5e1',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_desert_burl',
    name: 'Desert Burl',
    description: 'Figured amber burl wood paired with saddle-tan stitched leather wrap.',
    rarity: 'rare',
    tierRank: 4,
    aimLength: 1.26,
    power: 1.09,
    spin: 1.15,
    buttColor: '#8a5a2b',
    wrapColor: '#c2a073',
    shaftColor: '#e8d0a6',
    ferruleColor: '#f8fafc',
    accentColor: '#b8860b',
    segments: [
      { color: '#8a5a2b', pattern: 'burl' },
      { color: '#c2a073', pattern: 'burl' },
      { color: '#8a5a2b', pattern: 'burl' },
      { color: '#e8d0a6', pattern: 'shaft' },
    ],
    wrapStyle: 'leather',
    inlay: 'diamond',
    inlayColor: '#b8860b',
    ringColor: '#b8860b',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_ebony_pro',
    name: 'Ebony Master',
    description: 'Low-deflection laminated shaft with high spin transfer and deep grip.',
    rarity: 'epic',
    tierRank: 1,
    aimLength: 1.38,
    power: 1.1,
    spin: 1.25,
    buttColor: '#18181b',
    wrapColor: '#27272a',
    shaftColor: '#f0dfc2',
    ferruleColor: '#f8fafc',
    accentColor: '#d97706',
    segments: [
      { color: '#18181b', pattern: 'gloss' },
      { color: '#27272a', pattern: 'gloss' },
      { color: '#18181b', pattern: 'gloss' },
      { color: '#f0dfc2', pattern: 'shaft' },
    ],
    wrapStyle: 'leather',
    inlay: 'point',
    inlayColor: '#d97706',
    ringColor: '#d97706',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_ivory_point',
    name: 'Ivory Point',
    description: 'Cream maple forearm spliced with crisp obsidian points and warm linen wrap.',
    rarity: 'epic',
    tierRank: 2,
    aimLength: 1.42,
    power: 1.1,
    spin: 1.26,
    buttColor: '#efe6d2',
    wrapColor: '#1c1917',
    shaftColor: '#ead7b4',
    ferruleColor: '#f8fafc',
    accentColor: '#f8f1e0',
    segments: [
      { color: '#efe6d2', pattern: 'wood' },
      { color: '#1c1917', pattern: 'wood' },
      { color: '#efe6d2', pattern: 'wood' },
      { color: '#ead7b4', pattern: 'shaft' },
    ],
    wrapStyle: 'linen',
    inlay: 'point',
    inlayColor: '#111111',
    ringColor: '#f8f1e0',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_pearl_phantom',
    name: 'Pearl Phantom',
    description: 'Iridescent mother-of-pearl finish with slate-striped Irish linen grip.',
    rarity: 'epic',
    tierRank: 3,
    aimLength: 1.48,
    power: 1.12,
    spin: 1.3,
    buttColor: '#e9e6ee',
    wrapColor: '#f5f5f5',
    shaftColor: '#eddcc0',
    ferruleColor: '#f8fafc',
    accentColor: '#a1a1aa',
    segments: [
      { color: '#e9e6ee', pattern: 'pearl' },
      { color: '#f5f5f5', pattern: 'pearl' },
      { color: '#e9e6ee', pattern: 'pearl' },
      { color: '#eddcc0', pattern: 'shaft' },
    ],
    wrapStyle: 'irish',
    inlay: 'dot',
    inlayColor: '#c7d2fe',
    ringColor: '#a1a1aa',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_royal_oak',
    name: 'Royal Oak Tour',
    description: 'Hand-inlaid championship cue offering maximum sightline, power, and English.',
    rarity: 'legendary',
    tierRank: 1,
    aimLength: 1.58,
    power: 1.16,
    spin: 1.35,
    buttColor: '#2a1810',
    wrapColor: '#0f172a',
    shaftColor: '#f5e8cf',
    ferruleColor: '#f8fafc',
    accentColor: '#eab308',
    segments: [
      { color: '#2a1810', pattern: 'wood' },
      { color: '#0f172a', pattern: 'wood' },
      { color: '#2a1810', pattern: 'wood' },
      { color: '#f5e8cf', pattern: 'shaft' },
    ],
    wrapStyle: 'irish',
    inlay: 'spear',
    inlayColor: '#eab308',
    ringColor: '#eab308',
    tipColor: '#3b6ea5',
  },
  {
    id: 'cue_midnight_crown',
    name: 'Midnight Crown',
    description: 'Piano-black lacquered tour cue with navy leather wrap and gold spear inlays.',
    rarity: 'legendary',
    tierRank: 2,
    aimLength: 1.65,
    power: 1.16,
    spin: 1.35,
    buttColor: '#0a0a0a',
    wrapColor: '#1e2a4a',
    shaftColor: '#f3e4c6',
    ferruleColor: '#f8fafc',
    accentColor: '#e0b23a',
    segments: [
      { color: '#0a0a0a', pattern: 'gloss' },
      { color: '#1e2a4a', pattern: 'gloss' },
      { color: '#0a0a0a', pattern: 'gloss' },
      { color: '#f3e4c6', pattern: 'shaft' },
    ],
    wrapStyle: 'leather',
    inlay: 'spear',
    inlayColor: '#e0b23a',
    ringColor: '#e0b23a',
    tipColor: '#3b6ea5',
  },
];

function makeTable(cfg: {
  id: string;
  name: string;
  description: string;
  rarity: Rarity;
  tierRank: number;
  felt: string;
  wood: string;
  trim: string;
  pocketType: 'drop' | 'net';
  centerLogo?: string;
}): RawTableSkin {
  return {
    id: cfg.id,
    name: cfg.name,
    description: cfg.description,
    rarity: cfg.rarity,
    tierRank: cfg.tierRank,
    feltPrimary: cfg.felt,
    feltSecondary: darkenHex(cfg.felt, 0.2),
    railWoodLight: cfg.wood,
    railWoodDark: darkenHex(cfg.wood, 0.4),
    railTrim: cfg.trim,
    pocketType: cfg.pocketType,
    centerLogo: cfg.centerLogo,
    feltNoise: 0.05,
    vignette: 0.18,
  };
}

const RAW_TABLE_SKINS: RawTableSkin[] = [
  makeTable({
    id: 'table_emerald',
    name: 'Tournament Emerald',
    description: 'Traditional worsted wool billiard cloth framed in oiled walnut.',
    rarity: 'common',
    tierRank: 1,
    felt: '#145a3a',
    wood: '#5a321c',
    trim: '#b8924a',
    pocketType: 'drop',
  }),
  makeTable({
    id: 'table_navy',
    name: 'Championship Navy',
    description: 'High-contrast tournament slate blue cloth with dark mahogany rails.',
    rarity: 'rare',
    tierRank: 1,
    felt: '#1b3b5f',
    wood: '#472518',
    trim: '#cbd5e1',
    pocketType: 'drop',
  }),
  makeTable({
    id: 'table_burgundy',
    name: 'Parlor Burgundy',
    description: 'Classic English club claret felt paired with burnished cherry wood and net pockets.',
    rarity: 'rare',
    tierRank: 2,
    felt: '#6b1d28',
    wood: '#5c2c1d',
    trim: '#d4af37',
    pocketType: 'net',
  }),
  makeTable({
    id: 'table_arctic',
    name: 'Arctic Frost',
    description: 'Cool glacier-blue cloth framed in pale ash rails with brushed silver trim.',
    rarity: 'rare',
    tierRank: 3,
    felt: '#6fa8c7',
    wood: '#d9c9a8',
    trim: '#f8fafc',
    pocketType: 'drop',
  }),
  makeTable({
    id: 'table_plum',
    name: 'Velvet Plum',
    description: 'Deep aubergine baize paired with blackened ebony rails and gold hardware.',
    rarity: 'rare',
    tierRank: 4,
    felt: '#4a2357',
    wood: '#1a1210',
    trim: '#d4af37',
    pocketType: 'drop',
  }),
  makeTable({
    id: 'table_charcoal',
    name: 'Obsidian Slate',
    description: 'Low-glare charcoal tournament worsted cloth with smoked oak trim.',
    rarity: 'epic',
    tierRank: 1,
    felt: '#2a333d',
    wood: '#3f352e',
    trim: '#94a3b8',
    pocketType: 'drop',
  }),
  makeTable({
    id: 'table_camel',
    name: 'Camel Cashmere',
    description: 'Warm sand-toned championship baize with dark espresso walnut rails.',
    rarity: 'epic',
    tierRank: 2,
    felt: '#7d6342',
    wood: '#3d2518',
    trim: '#e2c07d',
    pocketType: 'drop',
  }),
  makeTable({
    id: 'table_crimson',
    name: 'Club Crimson',
    description: 'Rich scarlet cloth with warm teakwood rails and woven cord pocket nets.',
    rarity: 'epic',
    tierRank: 3,
    felt: '#a3202b',
    wood: '#b5733a',
    trim: '#f5deb3',
    pocketType: 'net',
  }),
  makeTable({
    id: 'table_grand_final',
    name: 'Grand Final',
    description: 'Signature deep teal championship cloth emblazoned with the Mayor Cup emblem.',
    rarity: 'legendary',
    tierRank: 1,
    felt: '#0f6a6a',
    wood: '#4a2a17',
    trim: '#e0b23a',
    pocketType: 'drop',
    centerLogo: 'MAYOR CUP',
  }),
];

function makeBallColors(
  arr: [string, string, string, string, string, string, string, string]
): Record<number, string> {
  return {
    1: arr[0],
    2: arr[1],
    3: arr[2],
    4: arr[3],
    5: arr[4],
    6: arr[5],
    7: arr[6],
    8: arr[7],
  };
}

const RAW_BALL_SET_SKINS: RawBallSetSkin[] = [
  {
    id: 'balls_classic',
    name: 'Classic Phenolic',
    description: 'Standard regulation tournament colors with crisp ivory number badges.',
    rarity: 'common',
    tierRank: 1,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f6f3ea',
    numberBadgeBg: '#f6f3ea',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#e0a916', '#1d4ed8', '#c8232c', '#5b21b6', '#d95b16', '#15803d', '#7f1d1d', '#18181b']),
  },
  {
    id: 'balls_tv_pro',
    name: 'Broadcast Pro',
    description: 'High-contrast television set with vibrant magenta 4 and salmon 7.',
    rarity: 'rare',
    tierRank: 1,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#ffffff',
    numberBadgeBg: '#ffffff',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#eab308', '#2563eb', '#dc2626', '#a21caf', '#ea580c', '#16a34a', '#9f3b26', '#111827']),
  },
  {
    id: 'balls_pastel',
    name: 'Pastel Lounge',
    description: 'Soft modern pastel palette with satin matte finish and warm cream core.',
    rarity: 'rare',
    tierRank: 2,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#fbfaf6',
    numberBadgeBg: '#fbfaf6',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#f6d77a', '#93b4f2', '#f2a1a1', '#c3a6ef', '#f7b98a', '#9fdcb4', '#d6a49a', '#3b3b46']),
  },
  {
    id: 'balls_matte_studio',
    name: 'Matte Studio',
    description: 'Satin anti-glare studio finish tuned for high-visibility under parlor lights.',
    rarity: 'rare',
    tierRank: 3,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f2f0ea',
    numberBadgeBg: '#f2f0ea',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#d9a520', '#3a5ba8', '#c0392b', '#6b4c9a', '#d0702c', '#2f8a57', '#8a3a2a', '#222222']),
  },
  {
    id: 'balls_vintage',
    name: 'Vintage Ivory',
    description: 'Warm antique-toned matte resin balls with muted heritage pigments.',
    rarity: 'rare',
    tierRank: 4,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#ebe2cc',
    numberBadgeBg: '#ebe2cc',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#c6922c', '#2b4c7e', '#9e2a2b', '#5a3d6b', '#b85c28', '#2d6a4f', '#6b2d26', '#23201e']),
  },
  {
    id: 'balls_pearl_gala',
    name: 'Pearl Gala',
    description: 'Lustrous pearlescent sheen framed by gold-rimmed number medallions.',
    rarity: 'epic',
    tierRank: 1,
    finish: 'pearl',
    numberFont: 'sans',
    badgeRing: '#c9a227',
    cueBallMark: 'none',
    cueBallColor: '#fdfbf7',
    numberBadgeBg: '#fdfbf7',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#e8b94a', '#4867c9', '#d64554', '#8a5fd0', '#ec8a4a', '#3aa06b', '#a04a3a', '#1a1a24']),
  },
  {
    id: 'balls_chrome_elite',
    name: 'Chrome Elite',
    description: 'Metallic tournament sheen with monospace numerals and pro red-dot cue ball.',
    rarity: 'legendary',
    tierRank: 1,
    finish: 'metallic',
    numberFont: 'mono',
    cueBallMark: 'red-dot',
    cueBallColor: '#f1f3f5',
    numberBadgeBg: '#f1f3f5',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#c9a227', '#2e5aa8', '#b8323a', '#6a3fa0', '#c9692a', '#2a8550', '#80322a', '#0e0e12']),
  },
];

function countByRarity<T extends { rarity: Rarity }>(items: readonly T[]): Record<Rarity, number> {
  const counts: Record<Rarity, number> = { common: 0, rare: 0, epic: 0, legendary: 0 };
  for (const it of items) counts[it.rarity] += 1;
  return counts;
}

const CUE_RARITY_COUNTS = countByRarity(RAW_CUE_SKINS);
const TABLE_RARITY_COUNTS = countByRarity(RAW_TABLE_SKINS);
const BALL_RARITY_COUNTS = countByRarity(RAW_BALL_SET_SKINS);

export type AnySkin =
  | CueSkin
  | TableClothSkin
  | BallSetSkin
  | RawCueSkin
  | RawTableSkin
  | RawBallSetSkin;

/**
 * Formula-driven price computation for any cue, table, or ball set skin.
 * Recomputes automatically from ECONOMY_CONFIG when called.
 */
export function getPrice(skin: AnySkin): number {
  const rarity: Rarity = skin.rarity ?? 'common';
  const tierRank = skin.tierRank ?? 1;

  if ('buttColor' in skin) {
    return itemPrice({
      rarity,
      tierRank,
      countInRarity: CUE_RARITY_COUNTS[rarity],
      cue: {
        aimLength: skin.aimLength,
        power: skin.power,
        spin: skin.spin,
      },
    });
  }

  if ('feltPrimary' in skin) {
    return itemPrice({
      rarity,
      tierRank,
      countInRarity: TABLE_RARITY_COUNTS[rarity],
    });
  }

  return itemPrice({
    rarity,
    tierRank,
    countInRarity: BALL_RARITY_COUNTS[rarity],
  });
}

function attachComputedPrice<T extends object>(target: T, source: AnySkin): T & { readonly price: number } {
  Object.defineProperty(target, 'price', {
    enumerable: true,
    configurable: true,
    get: () => getPrice(source),
  });
  return target as T & { readonly price: number };
}

export function migrateCueSkin(skin: RawCueSkin | CueSkin): Required<CueSkin> {
  const segments: [CueSegment, CueSegment, CueSegment, CueSegment] = skin.segments ?? [
    { color: skin.buttColor, pattern: 'wood' },
    { color: skin.wrapColor, pattern: 'wood' },
    { color: skin.buttColor, pattern: 'wood' },
    { color: skin.shaftColor, pattern: 'shaft' },
  ];
  const migrated = {
    ...skin,
    rarity: skin.rarity ?? 'common',
    tierRank: skin.tierRank ?? 1,
    segments,
    wrapStyle: skin.wrapStyle ?? 'linen',
    inlay: skin.inlay ?? 'dot',
    inlayColor: skin.inlayColor ?? skin.accentColor,
    ringColor: skin.ringColor ?? skin.accentColor,
    tipColor: skin.tipColor ?? '#3b6ea5',
  };
  return attachComputedPrice(migrated, skin) as Required<CueSkin>;
}

export function migrateTableSkin(skin: RawTableSkin | TableClothSkin): TableClothSkin & {
  rarity: Rarity;
  tierRank: number;
  pocketType: 'drop' | 'net';
  feltNoise: number;
  vignette: number;
} {
  const migrated = {
    ...skin,
    rarity: skin.rarity ?? 'common',
    tierRank: skin.tierRank ?? 1,
    pocketType: skin.pocketType ?? 'drop',
    feltNoise: skin.feltNoise ?? 0.05,
    vignette: skin.vignette ?? 0.18,
  };
  return attachComputedPrice(migrated, skin) as TableClothSkin & {
    rarity: Rarity;
    tierRank: number;
    pocketType: 'drop' | 'net';
    feltNoise: number;
    vignette: number;
  };
}

export function migrateBallSetSkin(skin: RawBallSetSkin | BallSetSkin): BallSetSkin & {
  rarity: Rarity;
  tierRank: number;
  finish: 'gloss' | 'matte' | 'pearl' | 'metallic';
  numberFont: 'sans' | 'mono';
  cueBallMark: 'none' | 'red-dot';
} {
  const migrated = {
    ...skin,
    rarity: skin.rarity ?? 'common',
    tierRank: skin.tierRank ?? 1,
    finish: skin.finish ?? 'gloss',
    numberFont: skin.numberFont ?? 'sans',
    cueBallMark: skin.cueBallMark ?? 'none',
  };
  return attachComputedPrice(migrated, skin) as BallSetSkin & {
    rarity: Rarity;
    tierRank: number;
    finish: 'gloss' | 'matte' | 'pearl' | 'metallic';
    numberFont: 'sans' | 'mono';
    cueBallMark: 'none' | 'red-dot';
  };
}

export function migrateSkin(skin: RawCueSkin | CueSkin): Required<CueSkin>;
export function migrateSkin(
  skin: RawTableSkin | TableClothSkin
): TableClothSkin & {
  rarity: Rarity;
  tierRank: number;
  pocketType: 'drop' | 'net';
  feltNoise: number;
  vignette: number;
};
export function migrateSkin(
  skin: RawBallSetSkin | BallSetSkin
): BallSetSkin & {
  rarity: Rarity;
  tierRank: number;
  finish: 'gloss' | 'matte' | 'pearl' | 'metallic';
  numberFont: 'sans' | 'mono';
  cueBallMark: 'none' | 'red-dot';
};
export function migrateSkin(
  skin: AnySkin
): CueSkin | TableClothSkin | BallSetSkin {
  if ('buttColor' in skin) return migrateCueSkin(skin);
  if ('feltPrimary' in skin) return migrateTableSkin(skin);
  return migrateBallSetSkin(skin);
}

export const CUE_SKINS: CueSkin[] = RAW_CUE_SKINS.map((s) => migrateCueSkin(s));
export const TABLE_SKINS: TableClothSkin[] = RAW_TABLE_SKINS.map((s) => migrateTableSkin(s));
export const BALL_SET_SKINS: BallSetSkin[] = RAW_BALL_SET_SKINS.map((s) => migrateBallSetSkin(s));

export function getCueSkin(id: string): CueSkin {
  return CUE_SKINS.find((c) => c.id === id) ?? CUE_SKINS[0];
}

export function getTableSkin(id: string): TableClothSkin {
  return TABLE_SKINS.find((t) => t.id === id) ?? TABLE_SKINS[0];
}

export function getBallSetSkin(id: string): BallSetSkin {
  return BALL_SET_SKINS.find((b) => b.id === id) ?? BALL_SET_SKINS[0];
}
