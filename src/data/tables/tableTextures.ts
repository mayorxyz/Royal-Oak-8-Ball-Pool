/**
 * ============================================================================
 * TABLE SURFACE & POCKET MATERIAL SPECS (`src/data/tables/tableTextures.ts`)
 * ============================================================================
 * Physical surface finish parameters for every table skin (keyed by table `id`):
 *   - Felt nap fuzz, thread weave density & center wear lane
 *   - Overhead parlor light pool & cushion shadow intensity
 *   - Wood rail grain strength, grain scale & rail lacquer gloss
 *   - Rail sight diamond style ('pearl' | 'brass' | 'none') & color
 *   - Pocket lip/rim collar color & inner drop depth
 *
 * Sections:
 *   1. Shop & Exotic Tables
 *   2. Championship Tables
 *   3. 8-Ball Career World Tables (`world_table_1..10`)
 *   4. 9-Ball Career World Tables (`nine_world_table_1..10`)
 *   5. Tournament City Tables     (`table_tourn_*`)
 */

export interface TableTexture {
  /** 0-1 cloth fuzz */
  nap: number;
  /** Threads per 100px */
  weaveDensity: number;
  /** 0-1 lighter worn center lane under lights */
  centerWear: number;
  /** 0-1 overhead light intensity */
  lightPool: number;
  /** Overhead light radius as fraction of table width */
  lightRadius: number;
  /** 0-1 rail wood grain line intensity */
  railGrain: number;
  /** Rail wood grain waviness scale */
  railGrainScale: number;
  /** 0-1 rail lacquer gloss */
  railGloss: number;
  /** 0-1 darker cushion nose & felt AO */
  cushionShade: number;
  /** Rail diamond sight inlay style */
  diamond: 'pearl' | 'brass' | 'none';
  /** Rail diamond inlay color */
  diamondColor: string;
  /** Leather or metal pocket lip accent color */
  pocketRim: string;
  /** 0-1 inner pocket cavity shadow depth */
  pocketDepth: number;
  /** 0-1 ball and cue cast shadow strength on cloth */
  shadowStrength: number;
}

function tableTex(over: Partial<TableTexture> = {}): TableTexture {
  return {
    nap: 0.5,
    weaveDensity: 38,
    centerWear: 0.08,
    lightPool: 0.55,
    lightRadius: 0.75,
    railGrain: 0.5,
    railGrainScale: 14,
    railGloss: 0.55,
    cushionShade: 0.35,
    diamond: 'pearl',
    diamondColor: '#f1ead6',
    pocketRim: '#14100d',
    pocketDepth: 0.7,
    shadowStrength: 0.45,
    ...over,
  };
}

