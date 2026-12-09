import { itemPrice } from '../economy/formulas';
import type { CarvingSpec, PatternSpec } from './designPatterns';
import { DESIGNED_CUES, DESIGNED_TABLES } from './skinDesigns';
import { DESIGNED_BALL_SETS, type BallPatternDef } from './ballDesigns';
import { NINE_BALL_WORLD_TABLES, WORLD_TABLE_SKINS } from './worldTables';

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
export type BallFinish = 'gloss' | 'matte' | 'pearl' | 'metallic';

export interface CueSegment {
  color: string;
  pattern: CuePattern;
  /** Subtle secondary tone for grain, burl figure, or carbon weave */
  grainColor?: string;
  /** 0.0 - 1.0 specular / clearcoat intensity */
  specular?: number;
}

export interface MaterialSpec {
  /** 0.0 (mirror/lacquer) to 1.0 (matte felt/chalk/wood) */
  roughness: number;
  /** 0.0 - 1.0 surface micro-texture / grain strength */
  textureStrength: number;
  /** Optional secondary highlight tint */
  highlightColor?: string;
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
  material?: MaterialSpec;
  /** Procedural pattern strips for [butt, wrap, forearm]. null = default segment texture. */
  segmentPatterns?: [PatternSpec | null, PatternSpec | null, PatternSpec | null];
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
  /** Rail sight diamond / marker color along cushion top */
  railSightColor?: string;
  /** Cloth weave / worsted nap intensity */
  clothWeave?: number;
  /** Procedural cloth pattern composited over feltPrimary */
  feltPattern?: PatternSpec;
  /** Carved relief strip tiled along the rail wood */
  railCarving?: CarvingSpec;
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
  finish?: BallFinish;
  numberFont?: 'sans' | 'mono';
  badgeRing?: string;
  cueBallMark?: 'none' | 'red-dot';
  /** Phenolic / resin clearcoat highlight strength (0.0 - 1.0) */
  glossStrength?: number;
  /** Subtle inner rim or shading tint on number badge */
  badgeShadowColor?: string;
  /** Procedural pattern filling the coloured region of each ball */
  ballPattern?: BallPatternDef;
  /** Soft halo drawn around each ball */
  glow?: { color: string; blur: number };
}

