// Realism layer for cue, table and ball skins. Keyed by skin id so the skins file stays untouched.
// The renderer reads these values; see getCueTexture / getTableTexture / getBallTexture.
import { BALL_TEXTURE_OVERRIDES } from './ballDesigns';

export interface CueTexture {
  grainContrast: number; // 0-1 wood grain line contrast
  grainScale: number; // grain lines across the cue width
  grainWobble: number; // 0-1 grain waviness
  gloss: number; // 0-1 specular strength
  glossWidth: number; // highlight band, fraction of cue width
  clearcoat: boolean; // soft secondary highlight
  edgeShade: number; // 0-1 cylinder shading toward the silhouette edges
  wrapWeave: number; // 0-1 wrap fabric/leather texture strength
  wrapStitch: string | null; // stitch colour for leather wraps
  ferruleTint: string; // warm ivory instead of flat white
  jointRing: 'steel' | 'brass' | 'none';
  patternScale: number; // carbon twill size / burl swirl size
  iridescence: [string, string] | null; // pearl hue shift
}

export interface TableTexture {
  nap: number; // 0-1 cloth fuzz
  weaveDensity: number; // threads per 100px
  centerWear: number; // 0-1 lighter worn lane under the lights
  lightPool: number; // 0-1 overhead light intensity
  lightRadius: number; // fraction of table width
  railGrain: number; // 0-1
  railGrainScale: number;
  railGloss: number; // 0-1
  cushionShade: number; // 0-1 darker cushion nose
  diamond: 'pearl' | 'brass' | 'none';
  diamondColor: string;
  pocketRim: string; // leather or metal pocket lip
  pocketDepth: number; // 0-1 inner shadow
  shadowStrength: number; // 0-1 ball and cue shadow on cloth
}

export interface BallTexture {
  specular: number; // 0-1 highlight strength
  specularSize: number; // highlight radius, fraction of ball radius
  rimLight: number; // 0-1 cool edge reflection
  reflection: number; // 0-1 faint environment reflection
  bump: number; // 0-1 orange-peel micro texture
  numberInk: string;
  badgeShadow: number; // 0-1 soft shadow under the number badge
  stripeEdgeSoft: number; // 0-1 stripe edge anti-alias softness
  shadeDark: number; // 0-1 terminator darkening on the lower side
}

const CUE_BASE: Record<string, Partial<CueTexture>> = {
  wood: { grainContrast: 0.35, grainScale: 18, grainWobble: 0.35, gloss: 0.35, glossWidth: 0.22 },
  burl: { grainContrast: 0.55, grainScale: 9, grainWobble: 0.85, gloss: 0.5, glossWidth: 0.2, patternScale: 1.4 },
  carbon: { grainContrast: 0.6, gloss: 0.55, glossWidth: 0.16, patternScale: 1 },
  pearl: { grainContrast: 0.05, gloss: 0.85, glossWidth: 0.26, clearcoat: true },
  gloss: { grainContrast: 0.05, gloss: 0.95, glossWidth: 0.2, clearcoat: true },
};

function cue(base: keyof typeof CUE_BASE, over: Partial<CueTexture> = {}): CueTexture {
  return {
    grainContrast: 0.3,
    grainScale: 16,
    grainWobble: 0.3,
    gloss: 0.4,
    glossWidth: 0.2,
    clearcoat: false,
    edgeShade: 0.45,
    wrapWeave: 0.5,
    wrapStitch: null,
    ferruleTint: '#f3ead6',
    jointRing: 'steel',
    patternScale: 1,
    iridescence: null,
    ...CUE_BASE[base],
    ...over,
  };
}

