import type { CarvingSpec, PatternSpec } from './designPatterns';
import type { CenterLogoStyle, Rarity, TableClothSkin } from './skinShared';

export type FeltPattern = 'plain' | 'worsted' | 'brushed';

export type RailGrain =
  | 'oak'
  | 'walnut'
  | 'teak'
  | 'cherry'
  | 'ebony'
  | 'mesquite'
  | 'rosewood'
  | 'ash'
  | 'smoked_oak'
  | 'burl_walnut'
  | 'maple'
  | 'driftwood'
  | 'birch'
  | 'mahogany'
  | 'wenge'
  | 'olive'
  | 'purpleheart'
  | 'zebrawood'
  | 'padauk'
  | 'hickory';

export interface WorldTableSkin extends TableClothSkin {
  worldNumber: number;
  feltStyle: FeltPattern;
  railGrain: RailGrain;
  diamonds: string;
  isWorldExclusive: true;
}

function darkenHex(hex: string, amount: number): string {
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

export function makeWorldTable(cfg: {
  id: string;
  worldNumber: number;
  name: string;
  description: string;
  rarity: Rarity;
  tierRank?: number;
  felt: string;
  railWood: string;
  trim: string;
  diamonds?: string;
  pocketType: 'drop' | 'net';
  feltPattern: FeltPattern;
  railGrain: RailGrain;
  feltDesign?: PatternSpec;
  railCarving?: CarvingSpec;
  centerLogo?: string;
  centerLogoStyle?: CenterLogoStyle;
  vignette?: number;
  feltNoise?: number;
}): WorldTableSkin {
  return {
    id: cfg.id,
    worldNumber: cfg.worldNumber,
    name: cfg.name,
    description: cfg.description,
    rarity: cfg.rarity,
    tierRank: cfg.tierRank ?? cfg.worldNumber,
    price: 0,
    feltPrimary: cfg.felt,
    feltSecondary: darkenHex(cfg.felt, 0.22),
    railWoodLight: cfg.railWood,
    railWoodDark: darkenHex(cfg.railWood, 0.42),
    railTrim: cfg.trim,
    diamonds: cfg.diamonds ?? cfg.trim,
    railSightColor: cfg.diamonds ?? cfg.trim,
    pocketType: cfg.pocketType,
    feltStyle: cfg.feltPattern,
    railGrain: cfg.railGrain,
    feltPattern: cfg.feltDesign,
    railCarving: cfg.railCarving,
    centerLogo: cfg.centerLogo,
    centerLogoStyle: cfg.centerLogoStyle,
    feltNoise:
      cfg.feltNoise ??
      (cfg.feltPattern === 'brushed' ? 0.068 : cfg.feltPattern === 'worsted' ? 0.036 : 0.05),
    vignette: cfg.vignette ?? 0.18,
    isWorldExclusive: true,
  };
}

export const WORLD_TABLE_SKINS: WorldTableSkin[] = [
  makeWorldTable({
    id: 'world_table_1',
    worldNumber: 1,
    tierRank: 3,
    name: 'Rookie Hall',
    description: "Stitched diamond quilt baize with beaded oak rails.",
    rarity: 'common',
    felt: '#1f6b45',
    railWood: '#8a5a32',
    trim: '#c9a45c',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'oak',
    feltDesign: { id: 'stitchedQuilt', colors: ['#1f6b45', '#d4b46e'], opacity: 1 },
    railCarving: { kind: 'beads', wood: '#8a5a32', accent: '#d4b46e' },
  }),
  makeWorldTable({
    id: 'world_table_2',
    worldNumber: 2,
    tierRank: 9,
    name: 'Corner Club',
    description: "Art deco corner fans with shell-carved walnut rails.",
    rarity: 'rare',
    felt: '#2b4f7a',
    railWood: '#4a2a17',
    trim: '#cbd5e1',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'walnut',
    feltDesign: { id: 'cornerFans', colors: ['#2b4f7a', '#cbd5e1'], opacity: 1 },
    railCarving: { kind: 'scallop', wood: '#4a2a17', accent: '#cbd5e1' },
  }),
  makeWorldTable({
    id: 'world_table_3',
    worldNumber: 3,
    tierRank: 10,
    name: 'Harbor Lounge',
    description: "Compass rose and sea swell with rope-carved teak rails.",
    rarity: 'rare',
    felt: '#2f6f73',
    railWood: '#6b4a30',
    trim: '#d8c39a',
    pocketType: 'net',
    feltPattern: 'worsted',
    railGrain: 'teak',
    feltDesign: { id: 'compassRose', colors: ['#2f6f73', '#e6cf9f'], opacity: 1 },
    railCarving: { kind: 'rope', wood: '#6b4a30', accent: '#e6cf9f' },
  }),
  makeWorldTable({
    id: 'world_table_4',
    worldNumber: 4,
    tierRank: 11,
    name: 'Copper Parlor',
    description: "Clockwork gears with cog-toothed cherry rails.",
    rarity: 'rare',
    felt: '#7a3b22',
    railWood: '#5c2c1d',
    trim: '#c87533',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'cherry',
    feltDesign: { id: 'clockworkGears', colors: ['#7a3b22', '#e89a5a'], opacity: 1 },
    railCarving: { kind: 'gearTeeth', wood: '#5c2c1d', accent: '#e89a5a' },
  }),
  makeWorldTable({
    id: 'world_table_5',
    worldNumber: 5,
    tierRank: 11,
    name: 'Midnight Bar',
    description: "Crescent moon constellations with star-inlaid ebony rails.",
    rarity: 'epic',
    felt: '#1c2233',
    railWood: '#141414',
    trim: '#9aa7b8',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'ebony',
    vignette: 0.09,
    feltDesign: { id: 'constellations', colors: ['#1c2233', '#c8d4e8'], opacity: 1 },
    railCarving: { kind: 'starInlay', wood: '#141414', accent: '#c8d4e8' },
  }),
  makeWorldTable({
    id: 'world_table_6',
    worldNumber: 6,
    tierRank: 12,
    name: 'Desert Cantina',
    description: "Sun stone and stepped temples with pyramid-carved mesquite rails.",
    rarity: 'epic',
    felt: '#b08a55',
    railWood: '#6e4a2a',
    trim: '#c29b61',
    diamonds: '#3fa7a0',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'mesquite',
    feltDesign: { id: 'aztecSun', colors: ['#b08a55', '#3fa7a0'], opacity: 1 },
    railCarving: { kind: 'stepPyramid', wood: '#6e4a2a', accent: '#3fa7a0' },
  }),
  makeWorldTable({
    id: 'world_table_7',
    worldNumber: 7,
    tierRank: 13,
    name: 'Royal Ballroom',
    description: "Grand rosette with vine-carved rosewood rails.",
    rarity: 'epic',
    felt: '#5a1f3a',
    railWood: '#3a1a14',
    trim: '#d4af37',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'rosewood',
    centerLogo: 'ROYAL',
    centerLogoStyle: 'monogram_caps',
    feltDesign: { id: 'rosette', colors: ['#5a1f3a', '#e2bd45'], opacity: 1 },
    railCarving: { kind: 'vine', wood: '#3a1a14', accent: '#e2bd45' },
  }),
  makeWorldTable({
    id: 'world_table_8',
    worldNumber: 8,
    tierRank: 14,
    name: 'Glacier Lodge',
    description: "Giant snowflakes with icicle-carved ash rails.",
    rarity: 'epic',
    felt: '#8fb8d0',
    railWood: '#e2d6bd',
    trim: '#f8fafc',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'ash',
    vignette: 0.14,
    feltDesign: { id: 'snowflakes', colors: ['#8fb8d0', '#f4fbff'], opacity: 1 },
    railCarving: { kind: 'icicles', wood: '#e2d6bd', accent: '#f4fbff' },
  }),
  makeWorldTable({
    id: 'world_table_9',
    worldNumber: 9,
    tierRank: 10,
    name: 'Ember Arena',
    description: "Cracked basalt and ember seams with flame-carved smoked oak rails.",
    rarity: 'legendary',
    felt: '#3a1414',
    railWood: '#2a1d16',
    trim: '#e06a2c',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'smoked_oak',
    vignette: 0.34,
    feltDesign: { id: 'basaltCracks', colors: ['#3a1414', '#ff7a2a'], opacity: 1 },
    railCarving: { kind: 'flames', wood: '#2a1d16', accent: '#ff7a2a' },
  }),
  makeWorldTable({
    id: 'world_table_10',
    worldNumber: 10,
    tierRank: 11,
    name: 'Grand Championship',
    description: "Champion's laurel wreath with laurel-carved burl walnut rails.",
    rarity: 'legendary',
    felt: '#0f6a6a',
    railWood: '#4a2a17',
    trim: '#e0b23a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'burl_walnut',
    centerLogo: 'CHAMPIONSHIP',
    centerLogoStyle: 'octagon_plaque',
    vignette: 0.2,
    feltDesign: { id: 'laurelWreath', colors: ['#0f6a6a', '#edc14a'], opacity: 1 },
    railCarving: { kind: 'laurel', wood: '#4a2a17', accent: '#edc14a' },
  }),
];

export const NINE_BALL_WORLD_TABLES: WorldTableSkin[] = [
  makeWorldTable({
    id: 'nine_world_table_1',
    worldNumber: 1,
    tierRank: 4,
    name: 'Lakeside Club',
    description: "Lily pond ripples with wave-scrolled maple rails.",
    rarity: 'common',
    felt: '#2e6b4f',
    railWood: '#b07a45',
    trim: '#e6d3a3',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'maple',
    feltDesign: { id: 'ripples', colors: ['#2e6b4f', '#d9efe2'], opacity: 1 },
    railCarving: { kind: 'waveScroll', wood: '#b07a45', accent: '#d9efe2' },
  }),
  makeWorldTable({
    id: 'nine_world_table_2',
    worldNumber: 2,
    tierRank: 12,
    name: 'Steel City',
    description: "Night skyline and steel girders with riveted wenge rails.",
    rarity: 'rare',
    felt: '#3d4a57',
    railWood: '#1f1a17',
    trim: '#c0c7cf',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'wenge',
    feltDesign: { id: 'girderSkyline', colors: ['#3d4a57', '#f2c94c'], opacity: 1 },
    railCarving: { kind: 'riveted', wood: '#1f1a17', accent: '#f2c94c' },
  }),
  makeWorldTable({
    id: 'nine_world_table_3',
    worldNumber: 3,
    tierRank: 13,
    name: 'Jungle Den',
    description: "Broad jungle leaves with bamboo-carved olive wood rails.",
    rarity: 'rare',
    felt: '#2f5d2a',
    railWood: '#7a4b26',
    trim: '#4fae7a',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'olive',
    feltDesign: { id: 'monstera', colors: ['#2f5d2a', '#8fd6a4'], opacity: 1 },
    railCarving: { kind: 'bamboo', wood: '#7a4b26', accent: '#8fd6a4' },
  }),
  makeWorldTable({
    id: 'nine_world_table_4',
    worldNumber: 4,
    tierRank: 14,
    name: 'Sunset Pier',
    description: "Setting sun over water with nailed driftwood plank rails.",
    rarity: 'rare',
    felt: '#b55a3a',
    railWood: '#8c7a63',
    trim: '#e8d4a8',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'driftwood',
    feltDesign: { id: 'sunsetBands', colors: ['#b55a3a', '#ffd9a0'], opacity: 1 },
    railCarving: { kind: 'nailedPlanks', wood: '#8c7a63', accent: '#ffd9a0' },
  }),
  makeWorldTable({
    id: 'nine_world_table_5',
    worldNumber: 5,
    tierRank: 15,
    name: 'Velvet Lounge',
    description: "Curling smoke with egg-and-dart purpleheart rails.",
    rarity: 'epic',
    felt: '#3b1f4a',
    railWood: '#161212',
    trim: '#c9907a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'purpleheart',
    feltDesign: { id: 'smokeSwirls', colors: ['#3b1f4a', '#e0ab98'], opacity: 1 },
    railCarving: { kind: 'eggDart', wood: '#161212', accent: '#e0ab98' },
  }),
  makeWorldTable({
    id: 'nine_world_table_6',
    worldNumber: 6,
    tierRank: 16,
    name: 'Cobalt Arcade',
    description: "Stacked 3D cubes with circuit-inlaid zebrawood rails.",
    rarity: 'epic',
    felt: '#1f3f6b',
    railWood: '#3e2416',
    trim: '#c9a45c',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'zebrawood',
    feltDesign: { id: 'isoCubes', colors: ['#1f3f6b', '#d9b56a'], opacity: 1 },
    railCarving: { kind: 'circuit', wood: '#3e2416', accent: '#d9b56a' },
  }),
  makeWorldTable({
    id: 'nine_world_table_7',
    worldNumber: 7,
    tierRank: 17,
    name: 'Alpine Hall',
    description: "Snow-capped ridges with peak-carved birch rails.",
    rarity: 'epic',
    felt: '#4c6f86',
    railWood: '#dccfb2',
    trim: '#e2e8f0',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'birch',
    feltDesign: { id: 'mountainRange', colors: ['#4c6f86', '#f1f6fb'], opacity: 1 },
    railCarving: { kind: 'peaks', wood: '#dccfb2', accent: '#f1f6fb' },
  }),
  makeWorldTable({
    id: 'nine_world_table_8',
    worldNumber: 8,
    tierRank: 18,
    name: 'Imperial Court',
    description: "Imperial cloud scrolls with Greek key mahogany rails.",
    rarity: 'epic',
    felt: '#6a1424',
    railWood: '#3a160f',
    trim: '#d4af37',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'mahogany',
    centerLogo: 'IMPERIAL',
    centerLogoStyle: 'pillared_roman',
    feltDesign: { id: 'cloudScrolls', colors: ['#6a1424', '#e8c14e'], opacity: 1 },
    railCarving: { kind: 'greekKey', wood: '#3a160f', accent: '#e8c14e' },
  }),
  makeWorldTable({
    id: 'nine_world_table_9',
    worldNumber: 9,
    tierRank: 12,
    name: 'Volcano Room',
    description: "Contour lines of a volcano with dragon-scale padauk rails.",
    rarity: 'legendary',
    felt: '#2a0f0f',
    railWood: '#1c1410',
    trim: '#d9541e',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'padauk',
    vignette: 0.32,
    feltDesign: { id: 'contourLines', colors: ['#2a0f0f', '#ff8a3d'], opacity: 1 },
    railCarving: { kind: 'dragonScale', wood: '#1c1410', accent: '#ff8a3d' },
  }),
  makeWorldTable({
    id: 'nine_world_table_10',
    worldNumber: 10,
    tierRank: 13,
    name: 'Nine Ball Masters',
    description: "Nine-ball diamond crest with Celtic-knot hickory rails.",
    rarity: 'legendary',
    felt: '#0e4f7a',
    railWood: '#4a2a17',
    trim: '#e0b23a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'hickory',
    centerLogo: 'MASTERS',
    centerLogoStyle: 'diamond_badge',
    vignette: 0.2,
    feltDesign: { id: 'nineRack', colors: ['#0e4f7a', '#f0c24a'], opacity: 1 },
    railCarving: { kind: 'celtic', wood: '#4a2a17', accent: '#f0c24a' },
  }),
];

/**
 * The 20 Championship-exclusive world tables in display order:
 * 1..10 (`WORLD_TABLE_SKINS`) followed by 11..20 (`NINE_BALL_WORLD_TABLES`).
 * Never included in TABLE_SKINS, the shop, inventory, Lucky Spin, or other modes.
 */
export const CHAMPIONSHIP_EXCLUSIVE_TABLES: WorldTableSkin[] = [
  ...WORLD_TABLE_SKINS,
  ...NINE_BALL_WORLD_TABLES,
];

export const CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS: ReadonlySet<string> = new Set(
  CHAMPIONSHIP_EXCLUSIVE_TABLES.map((t) => t.id)
);

export function isChampionshipExclusiveTableId(id: string): boolean {
  return CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(id);
}

