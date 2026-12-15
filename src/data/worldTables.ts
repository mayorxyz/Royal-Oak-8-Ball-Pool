import type { CarvingSpec, PatternSpec } from './designPatterns';
import type { Rarity, TableClothSkin } from './skinShared';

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
  | 'mahogany';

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
    description: 'Classic emerald baize with brass corner striping and marquetry-inlaid oak rails.',
    rarity: 'common',
    felt: '#1f6b45',
    railWood: '#8a5a32',
    trim: '#c9a45c',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'oak',
    feltDesign: { id: 'baizeBorder', colors: ['#1f6b45', '#175234', '#d4b46e', '#288255'], scale: 1.0, opacity: 0.46 },
    railCarving: { kind: 'marquetry', wood: '#8a5a32', accent: '#c9a45c' },
  }),
  makeWorldTable({
    id: 'world_table_2',
    worldNumber: 2,
    tierRank: 9,
    name: 'Corner Club',
    description: 'Deep slate-blue herringbone worsted cloth framed in fluted dark walnut and brushed silver.',
    rarity: 'rare',
    felt: '#2b4f7a',
    railWood: '#4a2a17',
    trim: '#cbd5e1',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'walnut',
    feltDesign: { id: 'herringbone', colors: ['#2b4f7a', '#1e3959', '#3a689e', '#cbd5e1'], scale: 1.0, opacity: 0.48 },
    railCarving: { kind: 'fluted', wood: '#4a2a17', accent: '#cbd5e1' },
  }),
  makeWorldTable({
    id: 'world_table_3',
    worldNumber: 3,
    tierRank: 10,
    name: 'Harbor Lounge',
    description: 'Coastal teal worsted cloth with maritime rope-carved teak rails and woven cord nets.',
    rarity: 'rare',
    felt: '#2f6f73',
    railWood: '#6b4a30',
    trim: '#d8c39a',
    pocketType: 'net',
    feltPattern: 'worsted',
    railGrain: 'teak',
    feltDesign: { id: 'baizeBorder', colors: ['#2f6f73', '#225357', '#d8c39a', '#3d8b8f'], scale: 1.15, opacity: 0.5 },
    railCarving: { kind: 'rope', wood: '#6b4a30', accent: '#d8c39a' },
  }),
  makeWorldTable({
    id: 'world_table_4',
    worldNumber: 4,
    tierRank: 11,
    name: 'Copper Parlor',
    description: 'Burnished rust patina cloth paired with cherry wood and hand-hammered copper hardware.',
    rarity: 'rare',
    felt: '#7a3b22',
    railWood: '#5c2c1d',
    trim: '#c87533',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'cherry',
    feltDesign: { id: 'copperHammered', colors: ['#7a3b22', '#592815', '#994d2e', '#d98a4c'], scale: 1.1, seed: 12, opacity: 0.52 },
    railCarving: { kind: 'hammered', wood: '#5c2c1d', accent: '#d98a4c' },
  }),
  makeWorldTable({
    id: 'world_table_5',
    worldNumber: 5,
    tierRank: 11,
    name: 'Midnight Bar',
    description: 'Low-glare Damascus midnight navy cloth with silver-inlaid ebony rails.',
    rarity: 'epic',
    felt: '#1c2233',
    railWood: '#141414',
    trim: '#9aa7b8',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'ebony',
    vignette: 0.09,
    feltDesign: { id: 'damascus', colors: ['#151a26', '#1e2638', '#2c374f', '#181e2c'], scale: 1.3, seed: 23, opacity: 0.5 },
    railCarving: { kind: 'inlaidBand', wood: '#141414', accent: '#9aa7b8' },
  }),
  makeWorldTable({
    id: 'world_table_6',
    worldNumber: 6,
    tierRank: 12,
    name: 'Desert Cantina',
    description: 'Warm desert chevron-woven baize with rope-carved mesquite rails and turquoise diamonds.',
    rarity: 'epic',
    felt: '#b08a55',
    railWood: '#6e4a2a',
    trim: '#c29b61',
    diamonds: '#3fa7a0',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'mesquite',
    feltDesign: { id: 'chevron', colors: ['#b08a55', '#997543', '#c49d64', '#3fa7a0'], scale: 1.25, opacity: 0.34 },
    railCarving: { kind: 'rope', wood: '#6e4a2a', accent: '#3fa7a0' },
  }),
  makeWorldTable({
    id: 'world_table_7',
    worldNumber: 7,
    tierRank: 13,
    name: 'Royal Ballroom',
    description: 'Imperial claret jacquard damask cloth with vine-carved rosewood rails and gilded crest.',
    rarity: 'epic',
    felt: '#5a1f3a',
    railWood: '#3a1a14',
    trim: '#d4af37',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'rosewood',
    centerLogo: 'ROYAL',
    feltDesign: { id: 'parlorDamask', colors: ['#5a1f3a', '#3d1326', '#d4af37', '#75294c'], scale: 1.15, opacity: 0.54 },
    railCarving: { kind: 'vine', wood: '#3a1a14', accent: '#d4af37' },
  }),
  makeWorldTable({
    id: 'world_table_8',
    worldNumber: 8,
    tierRank: 14,
    name: 'Glacier Lodge',
    description: 'Crisp frosted glacier blue felt framed in timber-inlaid white ash rails and pearl inlays.',
    rarity: 'epic',
    felt: '#8fb8d0',
    railWood: '#e2d6bd',
    trim: '#f8fafc',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'ash',
    vignette: 0.14,
    feltDesign: { id: 'frost', colors: ['#6f9bb5', '#8fb8d0', '#f0f9ff'], scale: 1.15, seed: 37, opacity: 0.46 },
    railCarving: { kind: 'marquetry', wood: '#e2d6bd', accent: '#5b8aa6' },
  }),
  makeWorldTable({
    id: 'world_table_9',
    worldNumber: 9,
    tierRank: 10,
    name: 'Ember Arena',
    description: 'Deep crimson-charred volcanic baize with hammered smoked oak and ember-orange pockets.',
    rarity: 'legendary',
    felt: '#3a1414',
    railWood: '#2a1d16',
    trim: '#e06a2c',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'smoked_oak',
    vignette: 0.34,
    feltDesign: { id: 'lava', colors: ['#290d0d', '#d9541e', '#f59e0b'], scale: 1.4, seed: 51, opacity: 0.48 },
    railCarving: { kind: 'hammered', wood: '#2a1d16', accent: '#e06a2c' },
  }),
  makeWorldTable({
    id: 'world_table_10',
    worldNumber: 10,
    tierRank: 11,
    name: 'Grand Championship',
    description: 'Tournament teal medallion cloth, gilded vine-carved burl walnut rails, and championship gold trim.',
    rarity: 'legendary',
    felt: '#0f6a6a',
    railWood: '#4a2a17',
    trim: '#e0b23a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'burl_walnut',
    centerLogo: 'CHAMPIONSHIP',
    vignette: 0.2,
    feltDesign: { id: 'grandMedallion', colors: ['#0f6a6a', '#094545', '#e0b23a', '#4fd1c5'], scale: 1.05, opacity: 0.58 },
    railCarving: { kind: 'vine', wood: '#4a2a17', accent: '#e0b23a' },
  }),
];