export const CUE_TEXTURES: Record<string, CueTexture> = {
  cue_maple_classic: cue('wood', { grainContrast: 0.4, wrapWeave: 0.7, jointRing: 'none' }),
  cue_ash_snooker: cue('wood', { grainContrast: 0.5, grainScale: 24, wrapStitch: '#8a6b3a', jointRing: 'brass' }),
  cue_walnut_break: cue('wood', { grainContrast: 0.55, grainScale: 14, grainWobble: 0.5, wrapWeave: 0.75 }),
  cue_carbon_strike: cue('carbon', { wrapWeave: 0.3, patternScale: 0.8, jointRing: 'steel', edgeShade: 0.55 }),
  cue_desert_burl: cue('burl', { wrapStitch: '#5b3a1a', wrapWeave: 0.6, jointRing: 'brass' }),
  cue_ebony_pro: cue('gloss', { wrapStitch: '#d97706', wrapWeave: 0.45, jointRing: 'brass' }),
  cue_ivory_point: cue('wood', { grainContrast: 0.2, gloss: 0.6, clearcoat: true, wrapWeave: 0.7 }),
  cue_pearl_phantom: cue('pearl', { iridescence: ['#c7d2fe', '#fbcfe8'], wrapWeave: 0.8, jointRing: 'steel' }),
  cue_royal_oak: cue('wood', { grainContrast: 0.5, gloss: 0.7, clearcoat: true, wrapWeave: 0.8, jointRing: 'brass' }),
  cue_midnight_crown: cue('gloss', { wrapStitch: '#e0b23a', wrapWeave: 0.45, jointRing: 'brass', edgeShade: 0.6 }),
  // Designed cues
  cue_birdseye: cue('wood', { grainContrast: 0.45, grainScale: 16, grainWobble: 0.65, gloss: 0.52, wrapWeave: 0.72, jointRing: 'steel' }),
  cue_rosewood: cue('wood', { grainContrast: 0.5, grainScale: 20, grainWobble: 0.35, gloss: 0.58, clearcoat: true, wrapStitch: '#c29b61', wrapWeave: 0.6, jointRing: 'brass' }),
  cue_dragon_scale: cue('gloss', { gloss: 0.92, glossWidth: 0.22, clearcoat: true, edgeShade: 0.58, wrapStitch: '#d4af37', wrapWeave: 0.55, jointRing: 'brass' }),
  cue_cobra: cue('gloss', { gloss: 0.72, glossWidth: 0.24, clearcoat: true, edgeShade: 0.52, wrapStitch: '#c9a227', wrapWeave: 0.65, jointRing: 'brass' }),
  cue_damascus: cue('carbon', { gloss: 0.68, glossWidth: 0.18, clearcoat: false, edgeShade: 0.58, wrapWeave: 0.35, jointRing: 'steel' }),
  cue_celtic: cue('gloss', { gloss: 0.84, glossWidth: 0.22, clearcoat: true, edgeShade: 0.55, wrapStitch: '#c9a227', wrapWeave: 0.6, jointRing: 'brass' }),
  cue_olympian: cue('wood', { grainContrast: 0.24, gloss: 0.55, clearcoat: true, wrapStitch: '#9a7b2f', wrapWeave: 0.55, jointRing: 'brass' }),
  cue_gatsby: cue('gloss', { gloss: 0.96, glossWidth: 0.2, clearcoat: true, edgeShade: 0.62, wrapStitch: '#d4af37', wrapWeave: 0.45, jointRing: 'brass' }),
  cue_marble_palace: cue('pearl', { gloss: 0.88, glossWidth: 0.25, clearcoat: true, edgeShade: 0.5, iridescence: ['#f8fafc', '#fef3c7'], wrapStitch: '#d4af37', wrapWeave: 0.55, jointRing: 'brass' }),
  cue_galaxy: cue('gloss', { gloss: 0.96, glossWidth: 0.24, clearcoat: true, edgeShade: 0.6, iridescence: ['#38bdf8', '#c084fc'], wrapWeave: 0.4, jointRing: 'steel' }),
  cue_magma: cue('gloss', { gloss: 0.82, glossWidth: 0.2, clearcoat: true, edgeShade: 0.62, wrapWeave: 0.45, jointRing: 'brass' }),
  cue_tribal: cue('wood', { grainContrast: 0.3, gloss: 0.48, wrapWeave: 0.72, jointRing: 'steel' }),
  cue_croc: cue('gloss', { gloss: 0.74, glossWidth: 0.22, clearcoat: true, edgeShade: 0.56, wrapStitch: '#b8924a', wrapWeave: 0.68, jointRing: 'brass' }),
  cue_runestone: cue('gloss', { gloss: 0.9, glossWidth: 0.22, clearcoat: true, edgeShade: 0.58, iridescence: ['#22d3ee', '#818cf8'], wrapStitch: '#67e8f9', wrapWeave: 0.55, jointRing: 'steel' }),
  cue_highland: cue('wood', { grainContrast: 0.42, gloss: 0.55, clearcoat: true, wrapWeave: 0.78, jointRing: 'brass' }),
};

