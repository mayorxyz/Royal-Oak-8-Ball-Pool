/**
 * ============================================================================
 * BALL SET DESIGNS CATALOG (`src/data/balls/ballCatalog.ts`)
 * ============================================================================
 * 1. CORE_BALL_SET_SKINS  - plain resin sets (distinct palette, stripe width, finish)
 * 2. DESIGNED_BALL_SETS   - patterned & glowing sets (high-visibility patterns)
 * 3. RAW_BALL_SET_SKINS   - combined list
 *
 * Material sheen / bump / specular: `src/data/balls/ballTextures.ts`
 * Sprite baking & 3D rendering:     `src/render/ballSprites.ts`, `src/render/balls.ts`
 */

import type { BallPatternDef, BallSetSkin, RawBallSetSkin } from '../skinShared';

export interface BallDesignFields {
  ballPattern?: BallPatternDef;
  /** Soft halo drawn around each ball */
  glow?: { color: string; blur: number };
}

export type DesignedBallSet = Omit<BallSetSkin, 'price'> & BallDesignFields;

function makeBallColors(
  arr: readonly [string, string, string, string, string, string, string, string]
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

// ============================================================================
// 1. CORE & TOURNAMENT RESIN BALL SETS
// ============================================================================

export const CORE_BALL_SET_SKINS: RawBallSetSkin[] = [
  {
    id: 'balls_classic',
    name: 'Classic Phenolic',
    description: 'Regulation tournament resin colors with warm ivory number medallions.',
    rarity: 'common',
    tierRank: 1,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f5f1e6',
    numberBadgeBg: '#f5f1e6',
    badgeShadowColor: '#d6cebe',
    glossStrength: 0.72,
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#e0a916', '#1d4ed8', '#c8232c', '#5b21b6', '#d95b16', '#15803d', '#7f1d1d', '#16171a']),
  },
  {
    id: 'balls_tv_pro',
    name: 'Broadcast Pro',
    description: 'High-contrast television set with vivid saturated resin and wide stripes.',
    rarity: 'rare',
    tierRank: 1,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#ffffff',
    numberBadgeBg: '#ffffff',
    badgeShadowColor: '#cbd5e1',
    glossStrength: 0.85,
    stripeBandWidth: 0.66,
    colors: makeBallColors(['#ffd400', '#0a5cff', '#ff1f2d', '#d100c8', '#ff6a00', '#00b84a', '#a8321a', '#050608']),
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
    cueBallColor: '#fdf9f0',
    numberBadgeBg: '#fdf9f0',
    badgeRing: '#e9dcc3',
    badgeShadowColor: '#dfd7c8',
    glossStrength: 0.25,
    stripeBandWidth: 0.46,
    colors: makeBallColors(['#f7dc7a', '#8fb8ff', '#ff9eb0', '#c9a6ff', '#ffb98a', '#8fe0b0', '#e3a99a', '#4a4a5a']),
  },
  {
    id: 'balls_matte_studio',
    name: 'Matte Studio',
    description: 'Flat anti-glare studio finish with cool slate tones and a pro red-dot cue.',
    rarity: 'rare',
    tierRank: 3,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'red-dot',
    cueBallColor: '#e9e9e4',
    numberBadgeBg: '#e9e9e4',
    badgeShadowColor: '#c9c9c2',
    glossStrength: 0.3,
    stripeBandWidth: 0.5,
    colors: makeBallColors(['#c9a227', '#3b5f9e', '#b33a3a', '#5e5a9a', '#c9702c', '#3a7d63', '#7a4036', '#2a2d33']),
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
    cueBallColor: '#e8dcc0',
    numberBadgeBg: '#e8dcc0',
    badgeRing: '#8a6a3a',
    badgeShadowColor: '#c9bea3',
    glossStrength: 0.32,
    stripeBandWidth: 0.42,
    colors: makeBallColors(['#b88a28', '#27456f', '#8f2527', '#53365f', '#a8521f', '#285c44', '#5e2822', '#1f1a16']),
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
    cueBallColor: '#fffaf0',
    numberBadgeBg: '#fffaf0',
    badgeShadowColor: '#dfd3b1',
    glossStrength: 0.88,
    stripeBandWidth: 0.6,
    colors: makeBallColors(['#f0c25a', '#5577e0', '#e8566a', '#9a6fe0', '#f59a58', '#44b87c', '#b25a48', '#1a1a24']),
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
    cueBallColor: '#eef1f5',
    numberBadgeBg: '#eef1f5',
    badgeRing: '#7f8a99',
    badgeShadowColor: '#b8c2cf',
    glossStrength: 0.95,
    stripeBandWidth: 0.52,
    colors: makeBallColors(['#d8b23a', '#2e5aa8', '#b8323a', '#6a3fa0', '#c9692a', '#2a8550', '#80322a', '#101218']),
  },
];

// ============================================================================
// 2. PATTERNED & GLOWING DESIGNED BALL SETS
// ============================================================================
// Pattern opacity/scale raised so designs read at 20-36px ball size.
// Each set uses its own palette family, accent, badge ring and stripe width.

export const DESIGNED_BALL_SETS: DesignedBallSet[] = [
  {
    id: 'balls_marble',
    name: 'Carrara Stone',
    description: 'Polished stone balls with bold gold-white veining.',
    rarity: 'epic',
    tierRank: 2,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f7f3ea',
    numberBadgeBg: '#f7f3ea',
    stripeBandWidth: 0.6,
    colors: makeBallColors(['#d9b45a', '#5b7fc0', '#b84a4a', '#8466b8', '#d98a4a', '#5aa57a', '#8f4e42', '#2a2a30']),
    ballPattern: { id: 'marble', mode: 'marble', accent: '#fff3c4', scale: 0.8, opacity: 0.88 },
  },
  {
    id: 'balls_nebula',
    name: 'Nebula Core',
    description: 'Each ball holds a swirling nebula in its own colour, with scattered stars.',
    rarity: 'legendary',
    tierRank: 2,
    finish: 'pearl',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#eef2ff',
    numberBadgeBg: '#eef2ff',
    stripeBandWidth: 0.7,
    badgeRing: '#59d8ff',
    colors: makeBallColors(['#ffb703', '#1e6bff', '#ff2e63', '#9d4edd', '#ff7b00', '#00d4a8', '#c9184a', '#05050d']),
    ballPattern: { id: 'galaxy', mode: 'nebula', scale: 0.7, opacity: 0.95 },
  },
  {
    id: 'balls_magma',
    name: 'Magma Stone',
    description: 'Cooled lava crust with glowing seams, tinted per ball.',
    rarity: 'legendary',
    tierRank: 3,
    finish: 'gloss',
    numberFont: 'mono',
    cueBallMark: 'red-dot',
    cueBallColor: '#f6efe6',
    numberBadgeBg: '#f6efe6',
    stripeBandWidth: 0.52,
    badgeRing: '#ff7a2a',
    colors: makeBallColors(['#ffc21a', '#5a7bd6', '#ff3b1f', '#a35cff', '#ff7a00', '#38b26d', '#b3361f', '#140a08']),
    ballPattern: { id: 'lava', mode: 'lava', accent: '#ffb347', scale: 0.75, opacity: 0.9 },
    glow: { color: '#ff7a2a', blur: 6 },
  },
  {
    id: 'balls_steel',
    name: 'Damascus Steel',
    description: 'Pattern-welded metal flow in each ball colour.',
    rarity: 'epic',
    tierRank: 3,
    finish: 'metallic',
    numberFont: 'mono',
    cueBallMark: 'none',
    cueBallColor: '#e4e8ee',
    numberBadgeBg: '#e4e8ee',
    stripeBandWidth: 0.64,
    badgeRing: '#5b6575',
    colors: makeBallColors(['#d4b24a', '#3f6fbf', '#c44a52', '#7d57b5', '#cf7b3a', '#3a9468', '#8f443a', '#0e1116']),
    ballPattern: { id: 'damascus', mode: 'steel', scale: 0.8, opacity: 0.9 },
  },
  {
    id: 'balls_dragon',
    name: 'Dragon Egg',
    description: 'Large overlapping scales cover each ball like a dragon egg.',
    rarity: 'epic',
    tierRank: 4,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f3ecd2',
    numberBadgeBg: '#f3ecd2',
    stripeBandWidth: 0.58,
    badgeRing: '#c9a227',
    colors: makeBallColors(['#f2c14e', '#2a7f9e', '#d1495b', '#6a4c93', '#ed7d3a', '#2e9e6b', '#8c2f39', '#12181b']),
    ballPattern: { id: 'scales', mode: 'scales', scale: 0.62, opacity: 0.85 },
  },
  {
    id: 'balls_tribal',
    name: 'Tribal Band',
    description: 'Bold zig-zag banding in high-contrast earth tones.',
    rarity: 'rare',
    tierRank: 5,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f5efe0',
    numberBadgeBg: '#f5efe0',
    stripeBandWidth: 0.5,
    badgeRing: '#1b1b1b',
    colors: makeBallColors(['#f4a300', '#0077b6', '#d62828', '#7b2cbf', '#f77f00', '#2d936c', '#6f1d1b', '#1b1b1b']),
    ballPattern: { id: 'chevron', mode: 'chevron', scale: 0.75, opacity: 0.85 },
  },
  {
    id: 'balls_croc',
    name: 'Crocodile Hide',
    description: 'Deep embossed hide texture in dark jewel tones.',
    rarity: 'rare',
    tierRank: 6,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#e8e0c6',
    numberBadgeBg: '#e8e0c6',
    stripeBandWidth: 0.46,
    badgeRing: '#4a3a22',
    colors: makeBallColors(['#a67c1f', '#24476f', '#8a2432', '#4f3466', '#a2501f', '#255c45', '#5c241f', '#15130f']),
    ballPattern: { id: 'croc', mode: 'croc', scale: 0.6, opacity: 0.85 },
  },
  {
    id: 'balls_deco',
    name: 'Gold Deco',
    description: 'Black-lacquer balls with gold art deco fans in the colour fields.',
    rarity: 'legendary',
    tierRank: 4,
    finish: 'pearl',
    numberFont: 'mono',
    cueBallMark: 'none',
    cueBallColor: '#fbf6e8',
    numberBadgeBg: '#fbf6e8',
    stripeBandWidth: 0.62,
    badgeRing: '#d4af37',
    colors: makeBallColors(['#f0c75e', '#2d4fb0', '#c9303e', '#6f3fb8', '#e07a30', '#2a8f5c', '#852f28', '#07070a']),
    ballPattern: { id: 'deco', mode: 'deco', accent: '#f2c94c', scale: 0.7, opacity: 0.9 },
  },
  {
    id: 'balls_neon',
    name: 'Neon Arcade',
    description: 'Plain glossy balls with a bright neon halo and thin stripes.',
    rarity: 'rare',
    tierRank: 7,
    finish: 'gloss',
    numberFont: 'mono',
    cueBallMark: 'none',
    cueBallColor: '#ffffff',
    numberBadgeBg: '#ffffff',
    stripeBandWidth: 0.4,
    colors: makeBallColors(['#ffe600', '#2f7bff', '#ff2d55', '#b04dff', '#ff8a00', '#00e08a', '#ff4d6d', '#14141c']),
    glow: { color: '#7cf4ff', blur: 9 },
  },
];

// ============================================================================
// 3. COMBINED RAW BALL SET LIST
// ============================================================================

export const RAW_BALL_SET_SKINS: RawBallSetSkin[] = [
  ...CORE_BALL_SET_SKINS,
  ...DESIGNED_BALL_SETS,
];