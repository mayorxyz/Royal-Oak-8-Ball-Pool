/**
 * ============================================================================
 * BALL SET DESIGNS CATALOG (`src/data/balls/ballCatalog.ts`)
 * ============================================================================
 * All pool ball set designs live in this file for isolated editing.
 *
 * Sections:
 *   1. CORE_BALL_SET_SKINS   — Classic Phenolic, Broadcast Pro, Pastel, Matte,
 *                              Vintage, Pearl Gala, and Chrome Elite
 *   2. DESIGNED_BALL_SETS    — Patterned & glowing ball sets (Carrara Stone,
 *                              Nebula Core, Magma Stone, Damascus Steel,
 *                              Dragon Egg, Tribal Band, Crocodile, Gold Deco, Neon)
 *   3. RAW_BALL_SET_SKINS    — Combined raw ball set list
 *
 * Material sheen, specular, bump & 3D sphere equirectangular mapping live in:
 *   -> `src/data/balls/ballTextures.ts`
 * 2D ball sprite baking & live 3D sphere rendering live in:
 *   -> `src/render/ballSprites.ts` and `src/render/balls.ts`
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
    description: 'High-contrast television set with vibrant magenta 4 and warm-white resin.',
    rarity: 'rare',
    tierRank: 1,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f8fafc',
    numberBadgeBg: '#f8fafc',
    badgeShadowColor: '#cbd5e1',
    glossStrength: 0.82,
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
    cueBallColor: '#f8f5ee',
    numberBadgeBg: '#f8f5ee',
    badgeShadowColor: '#dfd7c8',
    glossStrength: 0.25,
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#f2d274', '#8eb0ee', '#eb9c9c', '#bea0eb', '#f2b485', '#98d4ad', '#d19f95', '#383842']),
  },
  {
    id: 'balls_matte_studio',
    name: 'Matte Studio',
    description: 'Satin anti-glare studio finish tuned for clean visibility under overhead lights.',
    rarity: 'rare',
    tierRank: 3,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f2efe8',
    numberBadgeBg: '#f2efe8',
    badgeShadowColor: '#d4cec2',
    glossStrength: 0.3,
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#d9a520', '#3a5ba8', '#c0392b', '#6b4c9a', '#d0702c', '#2f8a57', '#8a3a2a', '#202124']),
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
    badgeShadowColor: '#c9bea3',
    glossStrength: 0.32,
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
    cueBallColor: '#faf7f0',
    numberBadgeBg: '#faf7f0',
    badgeShadowColor: '#dfd3b1',
    glossStrength: 0.88,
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
    cueBallColor: '#eef1f5',
    numberBadgeBg: '#eef1f5',
    badgeShadowColor: '#b8c2cf',
    glossStrength: 0.95,
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#c9a227', '#2e5aa8', '#b8323a', '#6a3fa0', '#c9692a', '#2a8550', '#80322a', '#101218']),
  },
];

// ============================================================================
// 2. PATTERNED & GLOWING DESIGNED BALL SETS
// ============================================================================
// Patterns only fill the colored region under limited opacity so stripes,
// numbers, and cue balls always stay readable in play.

export const DESIGNED_BALL_SETS: DesignedBallSet[] = [
  {
    id: 'balls_marble',
    name: 'Carrara Stone',
    description: 'Polished stone balls with fine gold-white veining.',
    rarity: 'epic',
    tierRank: 2,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f4f1ea',
    numberBadgeBg: '#f4f1ea',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#c8a24a', '#3d5a9a', '#a63a3a', '#6b4c9a', '#c0702c', '#3a8a5a', '#7a3a30', '#1f1f24']),
    ballPattern: { id: 'marble', mode: 'marble', accent: '#f3e4a6', scale: 0.55, opacity: 0.6 },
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
    cueBallColor: '#f5f7ff',
    numberBadgeBg: '#f5f7ff',
    stripeBandWidth: 0.56,
    badgeRing: '#59d8ff',
    colors: makeBallColors(['#f2b705', '#2563eb', '#e11d48', '#7c3aed', '#f97316', '#10b981', '#9f1239', '#0b0b12']),
    ballPattern: { id: 'galaxy', mode: 'nebula', scale: 0.45, opacity: 0.7 },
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
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#e8a317', '#3b6fd6', '#e0302e', '#8a4fd0', '#f07a1a', '#2fa36b', '#a23a2a', '#1a1210']),
    ballPattern: { id: 'lava', mode: 'lava', scale: 0.5, opacity: 0.6 },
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
    cueBallColor: '#eceff3',
    numberBadgeBg: '#eceff3',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#c9a227', '#2e5aa8', '#b8323a', '#6a3fa0', '#c9692a', '#2a8550', '#80322a', '#101014']),
    ballPattern: { id: 'damascus', mode: 'steel', scale: 0.5, opacity: 0.65 },
  },
  {
    id: 'balls_dragon',
    name: 'Dragon Egg',
    description: 'Overlapping scales cover each ball like a dragon egg.',
    rarity: 'epic',
    tierRank: 4,
    finish: 'gloss',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f8f3e6',
    numberBadgeBg: '#f8f3e6',
    stripeBandWidth: 0.56,
    badgeRing: '#c9a227',
    colors: makeBallColors(['#e0a916', '#2f5fd0', '#d12c35', '#7a3fc4', '#e2671c', '#1f9a56', '#8a2c28', '#16161a']),
    ballPattern: { id: 'scales', mode: 'scales', scale: 0.4, opacity: 0.55 },
  },
  {
    id: 'balls_tribal',
    name: 'Tribal Band',
    description: 'Bold zig-zag banding in each ball colour.',
    rarity: 'rare',
    tierRank: 5,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#f2eee2',
    numberBadgeBg: '#f2eee2',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#d9a520', '#3a5ba8', '#c0392b', '#6b4c9a', '#d0702c', '#2f8a57', '#8a3a2a', '#222222']),
    ballPattern: { id: 'chevron', mode: 'chevron', scale: 0.45, opacity: 0.5 },
  },
  {
    id: 'balls_croc',
    name: 'Crocodile Hide',
    description: 'Embossed hide texture in muted jewel tones.',
    rarity: 'rare',
    tierRank: 6,
    finish: 'matte',
    numberFont: 'sans',
    cueBallMark: 'none',
    cueBallColor: '#efe9d8',
    numberBadgeBg: '#efe9d8',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#b8892a', '#2b4c7e', '#9e2a2b', '#5a3d6b', '#b85c28', '#2d6a4f', '#6b2d26', '#1c1a18']),
    ballPattern: { id: 'croc', mode: 'croc', scale: 0.4, opacity: 0.5 },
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
    stripeBandWidth: 0.56,
    badgeRing: '#d4af37',
    colors: makeBallColors(['#e8b94a', '#3558b8', '#cf3a47', '#7b4cc0', '#e8803a', '#2f9b63', '#903a30', '#0b0b0f']),
    ballPattern: { id: 'deco', mode: 'deco', accent: '#d4af37', scale: 0.45, opacity: 0.6 },
  },
  {
    id: 'balls_neon',
    name: 'Neon Arcade',
    description: 'Plain glossy balls with a soft neon halo.',
    rarity: 'rare',
    tierRank: 7,
    finish: 'gloss',
    numberFont: 'mono',
    cueBallMark: 'none',
    cueBallColor: '#ffffff',
    numberBadgeBg: '#ffffff',
    stripeBandWidth: 0.56,
    colors: makeBallColors(['#ffe600', '#2f7bff', '#ff2d55', '#b04dff', '#ff8a00', '#00e08a', '#ff4d6d', '#14141c']),
    glow: { color: '#ffffff', blur: 8 },
  },
];

// ============================================================================
// 3. COMBINED RAW BALL SET LIST
// ============================================================================

export const RAW_BALL_SET_SKINS: RawBallSetSkin[] = [
  ...CORE_BALL_SET_SKINS,
  ...DESIGNED_BALL_SETS,
];