type RawCueSkin = Omit<CueSkin, 'price'>;
type RawTableSkin = Omit<TableClothSkin, 'price'>;
type RawBallSetSkin = Omit<BallSetSkin, 'price'>;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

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
  const factor = clamp01(1 - amount);
  const r = Math.round(((num >> 16) & 255) * factor);
  const g = Math.round(((num >> 8) & 255) * factor);
  const b = Math.round((num & 255) * factor);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function lightenHex(hex: string, amount: number): string {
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
  const amt = clamp01(amount);
  const r = Math.round(((num >> 16) & 255) + (255 - ((num >> 16) & 255)) * amt);
  const g = Math.round(((num >> 8) & 255) + (255 - ((num >> 8) & 255)) * amt);
  const b = Math.round((num & 255) + (255 - (num & 255)) * amt);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const RAW_CUE_SKINS: RawCueSkin[] = [
  {
    id: 'cue_maple_classic',
    name: 'House Maple',
    description: 'Seasoned hardrock maple butt with warm linen wrap and balanced response.',
    rarity: 'common',
    tierRank: 1,
    aimLength: 1.0,
    power: 1.0,
    spin: 1.0,
    buttColor: '#5c3317',
    wrapColor: '#231e1a',
    shaftColor: '#ead4ae',
    ferruleColor: '#f5f1e6',
    accentColor: '#c49a5a',
    segments: [
      { color: '#5c3317', grainColor: '#3a1e0c', pattern: 'wood', specular: 0.35 },
      { color: '#231e1a', grainColor: '#3a332d', pattern: 'wood', specular: 0.2 },
      { color: '#5c3317', grainColor: '#3a1e0c', pattern: 'wood', specular: 0.35 },
      { color: '#ead4ae', grainColor: '#d5b98b', pattern: 'shaft', specular: 0.45 },
    ],
    wrapStyle: 'linen',
    inlay: 'dot',
    inlayColor: '#c49a5a',
    ringColor: '#c49a5a',
    tipColor: '#2f6699',
    material: { roughness: 0.45, textureStrength: 0.35 },
  },
  {
    id: 'cue_ash_snooker',
    name: 'Ash Precision',
    description: 'Tight-grain ash shaft and stitched leather grip that extend your sightline.',
    rarity: 'rare',
    tierRank: 1,
    aimLength: 1.22,
    power: 1.04,
    spin: 1.08,
    buttColor: '#2d1e16',
    wrapColor: '#423126',
    shaftColor: '#efe0c2',
    ferruleColor: '#f6f2e7',
    accentColor: '#d4af37',
    segments: [
      { color: '#2d1e16', grainColor: '#1a100b', pattern: 'wood', specular: 0.45 },
      { color: '#423126', grainColor: '#5c4536', pattern: 'wood', specular: 0.35 },
      { color: '#2d1e16', grainColor: '#1a100b', pattern: 'wood', specular: 0.45 },
      { color: '#efe0c2', grainColor: '#dcc69e', pattern: 'shaft', specular: 0.5 },
    ],
    wrapStyle: 'leather',
    inlay: 'diamond',
    inlayColor: '#d4af37',
    ringColor: '#d4af37',
    tipColor: '#2f6699',
    material: { roughness: 0.36, textureStrength: 0.3 },
  },
  {
    id: 'cue_walnut_break',
    name: 'Walnut Heavy',
    description: 'Dense American walnut butt built for crisp, authoritative breaks.',
    rarity: 'rare',
    tierRank: 2,
    aimLength: 1.15,
    power: 1.12,
    spin: 1.1,
    buttColor: '#472918',
    wrapColor: '#1b1918',
    shaftColor: '#e7cca3',
    ferruleColor: '#f5f1e6',
    accentColor: '#b85a14',
    segments: [
      { color: '#472918', grainColor: '#29150a', pattern: 'wood', specular: 0.45 },
      { color: '#1b1918', grainColor: '#302c2a', pattern: 'wood', specular: 0.25 },
      { color: '#472918', grainColor: '#29150a', pattern: 'wood', specular: 0.45 },
      { color: '#e7cca3', grainColor: '#d1b082', pattern: 'shaft', specular: 0.45 },
    ],
    wrapStyle: 'linen',
    inlay: 'ring',
    inlayColor: '#b85a14',
    ringColor: '#b85a14',
    tipColor: '#2f6699',
    material: { roughness: 0.38, textureStrength: 0.35 },
  },
  {
    id: 'cue_carbon_strike',
    name: 'Carbon Strike',
    description: 'Twill carbon-fiber composite cue engineered for low-deflection energy transfer.',
    rarity: 'rare',
    tierRank: 3,
    aimLength: 1.2,
    power: 1.08,
    spin: 1.12,
    buttColor: '#17191d',
    wrapColor: '#a61c24',
    shaftColor: '#262930',
    ferruleColor: '#eef2f6',
    accentColor: '#cbd5e1',
    segments: [
      { color: '#17191d', grainColor: '#2c313a', pattern: 'carbon', specular: 0.7 },
      { color: '#a61c24', grainColor: '#d13842', pattern: 'carbon', specular: 0.65 },
      { color: '#17191d', grainColor: '#2c313a', pattern: 'carbon', specular: 0.7 },
      { color: '#262930', grainColor: '#3d434f', pattern: 'carbonshaft', specular: 0.75 },
    ],
    wrapStyle: 'rubber',
    inlay: 'ring',
    inlayColor: '#cbd5e1',
    ringColor: '#cbd5e1',
    tipColor: '#2563eb',
    material: { roughness: 0.22, textureStrength: 0.4 },
  },
  {
    id: 'cue_desert_burl',
    name: 'Desert Burl',
    description: 'Figured amber burl wood paired with saddle-tan stitched leather grip.',
    rarity: 'rare',
    tierRank: 4,
    aimLength: 1.26,
    power: 1.09,
    spin: 1.15,
    buttColor: '#8d5b2c',
    wrapColor: '#c29e6d',
    shaftColor: '#ebd4ab',
    ferruleColor: '#f6f2e7',
    accentColor: '#c28e18',
    segments: [
      { color: '#8d5b2c', grainColor: '#593414', pattern: 'burl', specular: 0.6 },
      { color: '#c29e6d', grainColor: '#9c7848', pattern: 'burl', specular: 0.35 },
      { color: '#8d5b2c', grainColor: '#593414', pattern: 'burl', specular: 0.6 },
      { color: '#ebd4ab', grainColor: '#d4b888', pattern: 'shaft', specular: 0.48 },
    ],
    wrapStyle: 'leather',
    inlay: 'diamond',
    inlayColor: '#c28e18',
    ringColor: '#c28e18',
    tipColor: '#2f6699',
    material: { roughness: 0.3, textureStrength: 0.42 },
  },
  {
    id: 'cue_ebony_pro',
    name: 'Ebony Master',
    description: 'Mirror-lacquered dark wood butt and laminated shaft for high-spin control.',
    rarity: 'epic',
    tierRank: 1,
    aimLength: 1.38,
    power: 1.1,
    spin: 1.25,
    buttColor: '#16171a',
    wrapColor: '#26282e',
    shaftColor: '#f1e1c4',
    ferruleColor: '#f7f4eb',
    accentColor: '#d97706',
    segments: [
      { color: '#16171a', grainColor: '#363942', pattern: 'gloss', specular: 0.85 },
      { color: '#26282e', grainColor: '#454954', pattern: 'gloss', specular: 0.5 },
      { color: '#16171a', grainColor: '#363942', pattern: 'gloss', specular: 0.85 },
      { color: '#f1e1c4', grainColor: '#dcc59e', pattern: 'shaft', specular: 0.52 },
    ],
    wrapStyle: 'leather',
    inlay: 'point',
    inlayColor: '#d97706',
    ringColor: '#d97706',
    tipColor: '#2f6699',
    material: { roughness: 0.18, textureStrength: 0.25 },
  },
  {
    id: 'cue_ivory_point',
    name: 'Ivory Point',
    description: 'Warm cream forearm spliced with crisp dark points and braided linen wrap.',
    rarity: 'epic',
    tierRank: 2,
    aimLength: 1.42,
    power: 1.1,
    spin: 1.26,
    buttColor: '#efe5cf',
    wrapColor: '#211d1a',
    shaftColor: '#ebd8b5',
    ferruleColor: '#f7f4eb',
    accentColor: '#f5ecd6',
    segments: [
      { color: '#efe5cf', grainColor: '#d6c6a5', pattern: 'wood', specular: 0.65 },
      { color: '#211d1a', grainColor: '#3b342f', pattern: 'wood', specular: 0.3 },
      { color: '#efe5cf', grainColor: '#d6c6a5', pattern: 'wood', specular: 0.65 },
      { color: '#ebd8b5', grainColor: '#d2bc93', pattern: 'shaft', specular: 0.5 },
    ],
    wrapStyle: 'linen',
    inlay: 'point',
    inlayColor: '#1b1815',
    ringColor: '#f5ecd6',
    tipColor: '#2f6699',
    material: { roughness: 0.26, textureStrength: 0.28 },
  },
  {
    id: 'cue_pearl_phantom',
    name: 'Pearl Phantom',
    description: 'Lustrous mother-of-pearl finish with slate-specked Irish linen grip.',
    rarity: 'epic',
    tierRank: 3,
    aimLength: 1.48,
    power: 1.12,
    spin: 1.3,
    buttColor: '#eae7f0',
    wrapColor: '#eceae4',
    shaftColor: '#eedcc2',
    ferruleColor: '#f7f4eb',
    accentColor: '#9ca3af',
    segments: [
      { color: '#eae7f0', grainColor: '#c7d2fe', pattern: 'pearl', specular: 0.85 },
      { color: '#eceae4', grainColor: '#64748b', pattern: 'pearl', specular: 0.45 },
      { color: '#eae7f0', grainColor: '#c7d2fe', pattern: 'pearl', specular: 0.85 },
      { color: '#eedcc2', grainColor: '#d7c29e', pattern: 'shaft', specular: 0.55 },
    ],
    wrapStyle: 'irish',
    inlay: 'dot',
    inlayColor: '#a5b4fc',
    ringColor: '#9ca3af',
    tipColor: '#2f6699',
    material: { roughness: 0.16, textureStrength: 0.32, highlightColor: '#e0e7ff' },
  },
  {
    id: 'cue_royal_oak',
    name: 'Royal Oak Tour',
    description: 'Deep tour wood with gold spear inlays, Irish linen wrap, and high spin.',
    rarity: 'legendary',
    tierRank: 1,
    aimLength: 1.58,
    power: 1.16,
    spin: 1.35,
    buttColor: '#2b1911',
    wrapColor: '#141c2b',
    shaftColor: '#f4e7ce',
    ferruleColor: '#f7f4eb',
    accentColor: '#eab308',
    segments: [
      { color: '#2b1911', grainColor: '#523121', pattern: 'wood', specular: 0.78 },
      { color: '#141c2b', grainColor: '#293854', pattern: 'wood', specular: 0.4 },
      { color: '#2b1911', grainColor: '#523121', pattern: 'wood', specular: 0.78 },
      { color: '#f4e7ce', grainColor: '#decba6', pattern: 'shaft', specular: 0.58 },
    ],
    wrapStyle: 'irish',
    inlay: 'spear',
    inlayColor: '#eab308',
    ringColor: '#eab308',
    tipColor: '#2f6699',
    material: { roughness: 0.18, textureStrength: 0.34, highlightColor: '#fde68a' },
  },
  {
    id: 'cue_midnight_crown',
    name: 'Midnight Crown',
    description: 'Piano-lacquered tour cue with midnight-navy leather grip and gold spears.',
    rarity: 'legendary',
    tierRank: 2,
    aimLength: 1.65,
    power: 1.16,
    spin: 1.35,
    buttColor: '#0e1015',
    wrapColor: '#1d2b4f',
    shaftColor: '#f3e4c6',
    ferruleColor: '#f7f4eb',
    accentColor: '#e0b23a',
    segments: [
      { color: '#0e1015', grainColor: '#2b3140', pattern: 'gloss', specular: 0.92 },
      { color: '#1d2b4f', grainColor: '#364d87', pattern: 'gloss', specular: 0.55 },
      { color: '#0e1015', grainColor: '#2b3140', pattern: 'gloss', specular: 0.92 },
      { color: '#f3e4c6', grainColor: '#dcc79f', pattern: 'shaft', specular: 0.6 },
    ],
    wrapStyle: 'leather',
    inlay: 'spear',
    inlayColor: '#e0b23a',
    ringColor: '#e0b23a',
    tipColor: '#2f6699',
    material: { roughness: 0.14, textureStrength: 0.25, highlightColor: '#fef08a' },
  },
  ...DESIGNED_CUES,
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
  feltNoise?: number;
  vignette?: number;
  clothWeave?: number;
  railSightColor?: string;
  feltPattern?: PatternSpec;
  railCarving?: CarvingSpec;
}): RawTableSkin {
  return {
    id: cfg.id,
    name: cfg.name,
    description: cfg.description,
    rarity: cfg.rarity,
    tierRank: cfg.tierRank,
    feltPrimary: cfg.felt,
    feltSecondary: darkenHex(cfg.felt, 0.22),
    railWoodLight: cfg.wood,
    railWoodDark: darkenHex(cfg.wood, 0.42),
    railTrim: cfg.trim,
    pocketType: cfg.pocketType,
    centerLogo: cfg.centerLogo,
    feltNoise: clamp01(cfg.feltNoise ?? 0.06),
    vignette: clamp01(cfg.vignette ?? 0.2),
    clothWeave: clamp01(cfg.clothWeave ?? 0.35),
    railSightColor: cfg.railSightColor ?? lightenHex(cfg.trim, 0.25),
    feltPattern: cfg.feltPattern,
    railCarving: cfg.railCarving,
  };
}

