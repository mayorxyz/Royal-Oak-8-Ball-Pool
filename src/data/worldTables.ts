import { Rarity, TableClothSkin, darkenHex } from './skins';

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
  feltPattern: FeltPattern;
  railGrain: RailGrain;
  diamonds: string;
  isWorldExclusive: true;
}

export function makeWorldTable(cfg: {
  id: string;
  worldNumber: number;
  name: string;
  description: string;
  rarity: Rarity;
  felt: string;
  railWood: string;
  trim: string;
  diamonds?: string;
  pocketType: 'drop' | 'net';
  feltPattern: FeltPattern;
  railGrain: RailGrain;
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
    tierRank: cfg.worldNumber,
    price: 0,
    feltPrimary: cfg.felt,
    feltSecondary: darkenHex(cfg.felt, 0.22),
    railWoodLight: cfg.railWood,
    railWoodDark: darkenHex(cfg.railWood, 0.42),
    railTrim: cfg.trim,
    diamonds: cfg.diamonds ?? cfg.trim,
    pocketType: cfg.pocketType,
    feltPattern: cfg.feltPattern,
    railGrain: cfg.railGrain,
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
    name: 'Rookie Hall',
    description: 'Classic emerald plain felt with oiled oak rails and brass trim.',
    rarity: 'common',
    felt: '#1f6b45',
    railWood: '#8a5a32',
    trim: '#c9a45c',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'oak',
  }),
  makeWorldTable({
    id: 'world_table_2',
    worldNumber: 2,
    name: 'Corner Club',
    description: 'Deep slate-blue worsted cloth framed in dark walnut and brushed silver.',
    rarity: 'rare',
    felt: '#2b4f7a',
    railWood: '#4a2a17',
    trim: '#cbd5e1',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'walnut',
  }),
  makeWorldTable({
    id: 'world_table_3',
    worldNumber: 3,
    name: 'Harbor Lounge',
    description: 'Coastal teal worsted cloth with weathered teak rails and woven rope-tan nets.',
    rarity: 'rare',
    felt: '#2f6f73',
    railWood: '#6b4a30',
    trim: '#d8c39a',
    pocketType: 'net',
    feltPattern: 'worsted',
    railGrain: 'teak',
  }),
  makeWorldTable({
    id: 'world_table_4',
    worldNumber: 4,
    name: 'Copper Parlor',
    description: 'Burnished rust brushed felt paired with cherry wood and hammered copper hardware.',
    rarity: 'rare',
    felt: '#7a3b22',
    railWood: '#5c2c1d',
    trim: '#c87533',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'cherry',
  }),
  makeWorldTable({
    id: 'world_table_5',
    worldNumber: 5,
    name: 'Midnight Bar',
    description: 'Low-vignette midnight navy cloth with blackened ebony rails and cool silver sights.',
    rarity: 'epic',
    felt: '#1c2233',
    railWood: '#141414',
    trim: '#9aa7b8',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'ebony',
    vignette: 0.09,
  }),
  makeWorldTable({
    id: 'world_table_6',
    worldNumber: 6,
    name: 'Desert Cantina',
    description: 'Warm desert brushed baize with mesquite rails, cord nets, and turquoise diamonds.',
    rarity: 'epic',
    felt: '#b08a55',
    railWood: '#6e4a2a',
    trim: '#c29b61',
    diamonds: '#3fa7a0',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'mesquite',
  }),
  makeWorldTable({
    id: 'world_table_7',
    worldNumber: 7,
    name: 'Royal Ballroom',
    description: 'Imperial claret worsted cloth with rosewood rails and gilded crest.',
    rarity: 'epic',
    felt: '#5a1f3a',
    railWood: '#3a1a14',
    trim: '#d4af37',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'rosewood',
    centerLogo: 'ROYAL',
  }),
  makeWorldTable({
    id: 'world_table_8',
    worldNumber: 8,
    name: 'Glacier Lodge',
    description: 'Crisp glacier blue plain felt framed in white ash rails and pearl inlays.',
    rarity: 'epic',
    felt: '#8fb8d0',
    railWood: '#e2d6bd',
    trim: '#f8fafc',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'ash',
    vignette: 0.14,
  }),
  makeWorldTable({
    id: 'world_table_9',
    worldNumber: 9,
    name: 'Ember Arena',
    description: 'Deep crimson-charred brushed baize with smoked oak and ember-orange pockets.',
    rarity: 'legendary',
    felt: '#3a1414',
    railWood: '#2a1d16',
    trim: '#e06a2c',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'smoked_oak',
    vignette: 0.34,
  }),
  makeWorldTable({
    id: 'world_table_10',
    worldNumber: 10,
    name: 'Grand Championship',
    description: 'Tournament teal worsted baize, burl walnut gloss rails, and championship gold trim.',
    rarity: 'legendary',
    felt: '#0f6a6a',
    railWood: '#4a2a17',
    trim: '#e0b23a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'burl_walnut',
    centerLogo: 'CHAMPIONSHIP',
    vignette: 0.2,
  }),
];

