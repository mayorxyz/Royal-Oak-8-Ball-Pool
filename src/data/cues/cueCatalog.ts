/**
 * ============================================================================
 * CUE DESIGNS CATALOG (`src/data/cues/cueCatalog.ts`)
 * ============================================================================
 * All cue stick designs live in this file for isolated editing.
 *
 * Sections:
 *   1. CORE_CUE_SKINS  — House Maple through Midnight Crown (classic wood,
 *                        carbon, burl, pearl & lacquered cues)
 *   2. DESIGNED_CUES   — Procedural/patterned sticks (Birdseye Maple,
 *                        Dragon Scale, Cobra, Damascus, Nebula, Magma, etc.)
 *   3. RAW_CUE_SKINS   — Combined raw list before runtime migration & pricing
 *
 * To edit a single cue's colors, stats (aimLength/power/spin), wrapStyle,
 * inlay, or segmentPatterns, find its `id` below and modify only that entry.
 * Material gloss, grain, stitch color & joint ring details live in:
 *   -> `src/data/cues/cueTextures.ts`
 * Cue sprite canvas drawing lives in:
 *   -> `src/render/cueSprites.ts` (and 3D world lighting in `src/render/cue.ts`)
 */

import type { PatternSpec } from '../designPatterns';
import type { CueSkin, RawCueSkin } from '../skinShared';

export interface CueDesignFields {
  /** Procedural patterns for [butt, wrap, forearm]. null = plain segment colour + grain/gloss. */
  segmentPatterns: [PatternSpec | null, PatternSpec | null, PatternSpec | null];
}

export type DesignedCue = Omit<CueSkin, 'price'> & CueDesignFields;

/**
 * Helper for building designed/patterned cues concisely.
 */
function cue(c: {
  id: string;
  name: string;
  description: string;
  rarity: CueSkin['rarity'];
  tierRank: number;
  aim: number;
  power: number;
  spin: number;
  butt: string;
  wrap: string;
  shaft: string;
  accent: string;
  wrapStyle: NonNullable<CueSkin['wrapStyle']>;
  inlay: NonNullable<CueSkin['inlay']>;
  look: 'wood' | 'burl' | 'carbon' | 'pearl' | 'gloss';
  patterns?: CueDesignFields['segmentPatterns'];
  ring?: string;
}): DesignedCue {
  const pat = c.look;
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    rarity: c.rarity,
    tierRank: c.tierRank,
    aimLength: c.aim,
    power: c.power,
    spin: c.spin,
    buttColor: c.butt,
    wrapColor: c.wrap,
    shaftColor: c.shaft,
    ferruleColor: '#f3ead6',
    accentColor: c.accent,
    segments: [
      { color: c.butt, pattern: pat },
      { color: c.wrap, pattern: pat },
      { color: c.butt, pattern: pat },
      { color: c.shaft, pattern: 'shaft' },
    ],
    wrapStyle: c.wrapStyle,
    inlay: c.inlay,
    inlayColor: c.accent,
    ringColor: c.ring ?? c.accent,
    tipColor: '#3b6ea5',
    segmentPatterns: c.patterns ?? [null, null, null],
  };
}

// ============================================================================
// 1. CORE & CLASSIC SHOP CUES
// ============================================================================

export const CORE_CUE_SKINS: RawCueSkin[] = [
  // Starter Cue — House Maple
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

  // Rare Tier 1 — Ash Precision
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

  // Rare Tier 2 — Walnut Heavy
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

  // Rare Tier 3 — Carbon Strike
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

  // Rare Tier 4 — Desert Burl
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

  // Epic Tier 1 — Ebony Master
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

  // Epic Tier 2 — Ivory Point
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

  // Epic Tier 3 — Pearl Phantom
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

  // Legendary Tier 1 — Royal Oak Tour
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

  // Legendary Tier 2 — Midnight Crown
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
];

// ============================================================================
// 2. PATTERNED & EXOTIC DESIGNED CUES
// ============================================================================