const RAW_TABLE_SKINS: RawTableSkin[] = [
  makeTable({
    id: 'table_emerald',
    name: 'Tournament Emerald',
    description: 'Traditional worsted wool billiard cloth with brass corner inlays and fluted walnut rails.',
    rarity: 'common',
    tierRank: 2,
    felt: '#145a3a',
    wood: '#5e341c',
    trim: '#b8924a',
    pocketType: 'drop',
    feltNoise: 0.06,
    vignette: 0.18,
    clothWeave: 0.32,
    feltPattern: { id: 'baizeBorder', colors: ['#145a3a', '#0f472e', '#d4b46e', '#1c704a'], scale: 1.0, opacity: 0.55 },
    railCarving: { kind: 'fluted', wood: '#5e341c', accent: '#c9a45a' },
  }),
  makeTable({
    id: 'table_navy',
    name: 'Championship Navy',
    description: 'High-contrast tournament slate-blue cloth with silver perimeter striping and Greek key mahogany rails.',
    rarity: 'rare',
    tierRank: 1,
    felt: '#193a5e',
    wood: '#4a2618',
    trim: '#cbd5e1',
    pocketType: 'drop',
    feltNoise: 0.05,
    vignette: 0.2,
    clothWeave: 0.3,
    feltPattern: { id: 'baizeBorder', colors: ['#193a5e', '#112a46', '#cbd5e1', '#265382'], scale: 1.1, opacity: 0.55 },
    railCarving: { kind: 'greekKey', wood: '#4a2618', accent: '#cbd5e1' },
  }),
  makeTable({
    id: 'table_burgundy',
    name: 'Parlor Burgundy',
    description: 'Classic club claret jacquard damask baize with marquetry-inlaid cherry wood rails and net pockets.',
    rarity: 'rare',
    tierRank: 2,
    felt: '#691c27',
    wood: '#612e1d',
    trim: '#d4af37',
    pocketType: 'net',
    feltNoise: 0.08,
    vignette: 0.24,
    clothWeave: 0.45,
    feltPattern: { id: 'parlorDamask', colors: ['#691c27', '#4a111a', '#d4af37', '#822634'], scale: 1.0, opacity: 0.55 },
    railCarving: { kind: 'inlaidBand', wood: '#612e1d', accent: '#d4af37' },
  }),
  makeTable({
    id: 'table_arctic',
    name: 'Arctic Frost',
    description: 'Cool glacier-blue frosted crystal cloth framed in rope-carved pale ash rails with silver trim.',
    rarity: 'rare',
    tierRank: 3,
    felt: '#6aa4c4',
    wood: '#dac9a8',
    trim: '#e2e8f0',
    pocketType: 'drop',
    feltNoise: 0.05,
    vignette: 0.16,
    clothWeave: 0.28,
    feltPattern: { id: 'frost', colors: ['#528dad', '#8bc2de', '#f0f9ff'], scale: 1.0, seed: 11, opacity: 0.48 },
    railCarving: { kind: 'rope', wood: '#dac9a8', accent: '#6290ad' },
  }),
  makeTable({
    id: 'table_plum',
    name: 'Velvet Plum',
    description: 'Deep aubergine damask baize paired with vine-carved ebonized rails and gold hardware.',
    rarity: 'rare',
    tierRank: 4,
    felt: '#492256',
    wood: '#1c1412',
    trim: '#d4af37',
    pocketType: 'drop',
    feltNoise: 0.08,
    vignette: 0.26,
    clothWeave: 0.45,
    feltPattern: { id: 'parlorDamask', colors: ['#492256', '#31143b', '#d4af37', '#673378'], scale: 1.2, opacity: 0.55 },
    railCarving: { kind: 'vine', wood: '#1c1412', accent: '#d4af37' },
  }),
  makeTable({
    id: 'table_charcoal',
    name: 'Obsidian Slate',
    description: 'Low-glare Damascus charcoal worsted cloth with riveted smoked oak rails.',
    rarity: 'epic',
    tierRank: 1,
    felt: '#27303a',
    wood: '#40352e',
    trim: '#94a3b8',
    pocketType: 'drop',
    feltNoise: 0.05,
    vignette: 0.24,
    clothWeave: 0.3,
    feltPattern: { id: 'damascus', colors: ['#1d242c', '#2b3540', '#3d4a59', '#232b34'], scale: 1.25, seed: 17, opacity: 0.52 },
    railCarving: { kind: 'riveted', wood: '#40352e', accent: '#94a3b8' },
  }),
  makeTable({
    id: 'table_camel',
    name: 'Camel Cashmere',
    description: 'Warm sand-toned basketweave cashmere baize framed in fluted espresso walnut rails.',
    rarity: 'epic',
    tierRank: 2,
    felt: '#7e6443',
    wood: '#3d2518',
    trim: '#e2c07d',
    pocketType: 'drop',
    feltNoise: 0.07,
    vignette: 0.2,
    clothWeave: 0.4,
    feltPattern: { id: 'cashmereWeave', colors: ['#7e6443', '#634d31', '#967954', '#e2c07d'], scale: 1.1, opacity: 0.55 },
    railCarving: { kind: 'fluted', wood: '#3d2518', accent: '#e2c07d' },
  }),
  makeTable({
    id: 'table_crimson',
    name: 'Club Crimson',
    description: 'Rich scarlet herringbone cloth with inlaid teakwood rails and woven cord pocket nets.',
    rarity: 'epic',
    tierRank: 3,
    felt: '#9f202a',
    wood: '#b37138',
    trim: '#eed8ae',
    pocketType: 'net',
    feltNoise: 0.07,
    vignette: 0.22,
    clothWeave: 0.38,
    feltPattern: { id: 'herringbone', colors: ['#9f202a', '#78151d', '#b82e39', '#eed8ae'], scale: 1.05, opacity: 0.52 },
    railCarving: { kind: 'inlaidBand', wood: '#b37138', accent: '#eed8ae' },
  }),
  makeTable({
    id: 'table_grand_final',
    name: 'Grand Final',
    description: 'Signature deep teal championship cloth with arena medallion framing and Celtic gold-carved rails.',
    rarity: 'legendary',
    tierRank: 1,
    felt: '#0e6666',
    wood: '#4c2b18',
    trim: '#e0b23a',
    pocketType: 'drop',
    centerLogo: 'MAYOR CUP',
    feltNoise: 0.04,
    vignette: 0.22,
    clothWeave: 0.28,
    feltPattern: { id: 'grandMedallion', colors: ['#0e6666', '#084747', '#e0b23a', '#5eead4'], scale: 1.0, opacity: 0.58 },
    railCarving: { kind: 'celtic', wood: '#4c2b18', accent: '#e0b23a' },
  }),
  ...DESIGNED_TABLES,
  ...WORLD_TABLE_SKINS,
  ...NINE_BALL_WORLD_TABLES,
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
  ...DESIGNED_BALL_SETS,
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
  const rawSegments: [CueSegment, CueSegment, CueSegment, CueSegment] = skin.segments ?? [
    { color: skin.buttColor, pattern: 'wood' },
    { color: skin.wrapColor, pattern: 'wood' },
    { color: skin.buttColor, pattern: 'wood' },
    { color: skin.shaftColor, pattern: 'shaft' },
  ];

  const segments: [CueSegment, CueSegment, CueSegment, CueSegment] = [
    {
      ...rawSegments[0],
      grainColor: rawSegments[0].grainColor ?? darkenHex(rawSegments[0].color, 0.35),
      specular: rawSegments[0].specular ?? 0.45,
    },
    {
      ...rawSegments[1],
      grainColor: rawSegments[1].grainColor ?? lightenHex(rawSegments[1].color, 0.25),
      specular: rawSegments[1].specular ?? 0.3,
    },
    {
      ...rawSegments[2],
      grainColor: rawSegments[2].grainColor ?? darkenHex(rawSegments[2].color, 0.35),
      specular: rawSegments[2].specular ?? 0.45,
    },
    {
      ...rawSegments[3],
      grainColor: rawSegments[3].grainColor ?? darkenHex(rawSegments[3].color, 0.12),
      specular: rawSegments[3].specular ?? 0.5,
    },
  ];

  const migrated: Required<CueSkin> = {
    ...(skin as CueSkin),
    price: 0,
    rarity: skin.rarity ?? 'common',
    tierRank: skin.tierRank ?? 1,
    segments,
    wrapStyle: skin.wrapStyle ?? 'linen',
    inlay: skin.inlay ?? 'dot',
    inlayColor: skin.inlayColor ?? skin.accentColor,
    ringColor: skin.ringColor ?? skin.accentColor,
    tipColor: skin.tipColor ?? '#2f6699',
    material: skin.material ?? {
      roughness: 0.35,
      textureStrength: 0.32,
      highlightColor: lightenHex(skin.accentColor, 0.35),
    },
    segmentPatterns: skin.segmentPatterns ?? [null, null, null],
  };
  return attachComputedPrice(migrated, skin);
}