export const NINE_BALL_WORLD_TABLES: WorldTableSkin[] = [
  makeWorldTable({
    id: 'nine_world_table_1',
    worldNumber: 1,
    name: 'Lakeside Club',
    description: 'Fresh lakeside green cloth with honey maple rails and warm cream trim.',
    rarity: 'common',
    felt: '#2e6b4f',
    railWood: '#b07a45',
    trim: '#e6d3a3',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'maple',
  }),
  makeWorldTable({
    id: 'nine_world_table_2',
    worldNumber: 2,
    name: 'Steel City',
    description: 'Industrial slate-steel worsted cloth with black oak rails and chrome hardware.',
    rarity: 'rare',
    felt: '#3d4a57',
    railWood: '#1f1a17',
    trim: '#c0c7cf',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'oak',
  }),
  makeWorldTable({
    id: 'nine_world_table_3',
    worldNumber: 3,
    name: 'Jungle Den',
    description: 'Deep canopy green cloth with seasoned teak rails, jade sights, and woven nets.',
    rarity: 'rare',
    felt: '#2f5d2a',
    railWood: '#7a4b26',
    trim: '#4fae7a',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'teak',
  }),
  makeWorldTable({
    id: 'nine_world_table_4',
    worldNumber: 4,
    name: 'Sunset Pier',
    description: 'Terracotta sunset baize with weathered driftwood rails and sand-cord nets.',
    rarity: 'rare',
    felt: '#b55a3a',
    railWood: '#8c7a63',
    trim: '#e8d4a8',
    pocketType: 'net',
    feltPattern: 'brushed',
    railGrain: 'driftwood',
  }),
  makeWorldTable({
    id: 'nine_world_table_5',
    worldNumber: 5,
    name: 'Velvet Lounge',
    description: 'Plum velvet worsted cloth framed in ebony rails and rose gold inlays.',
    rarity: 'epic',
    felt: '#3b1f4a',
    railWood: '#161212',
    trim: '#c9907a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'ebony',
  }),
  makeWorldTable({
    id: 'nine_world_table_6',
    worldNumber: 6,
    name: 'Neon-free Arcade',
    description: 'Crisp cobalt blue worsted cloth with dark walnut rails and brass pockets.',
    rarity: 'epic',
    felt: '#1f3f6b',
    railWood: '#3e2416',
    trim: '#c9a45c',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'walnut',
  }),
  makeWorldTable({
    id: 'nine_world_table_7',
    worldNumber: 7,
    name: 'Alpine Hall',
    description: 'Highland slate-blue plain cloth paired with pale birch rails and silver sights.',
    rarity: 'epic',
    felt: '#4c6f86',
    railWood: '#dccfb2',
    trim: '#e2e8f0',
    pocketType: 'drop',
    feltPattern: 'plain',
    railGrain: 'birch',
  }),
  makeWorldTable({
    id: 'nine_world_table_8',
    worldNumber: 8,
    name: 'Imperial Court',
    description: 'Royal crimson tournament cloth with mahogany rails and imperial gold crest.',
    rarity: 'epic',
    felt: '#6a1424',
    railWood: '#3a160f',
    trim: '#d4af37',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'mahogany',
    centerLogo: 'IMPERIAL',
  }),
  makeWorldTable({
    id: 'nine_world_table_9',
    worldNumber: 9,
    name: 'Volcano Room',
    description: 'Obsidian-crimson baize with charred oak rails and molten lava trim.',
    rarity: 'legendary',
    felt: '#2a0f0f',
    railWood: '#1c1410',
    trim: '#d9541e',
    pocketType: 'drop',
    feltPattern: 'brushed',
    railGrain: 'smoked_oak',
    vignette: 0.32,
  }),
  makeWorldTable({
    id: 'nine_world_table_10',
    worldNumber: 10,
    name: 'Nine Ball Masters',
    description: 'Tournament sapphire worsted baize, burl walnut gloss rails, and Masters gold trim.',
    rarity: 'legendary',
    felt: '#0e4f7a',
    railWood: '#4a2a17',
    trim: '#e0b23a',
    pocketType: 'drop',
    feltPattern: 'worsted',
    railGrain: 'burl_walnut',
    centerLogo: 'MASTERS',
    vignette: 0.2,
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