function table(over: Partial<TableTexture> = {}): TableTexture {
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
  table_emerald: table({ nap: 0.45, railGloss: 0.5, diamond: 'pearl' }),
  table_navy: table({ nap: 0.4, railGloss: 0.6, diamondColor: '#e2e8f0' }),
  table_burgundy: table({ nap: 0.6, railGloss: 0.65, diamond: 'brass', diamondColor: '#d4af37', pocketRim: '#3a2418' }),
  table_arctic: table({ nap: 0.35, railGrain: 0.3, railGloss: 0.7, diamondColor: '#cbd5e1', lightPool: 0.65 }),
  table_plum: table({ nap: 0.6, railGrain: 0.25, railGloss: 0.85, diamond: 'brass', diamondColor: '#d4af37' }),
  table_charcoal: table({ nap: 0.35, centerWear: 0.05, railGloss: 0.45, diamondColor: '#94a3b8' }),
  table_camel: table({ nap: 0.65, weaveDensity: 30, railGloss: 0.6, diamond: 'brass', diamondColor: '#e2c07d' }),
  table_crimson: table({ nap: 0.55, railGrain: 0.6, railGloss: 0.5, pocketRim: '#3b2514' }),
  table_grand_final: table({ nap: 0.4, lightPool: 0.75, lightRadius: 0.85, railGloss: 0.8, diamond: 'brass', diamondColor: '#e0b23a', shadowStrength: 0.55 }),
  table_steel_ball: table({ nap: 0.25, weaveDensity: 46, centerWear: 0.04, lightPool: 0.72, railGrain: 0.25, railGloss: 0.85, diamond: 'pearl', diamondColor: '#f8fafc', pocketRim: '#334155' }),
  table_bronze_open: table({ nap: 0.5, railGloss: 0.68, diamond: 'brass', diamondColor: '#e59a54', pocketRim: '#4d2b16' }),
  table_silver_classic: table({ nap: 0.35, lightPool: 0.66, railGloss: 0.82, diamond: 'pearl', diamondColor: '#f1f5f9', pocketRim: '#3f4b59' }),
  table_arctic_trophy: table({ nap: 0.25, railGrain: 0.25, lightPool: 0.78, railGloss: 0.88, diamond: 'pearl', diamondColor: '#e0f2fe', pocketRim: '#334155' }),
  table_gold_masters: table({ nap: 0.32, lightPool: 0.8, railGloss: 0.9, diamond: 'brass', diamondColor: '#facc15', pocketRim: '#6e4e14', shadowStrength: 0.5 }),
  table_crimson_crown: table({ nap: 0.46, lightPool: 0.7, railGloss: 0.84, diamond: 'brass', diamondColor: '#f3d06b', pocketRim: '#4a1c14' }),
  table_shadow_slate: table({ nap: 0.28, centerWear: 0.04, lightPool: 0.62, railGloss: 0.58, diamond: 'brass', diamondColor: '#d98a54', pocketRim: '#1e242b' }),
  table_emerald_cup: table({ nap: 0.34, lightPool: 0.78, lightRadius: 0.85, railGloss: 0.88, diamond: 'brass', diamondColor: '#f5cf64', pocketRim: '#5c3c18', shadowStrength: 0.52 }),
  table_platinum_circuit: table({ nap: 0.22, lightPool: 0.82, lightRadius: 0.85, railGloss: 0.92, diamond: 'pearl', diamondColor: '#bae6fd', pocketRim: '#334155', shadowStrength: 0.52 }),
  table_obsidian_invitational: table({ nap: 0.24, lightPool: 0.85, lightRadius: 0.86, railGloss: 0.95, diamond: 'brass', diamondColor: '#fbbf24', pocketRim: '#1f1a16', shadowStrength: 0.55 }),
  world_table_1: table({ nap: 0.48, railGrain: 0.55, railGloss: 0.55, diamond: 'brass', diamondColor: '#c9a45c', pocketRim: '#2e1d10' }),
  world_table_2: table({ nap: 0.34, weaveDensity: 44, lightPool: 0.62, railGrain: 0.5, railGloss: 0.72, diamond: 'pearl', diamondColor: '#cbd5e1', pocketRim: '#1e242b' }),
  world_table_3: table({ nap: 0.38, weaveDensity: 42, railGrain: 0.65, railGloss: 0.45, diamond: 'brass', diamondColor: '#d8c39a', pocketRim: '#3a2718' }),
  world_table_4: table({ nap: 0.6, weaveDensity: 32, railGrain: 0.5, railGloss: 0.75, diamond: 'brass', diamondColor: '#d98a4c', pocketRim: '#4a2112' }),
  world_table_5: table({ nap: 0.36, lightPool: 0.6, railGrain: 0.28, railGloss: 0.85, diamond: 'pearl', diamondColor: '#9aa7b8', pocketRim: '#161a20' }),
  world_table_6: table({ nap: 0.65, weaveDensity: 30, lightPool: 0.64, railGrain: 0.62, railGloss: 0.5, diamond: 'brass', diamondColor: '#3fa7a0', pocketRim: '#422b16' }),
  world_table_7: table({ nap: 0.36, lightPool: 0.76, railGrain: 0.48, railGloss: 0.86, diamond: 'brass', diamondColor: '#d4af37', pocketRim: '#3a1a14', shadowStrength: 0.5 }),
  world_table_8: table({ nap: 0.34, lightPool: 0.74, railGrain: 0.38, railGloss: 0.72, diamond: 'pearl', diamondColor: '#f8fafc', pocketRim: '#334155' }),
  world_table_9: table({ nap: 0.55, lightPool: 0.68, railGrain: 0.65, railGloss: 0.62, diamond: 'brass', diamondColor: '#e06a2c', pocketRim: '#24120c', shadowStrength: 0.55 }),
  world_table_10: table({ nap: 0.3, weaveDensity: 46, lightPool: 0.82, lightRadius: 0.86, railGrain: 0.6, railGloss: 0.92, diamond: 'brass', diamondColor: '#e0b23a', pocketRim: '#4a2a17', shadowStrength: 0.55 }),
  nine_world_table_1: table({ nap: 0.46, railGrain: 0.45, railGloss: 0.6, diamond: 'pearl', diamondColor: '#e6d3a3', pocketRim: '#3d2814' }),
  nine_world_table_2: table({ nap: 0.3, weaveDensity: 44, lightPool: 0.68, railGrain: 0.32, railGloss: 0.82, diamond: 'pearl', diamondColor: '#c0c7cf', pocketRim: '#27303a' }),
  nine_world_table_3: table({ nap: 0.58, weaveDensity: 34, railGrain: 0.62, railGloss: 0.52, diamond: 'brass', diamondColor: '#4fae7a', pocketRim: '#3d2514' }),
  nine_world_table_4: table({ nap: 0.62, weaveDensity: 32, lightPool: 0.66, railGrain: 0.68, railGloss: 0.42, diamond: 'pearl', diamondColor: '#e8d4a8', pocketRim: '#4a3d2f' }),
  nine_world_table_5: table({ nap: 0.42, lightPool: 0.68, railGrain: 0.25, railGloss: 0.88, diamond: 'brass', diamondColor: '#c9907a', pocketRim: '#241418' }),
  nine_world_table_6: table({ nap: 0.28, weaveDensity: 44, lightPool: 0.76, railGrain: 0.45, railGloss: 0.82, diamond: 'brass', diamondColor: '#e2c07d', pocketRim: '#2b1b12' }),
  nine_world_table_7: table({ nap: 0.34, lightPool: 0.74, railGrain: 0.4, railGloss: 0.78, diamond: 'pearl', diamondColor: '#f8fafc', pocketRim: '#334155' }),
  nine_world_table_8: table({ nap: 0.35, lightPool: 0.8, lightRadius: 0.84, railGrain: 0.48, railGloss: 0.88, diamond: 'brass', diamondColor: '#facc15', pocketRim: '#5c3c18', shadowStrength: 0.52 }),
  nine_world_table_9: table({ nap: 0.52, lightPool: 0.72, railGrain: 0.66, railGloss: 0.65, diamond: 'brass', diamondColor: '#d9541e', pocketRim: '#1f100a', shadowStrength: 0.55 }),
  nine_world_table_10: table({ nap: 0.28, weaveDensity: 48, lightPool: 0.84, lightRadius: 0.86, railGrain: 0.58, railGloss: 0.94, diamond: 'brass', diamondColor: '#e0b23a', pocketRim: '#4a2a17', shadowStrength: 0.55 }),
  table_tourn_rio: table({ nap: 0.42, weaveDensity: 42, lightPool: 0.72, railGrain: 0.55, railGloss: 0.68, diamond: 'brass', diamondColor: '#f5b731', pocketRim: '#3a2210', shadowStrength: 0.48 }),
  table_tourn_amsterdam: table({ nap: 0.34, weaveDensity: 44, lightPool: 0.68, railGrain: 0.48, railGloss: 0.76, diamond: 'brass', diamondColor: '#e2b45a', pocketRim: '#26140a', shadowStrength: 0.5 }),
  table_tourn_barcelona: table({ nap: 0.36, weaveDensity: 44, lightPool: 0.74, railGrain: 0.5, railGloss: 0.82, diamond: 'brass', diamondColor: '#d9a441', pocketRim: '#2d0f0a', shadowStrength: 0.52 }),
  table_tourn_tokyo: table({ nap: 0.24, weaveDensity: 48, lightPool: 0.78, lightRadius: 0.84, railGrain: 0.25, railGloss: 0.88, diamond: 'pearl', diamondColor: '#22d3ee', pocketRim: '#0d0d12', shadowStrength: 0.52 }),
  table_tourn_singapore: table({ nap: 0.3, weaveDensity: 46, lightPool: 0.82, lightRadius: 0.85, railGrain: 0.52, railGloss: 0.9, diamond: 'brass', diamondColor: '#e5b842', pocketRim: '#220a06', shadowStrength: 0.54 }),
  table_tourn_monaco: table({ nap: 0.26, weaveDensity: 50, lightPool: 0.86, lightRadius: 0.88, railGrain: 0.56, railGloss: 0.95, diamond: 'brass', diamondColor: '#e7bf52', pocketRim: '#29150a', shadowStrength: 0.56 }),
};