export function migrateTableSkin(skin: RawTableSkin | TableClothSkin): TableClothSkin & {
  rarity: Rarity;
  tierRank: number;
  pocketType: 'drop' | 'net';
  feltNoise: number;
  vignette: number;
  clothWeave: number;
  railSightColor: string;
} {
  const trim = skin.railTrim ?? '#b8924a';
  const migrated = {
    ...skin,
    rarity: skin.rarity ?? 'common',
    tierRank: skin.tierRank ?? 1,
    pocketType: skin.pocketType ?? 'drop',
    feltNoise: skin.feltNoise ?? 0.06,
    vignette: skin.vignette ?? 0.2,
    clothWeave: skin.clothWeave ?? 0.35,
    railSightColor: skin.railSightColor ?? lightenHex(trim, 0.25),
  };
  return attachComputedPrice(migrated, skin);
}

export function migrateBallSetSkin(skin: RawBallSetSkin | BallSetSkin): BallSetSkin & {
  rarity: Rarity;
  tierRank: number;
  finish: BallFinish;
  numberFont: 'sans' | 'mono';
  cueBallMark: 'none' | 'red-dot';
  glossStrength: number;
  badgeShadowColor: string;
} {
  const finish: BallFinish = skin.finish ?? 'gloss';
  const defaultGloss =
    finish === 'metallic' ? 0.92 : finish === 'pearl' ? 0.85 : finish === 'gloss' ? 0.72 : 0.28;
  const migrated = {
    ...skin,
    rarity: skin.rarity ?? 'common',
    tierRank: skin.tierRank ?? 1,
    finish,
    numberFont: skin.numberFont ?? 'sans',
    cueBallMark: skin.cueBallMark ?? 'none',
    glossStrength: skin.glossStrength ?? defaultGloss,
    badgeShadowColor: skin.badgeShadowColor ?? darkenHex(skin.numberBadgeBg, 0.16),
  };
  return attachComputedPrice(migrated, skin);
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
  clothWeave: number;
  railSightColor: string;
};
export function migrateSkin(
  skin: RawBallSetSkin | BallSetSkin
): BallSetSkin & {
  rarity: Rarity;
  tierRank: number;
  finish: BallFinish;
  numberFont: 'sans' | 'mono';
  cueBallMark: 'none' | 'red-dot';
  glossStrength: number;
  badgeShadowColor: string;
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