export const TABLE_TEXTURES: Record<string, TableTexture> = {
  // 1. Core Shop Tables
  table_emerald: tableTex({ nap: 0.45, railGloss: 0.5, diamond: 'pearl' }),
  table_navy: tableTex({ nap: 0.4, railGloss: 0.6, diamondColor: '#e2e8f0' }),
  table_burgundy: tableTex({ nap: 0.6, railGloss: 0.65, diamond: 'brass', diamondColor: '#d4af37', pocketRim: '#3a2418' }),
  table_arctic: tableTex({ nap: 0.35, railGrain: 0.3, railGloss: 0.7, diamondColor: '#cbd5e1', lightPool: 0.65 }),
  table_plum: tableTex({ nap: 0.6, railGrain: 0.25, railGloss: 0.85, diamond: 'brass', diamondColor: '#d4af37' }),
  table_charcoal: tableTex({ nap: 0.35, centerWear: 0.05, railGloss: 0.45, diamondColor: '#94a3b8' }),
  table_camel: tableTex({ nap: 0.65, weaveDensity: 30, railGloss: 0.6, diamond: 'brass', diamondColor: '#e2c07d' }),
  table_crimson: tableTex({ nap: 0.55, railGrain: 0.6, railGloss: 0.5, pocketRim: '#3b2514' }),
  table_grand_final: tableTex({ nap: 0.4, lightPool: 0.75, lightRadius: 0.85, railGloss: 0.8, diamond: 'brass', diamondColor: '#e0b23a', shadowStrength: 0.55 }),

  // 2. Championship Tables
  table_steel_ball: tableTex({ nap: 0.25, weaveDensity: 46, centerWear: 0.04, lightPool: 0.72, railGrain: 0.25, railGloss: 0.85, diamond: 'pearl', diamondColor: '#f8fafc', pocketRim: '#334155' }),
  table_bronze_open: tableTex({ nap: 0.5, railGloss: 0.68, diamond: 'brass', diamondColor: '#e59a54', pocketRim: '#4d2b16' }),
  table_silver_classic: tableTex({ nap: 0.35, lightPool: 0.66, railGloss: 0.82, diamond: 'pearl', diamondColor: '#f1f5f9', pocketRim: '#3f4b59' }),
  table_arctic_trophy: tableTex({ nap: 0.25, railGrain: 0.25, lightPool: 0.78, railGloss: 0.88, diamond: 'pearl', diamondColor: '#e0f2fe', pocketRim: '#334155' }),
  table_gold_masters: tableTex({ nap: 0.32, lightPool: 0.8, railGloss: 0.9, diamond: 'brass', diamondColor: '#facc15', pocketRim: '#6e4e14', shadowStrength: 0.5 }),
  table_crimson_crown: tableTex({ nap: 0.46, lightPool: 0.7, railGloss: 0.84, diamond: 'brass', diamondColor: '#f3d06b', pocketRim: '#4a1c14' }),
  table_shadow_slate: tableTex({ nap: 0.28, centerWear: 0.04, lightPool: 0.62, railGloss: 0.58, diamond: 'brass', diamondColor: '#d98a54', pocketRim: '#1e242b' }),
  table_emerald_cup: tableTex({ nap: 0.34, lightPool: 0.78, lightRadius: 0.85, railGloss: 0.88, diamond: 'brass', diamondColor: '#f5cf64', pocketRim: '#5c3c18', shadowStrength: 0.52 }),
  table_platinum_circuit: tableTex({ nap: 0.22, lightPool: 0.82, lightRadius: 0.85, railGloss: 0.92, diamond: 'pearl', diamondColor: '#bae6fd', pocketRim: '#334155', shadowStrength: 0.52 }),
  table_obsidian_invitational: tableTex({ nap: 0.24, lightPool: 0.85, lightRadius: 0.86, railGloss: 0.95, diamond: 'brass', diamondColor: '#fbbf24', pocketRim: '#1f1a16', shadowStrength: 0.55 }),

  // 3. 8-Ball Career World Tables
  world_table_1: tableTex({ nap: 0.48, railGrain: 0.55, railGloss: 0.55, diamond: 'brass', diamondColor: '#c9a45c', pocketRim: '#2e1d10' }),
  world_table_2: tableTex({ nap: 0.34, weaveDensity: 44, lightPool: 0.62, railGrain: 0.5, railGloss: 0.72, diamond: 'pearl', diamondColor: '#cbd5e1', pocketRim: '#1e242b' }),
  world_table_3: tableTex({ nap: 0.38, weaveDensity: 42, railGrain: 0.65, railGloss: 0.45, diamond: 'brass', diamondColor: '#d8c39a', pocketRim: '#3a2718' }),
  world_table_4: tableTex({ nap: 0.6, weaveDensity: 32, railGrain: 0.5, railGloss: 0.75, diamond: 'brass', diamondColor: '#d98a4c', pocketRim: '#4a2112' }),
  world_table_5: tableTex({ nap: 0.36, lightPool: 0.6, railGrain: 0.28, railGloss: 0.85, diamond: 'pearl', diamondColor: '#9aa7b8', pocketRim: '#161a20' }),
  world_table_6: tableTex({ nap: 0.65, weaveDensity: 30, lightPool: 0.64, railGrain: 0.62, railGloss: 0.5, diamond: 'brass', diamondColor: '#3fa7a0', pocketRim: '#422b16' }),
  world_table_7: tableTex({ nap: 0.36, lightPool: 0.76, railGrain: 0.48, railGloss: 0.86, diamond: 'brass', diamondColor: '#d4af37', pocketRim: '#3a1a14', shadowStrength: 0.5 }),
  world_table_8: tableTex({ nap: 0.34, lightPool: 0.74, railGrain: 0.38, railGloss: 0.72, diamond: 'pearl', diamondColor: '#f8fafc', pocketRim: '#334155' }),
  world_table_9: tableTex({ nap: 0.55, lightPool: 0.68, railGrain: 0.65, railGloss: 0.62, diamond: 'brass', diamondColor: '#e06a2c', pocketRim: '#24120c', shadowStrength: 0.55 }),
  world_table_10: tableTex({ nap: 0.3, weaveDensity: 46, lightPool: 0.82, lightRadius: 0.86, railGrain: 0.6, railGloss: 0.92, diamond: 'brass', diamondColor: '#e0b23a', pocketRim: '#4a2a17', shadowStrength: 0.55 }),

  // 4. 9-Ball Career World Tables
  nine_world_table_1: tableTex({ nap: 0.46, railGrain: 0.45, railGloss: 0.6, diamond: 'pearl', diamondColor: '#e6d3a3', pocketRim: '#3d2814' }),
  nine_world_table_2: tableTex({ nap: 0.3, weaveDensity: 44, lightPool: 0.68, railGrain: 0.32, railGloss: 0.82, diamond: 'pearl', diamondColor: '#c0c7cf', pocketRim: '#27303a' }),
  nine_world_table_3: tableTex({ nap: 0.58, weaveDensity: 34, railGrain: 0.62, railGloss: 0.52, diamond: 'brass', diamondColor: '#4fae7a', pocketRim: '#3d2514' }),
  nine_world_table_4: tableTex({ nap: 0.62, weaveDensity: 32, lightPool: 0.66, railGrain: 0.68, railGloss: 0.42, diamond: 'pearl', diamondColor: '#e8d4a8', pocketRim: '#4a3d2f' }),
  nine_world_table_5: tableTex({ nap: 0.42, lightPool: 0.68, railGrain: 0.25, railGloss: 0.88, diamond: 'brass', diamondColor: '#c9907a', pocketRim: '#241418' }),
  nine_world_table_6: tableTex({ nap: 0.28, weaveDensity: 44, lightPool: 0.76, railGrain: 0.45, railGloss: 0.82, diamond: 'brass', diamondColor: '#e2c07d', pocketRim: '#2b1b12' }),
  nine_world_table_7: tableTex({ nap: 0.34, lightPool: 0.74, railGrain: 0.4, railGloss: 0.78, diamond: 'pearl', diamondColor: '#f8fafc', pocketRim: '#334155' }),
  nine_world_table_8: tableTex({ nap: 0.35, lightPool: 0.8, lightRadius: 0.84, railGrain: 0.48, railGloss: 0.88, diamond: 'brass', diamondColor: '#facc15', pocketRim: '#5c3c18', shadowStrength: 0.52 }),
  nine_world_table_9: tableTex({ nap: 0.52, lightPool: 0.72, railGrain: 0.66, railGloss: 0.65, diamond: 'brass', diamondColor: '#d9541e', pocketRim: '#1f100a', shadowStrength: 0.55 }),
  nine_world_table_10: tableTex({ nap: 0.28, weaveDensity: 48, lightPool: 0.84, lightRadius: 0.86, railGrain: 0.58, railGloss: 0.94, diamond: 'brass', diamondColor: '#e0b23a', pocketRim: '#4a2a17', shadowStrength: 0.55 }),

  // 5. Tournament City Tables
  table_tourn_rio: tableTex({ nap: 0.42, weaveDensity: 42, lightPool: 0.72, railGrain: 0.55, railGloss: 0.68, diamond: 'brass', diamondColor: '#f5b731', pocketRim: '#3a2210', shadowStrength: 0.48 }),
  table_tourn_amsterdam: tableTex({ nap: 0.34, weaveDensity: 44, lightPool: 0.68, railGrain: 0.48, railGloss: 0.76, diamond: 'brass', diamondColor: '#e2b45a', pocketRim: '#26140a', shadowStrength: 0.5 }),
  table_tourn_barcelona: tableTex({ nap: 0.36, weaveDensity: 44, lightPool: 0.74, railGrain: 0.5, railGloss: 0.82, diamond: 'brass', diamondColor: '#d9a441', pocketRim: '#2d0f0a', shadowStrength: 0.52 }),
  table_tourn_tokyo: tableTex({ nap: 0.24, weaveDensity: 48, lightPool: 0.78, lightRadius: 0.84, railGrain: 0.25, railGloss: 0.88, diamond: 'pearl', diamondColor: '#22d3ee', pocketRim: '#0d0d12', shadowStrength: 0.52 }),
  table_tourn_singapore: tableTex({ nap: 0.3, weaveDensity: 46, lightPool: 0.82, lightRadius: 0.85, railGrain: 0.52, railGloss: 0.9, diamond: 'brass', diamondColor: '#e5b842', pocketRim: '#220a06', shadowStrength: 0.54 }),
  table_tourn_monaco: tableTex({ nap: 0.26, weaveDensity: 50, lightPool: 0.86, lightRadius: 0.88, railGrain: 0.56, railGloss: 0.95, diamond: 'brass', diamondColor: '#e7bf52', pocketRim: '#29150a', shadowStrength: 0.56 }),
};

const FALLBACK_TABLE = tableTex();

export function getTableTexture(skinId: string): TableTexture {
  return TABLE_TEXTURES[skinId] ?? FALLBACK_TABLE;
}
