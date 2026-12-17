/**
 * ============================================================================
 * SHARED SKIN TYPES & COLOR/PRICING HELPERS
 * ============================================================================
 * Shared interfaces and pure utility helpers used across the separated:
 *  - Cues   (`src/data/cues/`)
 *  - Tables (`src/data/tables/` and `src/data/worldTables.ts`)
 *  - Balls  (`src/data/balls/`)
 *
 * Edit cue designs in `src/data/cues/`, table designs in `src/data/tables/`,
 * and ball set designs in `src/data/balls/`.
 */

import type { CarvingSpec, PatternSpec, PatternId } from './designPatterns';
import { itemPrice } from '../economy/formulas';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

// ----------------------------------------------------------------------------
// CUE TYPES
// ----------------------------------------------------------------------------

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
  // Procedural cue rendering fields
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

// ----------------------------------------------------------------------------
// TABLE TYPES
// ----------------------------------------------------------------------------

export type CenterLogoStyle =
  | 'arched_crest'
  | 'stencil_cut'
  | 'stacked_split'
  | 'tall_deco'
  | 'hollow_double'
  | 'engraved_serif'
  | 'italic_ribbon'
  | 'offset_echo'
  | 'arched_cupped'
  | 'cyber_tracked'
  | 'slanted_speed'
  | 'monogram_caps'
  | 'octagon_plaque'
  | 'pillared_roman'
  | 'diamond_badge'
  | 'wave_playful'
  | 'hollow_serif'
  | 'stacked_serif_crest';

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
  centerLogoStyle?: CenterLogoStyle;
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

// ----------------------------------------------------------------------------
// BALL SET TYPES
// ----------------------------------------------------------------------------

export type BallFinish = 'gloss' | 'matte' | 'pearl' | 'metallic';
export type ToneMode = 'marble' | 'nebula' | 'lava' | 'steel' | 'scales' | 'chevron' | 'croc' | 'deco';

export interface BallPatternDef {
  id: PatternId;
  mode: ToneMode;
  /** Vein / gold line colour where the mode uses one */
  accent?: string;
  scale?: number;
  /** 0.45-0.7 keeps the ball colour recognisable */
  opacity: number;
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

export type RawCueSkin = Omit<CueSkin, 'price'>;
export type RawTableSkin = Omit<TableClothSkin, 'price'>;
export type RawBallSetSkin = Omit<BallSetSkin, 'price'>;

export type AnySkin =
  | CueSkin
  | TableClothSkin
  | BallSetSkin
  | RawCueSkin
  | RawTableSkin
  | RawBallSetSkin;

// ----------------------------------------------------------------------------
// PURE COLOR & PRICING UTILITIES
// ----------------------------------------------------------------------------

export function clamp01(v: number): number {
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

export function countByRarity<T extends { rarity: Rarity }>(items: readonly T[]): Record<Rarity, number> {
  const counts: Record<Rarity, number> = { common: 0, rare: 0, epic: 0, legendary: 0 };
  for (const it of items) counts[it.rarity] += 1;
  return counts;
}

export function computeSkinPrice(
  skin: AnySkin,
  rarityCounts: Record<Rarity, number>
): number {
  const rarity: Rarity = skin.rarity ?? 'common';
  const tierRank = skin.tierRank ?? 1;

  if ('buttColor' in skin) {
    return itemPrice({
      rarity,
      tierRank,
      countInRarity: rarityCounts[rarity],
      cue: {
        aimLength: skin.aimLength,
        power: skin.power,
        spin: skin.spin,
      },
    });
  }

  return itemPrice({
    rarity,
    tierRank,
    countInRarity: rarityCounts[rarity],
  });
}

export function attachComputedPrice<T extends object>(
  target: T,
  source: AnySkin,
  rarityCounts: Record<Rarity, number>
): T & { readonly price: number } {
  Object.defineProperty(target, 'price', {
    enumerable: true,
    configurable: true,
    get: () => computeSkinPrice(source, rarityCounts),
  });
  return target as T & { readonly price: number };
}