const BALL_BY_FINISH: Record<'gloss' | 'matte' | 'pearl' | 'metallic', BallTexture> = {
  gloss: { specular: 0.9, specularSize: 0.28, rimLight: 0.3, reflection: 0.18, bump: 0.04, numberInk: '#111111', badgeShadow: 0.25, stripeEdgeSoft: 0.5, shadeDark: 0.5 },
  matte: { specular: 0.25, specularSize: 0.55, rimLight: 0.1, reflection: 0.03, bump: 0.12, numberInk: '#1a1a1a', badgeShadow: 0.15, stripeEdgeSoft: 0.7, shadeDark: 0.42 },
  pearl: { specular: 0.95, specularSize: 0.32, rimLight: 0.45, reflection: 0.3, bump: 0.02, numberInk: '#1a1a24', badgeShadow: 0.3, stripeEdgeSoft: 0.5, shadeDark: 0.45 },
  metallic: { specular: 1, specularSize: 0.22, rimLight: 0.6, reflection: 0.45, bump: 0.02, numberInk: '#0b0b0f', badgeShadow: 0.35, stripeEdgeSoft: 0.4, shadeDark: 0.6 },
};

export const BALL_TEXTURES: Record<string, Partial<BallTexture>> = {
  balls_classic: {},
  balls_tv_pro: { specular: 1, reflection: 0.22 },
  balls_pastel: { numberInk: '#2b2b33' },
  balls_matte_studio: { bump: 0.16 },
  balls_vintage: { specular: 0.4, bump: 0.18, numberInk: '#2a2118' },
  balls_pearl_gala: { reflection: 0.35 },
  balls_chrome_elite: {},
};

const FALLBACK_CUE = cue('wood');
const FALLBACK_TABLE = table();

export function getCueTexture(skinId: string): CueTexture {
  return CUE_TEXTURES[skinId] ?? FALLBACK_CUE;
}

export function getTableTexture(skinId: string): TableTexture {
  return TABLE_TEXTURES[skinId] ?? FALLBACK_TABLE;
}

export function getBallTexture(skinId: string, finish: 'gloss' | 'matte' | 'pearl' | 'metallic' = 'gloss'): BallTexture {
  return {
    ...BALL_BY_FINISH[finish],
    ...(BALL_TEXTURES[skinId] ?? {}),
    ...(BALL_TEXTURE_OVERRIDES[skinId] ?? {}),
  };
}