export const DESIGNED_CUES: DesignedCue[] = [
  // Plain figured wood cues (no procedural overlay pattern)
  cue({
    id: 'cue_birdseye',
    name: 'Birdseye Maple',
    description: 'Clean figured maple with a black linen wrap.',
    rarity: 'rare',
    tierRank: 5,
    aim: 1.24,
    power: 1.06,
    spin: 1.12,
    butt: '#c9a066',
    wrap: '#161412',
    shaft: '#ecdcb8',
    accent: '#8a6a3a',
    wrapStyle: 'linen',
    inlay: 'dot',
    look: 'wood',
  }),
  cue({
    id: 'cue_rosewood',
    name: 'Rosewood Plain',
    description: 'Deep red rosewood forearm, no inlay clutter.',
    rarity: 'rare',
    tierRank: 6,
    aim: 1.26,
    power: 1.08,
    spin: 1.12,
    butt: '#5a2418',
    wrap: '#2a1a14',
    shaft: '#ead7b4',
    accent: '#c29b61',
    wrapStyle: 'leather',
    inlay: 'ring',
    look: 'wood',
  }),

  // Patterned specialty cues (dragon scales, snake, steel, galaxy, lava, runes, etc.)
  cue({
    id: 'cue_dragon_scale',
    name: 'Dragon Scale',
    description: 'Overlapping emerald dragon scales with gold-lit edges and a black leather grip.',
    rarity: 'legendary',
    tierRank: 3,
    aim: 1.68,
    power: 1.18,
    spin: 1.38,
    butt: '#0f3d2e',
    wrap: '#141414',
    shaft: '#f3e4c6',
    accent: '#d4af37',
    wrapStyle: 'leather',
    inlay: 'spear',
    look: 'gloss',
    patterns: [
      { id: 'scales', colors: ['#0f6b4a', '#13805a', '#b8902a'], scale: 0.9 },
      null,
      { id: 'scales', colors: ['#0f6b4a', '#13805a', '#b8902a'], scale: 0.9 },
    ],
  }),
  cue({
    id: 'cue_cobra',
    name: 'Cobra Strike',
    description: 'Diamond-back snakeskin in desert tan and umber.',
    rarity: 'epic',
    tierRank: 4,
    aim: 1.46,
    power: 1.12,
    spin: 1.28,
    butt: '#6b4a2a',
    wrap: '#2b1c10',
    shaft: '#eddcc0',
    accent: '#c9a227',
    wrapStyle: 'leather',
    inlay: 'diamond',
    look: 'gloss',
    patterns: [
      { id: 'snake', colors: ['#b08a52', '#6b4a2a', '#2b1c10'] },
      null,
      { id: 'snake', colors: ['#b08a52', '#6b4a2a', '#2b1c10'] },
    ],
  }),
  cue({
    id: 'cue_damascus',
    name: 'Damascus Blade',
    description: 'Pattern-welded steel flow in slate and silver.',
    rarity: 'epic',
    tierRank: 5,
    aim: 1.48,
    power: 1.14,
    spin: 1.26,
    butt: '#4b5563',
    wrap: '#111111',
    shaft: '#2a2a2a',
    accent: '#cbd5e1',
    wrapStyle: 'rubber',
    inlay: 'ring',
    look: 'carbon',
    patterns: [
      { id: 'damascus', colors: ['#1f2937', '#6b7280', '#d1d5db', '#374151'], seed: 3 },
      null,
      { id: 'damascus', colors: ['#1f2937', '#6b7280', '#d1d5db', '#374151'], seed: 9 },
    ],
  }),
  cue({
    id: 'cue_celtic',
    name: 'Celtic Knot',
    description: 'Interlaced gold knotwork over deep forest green.',
    rarity: 'epic',
    tierRank: 6,
    aim: 1.44,
    power: 1.1,
    spin: 1.3,
    butt: '#14301f',
    wrap: '#0d2416',
    shaft: '#efdfbf',
    accent: '#c9a227',
    wrapStyle: 'leather',
    inlay: 'ring',
    look: 'gloss',
    patterns: [
      { id: 'braid', colors: ['#0d2416', '#c9a227', '#e7cf7a'] },
      null,
      { id: 'braid', colors: ['#0d2416', '#c9a227', '#e7cf7a'], scale: 1.2 },
    ],
  }),
  cue({
    id: 'cue_olympian',
    name: 'Olympian',
    description: 'Gold Greek key meander on ivory-cream maple.',
    rarity: 'rare',
    tierRank: 7,
    aim: 1.3,
    power: 1.08,
    spin: 1.14,
    butt: '#efe6d2',
    wrap: '#1c1917',
    shaft: '#ead7b4',
    accent: '#9a7b2f',
    wrapStyle: 'leather',
    inlay: 'point',
    look: 'wood',
    patterns: [
      { id: 'greekKey', colors: ['#efe6d2', '#9a7b2f'] },
      null,
      { id: 'greekKey', colors: ['#efe6d2', '#9a7b2f'] },
    ],
  }),
  cue({
    id: 'cue_gatsby',
    name: 'Gatsby Deco',
    description: 'Black lacquer with gold art deco sunburst fans.',
    rarity: 'legendary',
    tierRank: 4,
    aim: 1.66,
    power: 1.18,
    spin: 1.36,
    butt: '#0b0b0f',
    wrap: '#0b0b0f',
    shaft: '#f3e4c6',
    accent: '#d4af37',
    wrapStyle: 'leather',
    inlay: 'spear',
    look: 'gloss',
    patterns: [
      { id: 'deco', colors: ['#0b0b0f', '#d4af37', '#f3e4a6'] },
      null,
      { id: 'deco', colors: ['#0b0b0f', '#d4af37', '#f3e4a6'] },
    ],
  }),
  cue({
    id: 'cue_marble_palace',
    name: 'Marble Palace',
    description: 'White Carrara marble with gold veining and a navy grip.',
    rarity: 'epic',
    tierRank: 7,
    aim: 1.42,
    power: 1.1,
    spin: 1.28,
    butt: '#e5e7eb',
    wrap: '#111827',
    shaft: '#f0e2c4',
    accent: '#d4af37',
    wrapStyle: 'leather',
    inlay: 'diamond',
    look: 'pearl',
    patterns: [
      { id: 'marble', colors: ['#f3f4f6', '#d4af37', '#9ca3af'], seed: 5 },
      null,
      { id: 'marble', colors: ['#f3f4f6', '#d4af37', '#9ca3af'], seed: 12 },
    ],
  }),
  cue({
    id: 'cue_galaxy',
    name: 'Nebula',
    description: 'Deep-space nebula with scattered stars under a glossy coat.',
    rarity: 'legendary',
    tierRank: 5,
    aim: 1.7,
    power: 1.2,
    spin: 1.4,
    butt: '#05060f',
    wrap: '#05060f',
    shaft: '#f3e4c6',
    accent: '#59d8ff',
    wrapStyle: 'rubber',
    inlay: 'dot',
    look: 'gloss',
    patterns: [
      { id: 'galaxy', colors: ['#05060f', '#2b1a6b', '#a64df0', '#59d8ff'], seed: 4 },
      null,
      { id: 'galaxy', colors: ['#05060f', '#2b1a6b', '#a64df0', '#59d8ff'], seed: 21 },
    ],
  }),
  cue({
    id: 'cue_magma',
    name: 'Magma Core',
    description: 'Cooled black crust split by glowing molten cracks.',
    rarity: 'legendary',
    tierRank: 6,
    aim: 1.64,
    power: 1.2,
    spin: 1.34,
    butt: '#150a08',
    wrap: '#1a0f0c',
    shaft: '#f3e4c6',
    accent: '#ff7a2a',
    wrapStyle: 'rubber',
    inlay: 'point',
    look: 'gloss',
    patterns: [
      { id: 'lava', colors: ['#150a08', '#ff5a14', '#ffd23f'], seed: 8 },
      null,
      { id: 'lava', colors: ['#150a08', '#ff5a14', '#ffd23f'], seed: 15 },
    ],
  }),
  cue({
    id: 'cue_tribal',
    name: 'Tribal Chevron',
    description: 'Bold zig-zag bands in black, red and bone.',
    rarity: 'rare',
    tierRank: 8,
    aim: 1.28,
    power: 1.1,
    spin: 1.12,
    butt: '#1c1917',
    wrap: '#b91c1c',
    shaft: '#ecdcb8',
    accent: '#efe6d2',
    wrapStyle: 'linen',
    inlay: 'point',
    look: 'wood',
    patterns: [
      { id: 'chevron', colors: ['#1c1917', '#b91c1c', '#efe6d2'] },
      null,
      { id: 'chevron', colors: ['#1c1917', '#b91c1c', '#efe6d2'] },
    ],
  }),
  cue({
    id: 'cue_croc',
    name: 'Crocodile Reserve',
    description: 'Hand-stitched crocodile scutes in dark swamp green.',
    rarity: 'epic',
    tierRank: 8,
    aim: 1.4,
    power: 1.12,
    spin: 1.26,
    butt: '#17301f',
    wrap: '#0d1a12',
    shaft: '#eddcc0',
    accent: '#b8924a',
    wrapStyle: 'leather',
    inlay: 'ring',
    look: 'gloss',
    patterns: [
      { id: 'croc', colors: ['#17301f', '#2f5a3a'] },
      null,
      { id: 'croc', colors: ['#17301f', '#2f5a3a'] },
    ],
  }),
  cue({
    id: 'cue_runestone',
    name: 'Runestone',
    description: 'Glowing cyan runes etched into a midnight shaft.',
    rarity: 'legendary',
    tierRank: 7,
    aim: 1.66,
    power: 1.18,
    spin: 1.38,
    butt: '#0b1220',
    wrap: '#0b1220',
    shaft: '#f3e4c6',
    accent: '#67e8f9',
    wrapStyle: 'leather',
    inlay: 'spear',
    look: 'gloss',
    patterns: [
      { id: 'rune', colors: ['#0b1220', '#67e8f9', '#22d3ee'] },
      null,
      { id: 'rune', colors: ['#0b1220', '#67e8f9', '#22d3ee'], seed: 19 },
    ],
  }),
  cue({
    id: 'cue_highland',
    name: 'Highland Tartan',
    description: 'Woven green and navy tartan wrap on dark walnut.',
    rarity: 'rare',
    tierRank: 9,
    aim: 1.27,
    power: 1.08,
    spin: 1.14,
    butt: '#2a1810',
    wrap: '#1b4332',
    shaft: '#ecdcb8',
    accent: '#ca8a04',
    wrapStyle: 'irish',
    inlay: 'ring',
    look: 'wood',
    patterns: [
      null,
      { id: 'tartan', colors: ['#1b4332', '#1e3a8a', '#111827', '#ca8a04'] },
      null,
    ],
  }),
];

// ============================================================================
// 3. COMBINED RAW CUE LIST
// ============================================================================

export const RAW_CUE_SKINS: RawCueSkin[] = [...CORE_CUE_SKINS, ...DESIGNED_CUES];