export const NINE_BALL_WORLD_TABLES: WorldTableSkin[] = [
  makeWorldTable({
    id: 'nine_world_table_1',
    worldNumber: 1,
    tierRank: 4,
    name: 'Lakeside Club',
    description: 'Fresh lakeside green foliage-weave cloth with marquetry honey maple rails and cream trim.',
    rarity: 'common',
    felt: '#2e6b4f',
    railWood: '#b07a45',
    trim: '#e6d3a3',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'maple',
    feltDesign: { id: 'canopyLeaf', colors: ['#2e6b4f', '#21523b', '#3e8765', '#e6d3a3'], scale: 1.0, opacity: 0.44 },
    railCarving: { kind: 'marquetry', wood: '#b07a45', accent: '#e6d3a3' },
  }),
  makeWorldTable({
    id: 'nine_world_table_2',
    worldNumber: 2,
    tierRank: 12,
    name: 'Steel City',
    description: 'Industrial brushed slate-steel cloth with riveted black oak rails and chrome hardware.',
    rarity: 'rare',
    felt: '#3d4a57',
    railWood: '#1f1a17',
    trim: '#c0c7cf',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'oak',
    feltDesign: { id: 'brushedSteel', colors: ['#3d4a57', '#2b343d', '#94a3b8', '#cbd5e1'], scale: 1.05, seed: 63, opacity: 0.48 },
    railCarving: { kind: 'riveted', wood: '#1f1a17', accent: '#c0c7cf' },
  }),
  makeWorldTable({
    id: 'nine_world_table_3',
    worldNumber: 3,
    tierRank: 13,
    name: 'Jungle Den',
    description: 'Deep canopy botanical green cloth with vine-carved teak rails, jade sights, and woven nets.',
    rarity: 'rare',
    felt: '#2f5d2a',
    railWood: '#7a4b26',
    trim: '#4fae7a',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'teak',
    feltDesign: { id: 'canopyLeaf', colors: ['#2f5d2a', '#1f421b', '#417a3b', '#74c69d'], scale: 1.2, opacity: 0.52 },
    railCarving: { kind: 'vine', wood: '#7a4b26', accent: '#4fae7a' },
  }),
  makeWorldTable({
    id: 'nine_world_table_4',
    worldNumber: 4,
    tierRank: 14,
    name: 'Sunset Pier',
    description: 'Terracotta sunset woven baize with rope-carved driftwood rails and sand-cord nets.',
    rarity: 'rare',
    felt: '#b55a3a',
    railWood: '#8c7a63',
    trim: '#e8d4a8',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'driftwood',
    feltDesign: { id: 'cashmereWeave', colors: ['#b55a3a', '#8f4328', '#cc6e4c', '#e8d4a8'], scale: 1.05, opacity: 0.48 },
    railCarving: { kind: 'rope', wood: '#8c7a63', accent: '#e8d4a8' },
  }),
  makeWorldTable({
    id: 'nine_world_table_5',
    worldNumber: 5,
    tierRank: 15,
    name: 'Velvet Lounge',
    description: 'Plum velvet damask cloth framed in ebony rails with rose-gold marquetry inlays.',
    rarity: 'epic',
    felt: '#3b1f4a',
    railWood: '#161212',
    trim: '#c9907a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'ebony',
    feltDesign: { id: 'parlorDamask', colors: ['#3b1f4a', '#261230', '#c9907a', '#532d69'], scale: 1.15, opacity: 0.54 },
    railCarving: { kind: 'inlaidBand', wood: '#161212', accent: '#c9907a' },
  }),
  makeWorldTable({
    id: 'nine_world_table_6',
    worldNumber: 6,
    tierRank: 16,
    name: 'Cobalt Arcade',
    description: 'Crisp geometric cobalt blue worsted cloth with circuit-inlaid dark walnut rails and brass pockets.',
    rarity: 'epic',
    felt: '#1f3f6b',
    railWood: '#3e2416',
    trim: '#c9a45c',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'walnut',
    feltDesign: { id: 'arcadeGrid', colors: ['#1f3f6b', '#142a4a', '#3b6cb0', '#c9a45c'], scale: 1.05, opacity: 0.52 },
    railCarving: { kind: 'circuit', wood: '#3e2416', accent: '#c9a45c' },
  }),
  makeWorldTable({
    id: 'nine_world_table_7',
    worldNumber: 7,
    tierRank: 17,
    name: 'Alpine Hall',
    description: 'Highland slate-blue Nordic chevron cloth paired with marquetry pale birch rails and silver sights.',
    rarity: 'epic',
    felt: '#4c6f86',
    railWood: '#dccfb2',
    trim: '#e2e8f0',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'birch',
    feltDesign: { id: 'alpineTimber', colors: ['#4c6f86', '#375366', '#6790ab', '#e2e8f0'], scale: 1.05, opacity: 0.5 },
    railCarving: { kind: 'marquetry', wood: '#dccfb2', accent: '#4c6f86' },
  }),
  makeWorldTable({
    id: 'nine_world_table_8',
    worldNumber: 8,
    tierRank: 18,
    name: 'Imperial Court',
    description: 'Royal crimson filigree tournament cloth with Greek key gold-carved mahogany rails and crest.',
    rarity: 'epic',
    felt: '#6a1424',
    railWood: '#3a160f',
    trim: '#d4af37',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'mahogany',
    centerLogo: 'IMPERIAL',
    feltDesign: { id: 'filigree', colors: ['#6a1424', '#470b17', '#d4af37', '#f5d061'], scale: 1.1, opacity: 0.54 },
    railCarving: { kind: 'greekKey', wood: '#3a160f', accent: '#d4af37' },
  }),
  makeWorldTable({
    id: 'nine_world_table_9',
    worldNumber: 9,
    tierRank: 12,
    name: 'Volcano Room',
    description: 'Obsidian-crimson cracked magma baize with dragon-scale carved charred oak rails.',
    rarity: 'legendary',
    felt: '#2a0f0f',
    railWood: '#1c1410',
    trim: '#d9541e',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'smoked_oak',
    vignette: 0.32,
    feltDesign: { id: 'lava', colors: ['#1a0808', '#d9541e', '#ffd166'], scale: 1.3, seed: 77, opacity: 0.54 },
    railCarving: { kind: 'dragonScale', wood: '#1c1410', accent: '#d9541e' },
  }),
  makeWorldTable({
    id: 'nine_world_table_10',
    worldNumber: 10,
    tierRank: 13,
    name: 'Nine Ball Masters',
    description: 'Tournament sapphire medallion baize, Celtic gold-carved burl walnut rails, and Masters trim.',
    rarity: 'legendary',
    felt: '#0e4f7a',
    railWood: '#4a2a17',
    trim: '#e0b23a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'burl_walnut',
    centerLogo: 'MASTERS',
    vignette: 0.2,
    feltDesign: { id: 'grandMedallion', colors: ['#0e4f7a', '#083352', '#e0b23a', '#38bdf8'], scale: 1.05, opacity: 0.58 },
    railCarving: { kind: 'celtic', wood: '#4a2a17', accent: '#e0b23a' },
  }),
];

const ALL_WORLD_TABLES: WorldTableSkin[] = [
  ...WORLD_TABLE_SKINS,
  ...NINE_BALL_WORLD_TABLES,
];

export function getWorldTableSkin(id: string): WorldTableSkin {
  return ALL_WORLD_TABLES.find((t) => t.id === id) ?? WORLD_TABLE_SKINS[0];
}

export function getWorldTableForWorld(world: number): WorldTableSkin {
  return WORLD_TABLE_SKINS.find((t) => t.worldNumber === world) ?? WORLD_TABLE_SKINS[0];
}
