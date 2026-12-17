/**
 * ============================================================================
 * TABLE DESIGNS CATALOG (`src/data/tables/tableCatalog.ts`)
 * ============================================================================
 * All shop, exotic, and championship table cloth/rail designs live here.
 *
 * Related table files:
 *   - Surface finish, rail gloss, diamonds & pocket rims: `src/data/tables/tableTextures.ts`
 *   - Career Championship exclusive tables:              `src/data/worldTables.ts`
 *   - Tournament City tables (`TOURNAMENT_TABLES`):      `src/modes/tournaments/data.ts`
 *   - Pocket cutout geometry & bowl/net visuals:         `src/render/pockets.ts`
 *   - Full & mini table canvas sprite baking:            `src/render/tableSprites.ts`
 *
 * Sections in this file:
 *   1. CORE_TABLE_SKINS       — Classic Tournament & Club Cloths
 *   2. EXOTIC_DESIGNED_TABLES — Persian Court, Dragon Hide, Deep Space, Magma, etc.
 *   3. CHAMPIONSHIP_TABLES    — Steel Ball, Bronze Open through Obsidian Invitational
 *   4. RAW_TABLE_SKINS        — Full combined non-exclusive table list
 */

import type { CarvingSpec, PatternSpec } from '../designPatterns';
import {
  clamp01,
  darkenHex,
  lightenHex,
  type CenterLogoStyle,
  type Rarity,
  type RawTableSkin,
  type TableClothSkin,
} from '../skinShared';

export interface TableDesignFields {
  /** Procedural cloth pattern composited over `feltPrimary` */
  feltPattern?: PatternSpec;
  /** Carved relief strip tiled along the rail wood */
  railCarving?: CarvingSpec;
}

export type DesignedTable = Omit<TableClothSkin, 'price'> & TableDesignFields;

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
  centerLogoStyle?: CenterLogoStyle;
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
    centerLogoStyle: cfg.centerLogoStyle,
    feltNoise: clamp01(cfg.feltNoise ?? 0.06),
    vignette: clamp01(cfg.vignette ?? 0.2),
    clothWeave: clamp01(cfg.clothWeave ?? 0.35),
    railSightColor: cfg.railSightColor ?? lightenHex(cfg.trim, 0.25),
    feltPattern: cfg.feltPattern,
    railCarving: cfg.railCarving,
  };
}

function makeDesignedTable(t: {
  id: string;
  name: string;
  description: string;
  rarity: TableClothSkin['rarity'];
  tierRank: number;
  felt: string;
  wood: string;
  trim: string;
  pocket: 'drop' | 'net';
  feltPattern?: PatternSpec;
  railCarving?: CarvingSpec;
  centerLogo?: string;
  centerLogoStyle?: CenterLogoStyle;
}): DesignedTable {
  return {
    id: t.id,
    name: t.name,
    description: t.description,
    rarity: t.rarity,
    tierRank: t.tierRank,
    feltPrimary: t.felt,
    feltSecondary: darkenHex(t.felt, 0.2),
    railWoodLight: t.wood,
    railWoodDark: darkenHex(t.wood, 0.4),
    railTrim: t.trim,
    pocketType: t.pocket,
    centerLogo: t.centerLogo,
    centerLogoStyle: t.centerLogoStyle,
    feltNoise: 0.05,
    vignette: 0.18,
    feltPattern: t.feltPattern,
    railCarving: t.railCarving,
  };
}

// ============================================================================
// 1. CORE & CLASSIC SHOP TABLES
// ============================================================================

export const CORE_TABLE_SKINS: RawTableSkin[] = [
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
    centerLogoStyle: 'arched_crest',
    feltNoise: 0.04,
    vignette: 0.22,
    clothWeave: 0.28,
    feltPattern: { id: 'grandMedallion', colors: ['#0e6666', '#084747', '#e0b23a', '#5eead4'], scale: 1.0, opacity: 0.58 },
    railCarving: { kind: 'celtic', wood: '#4c2b18', accent: '#e0b23a' },
  }),
];

// ============================================================================
// 2. EXOTIC PATTERNED TABLES & 3. CHAMPIONSHIP TABLES
// ============================================================================
// Note: feltPattern.opacity stays around 0.45-0.65 so balls remain readable.

export const EXOTIC_DESIGNED_TABLES: DesignedTable[] = [
  makeDesignedTable({
    id: 'table_persian',
    name: 'Persian Court',
    description: 'Woven Persian rug cloth with a central medallion, bordered edge and carved vine rails.',
    rarity: 'legendary',
    tierRank: 2,
    felt: '#7a1f2b',
    wood: '#4a2a17',
    trim: '#d4af37',
    pocket: 'drop',
    feltPattern: { id: 'rug', colors: ['#7a1f2b', '#1e2a5a', '#d4af37', '#e8d9b0'], opacity: 0.55 },
    railCarving: { kind: 'vine', wood: '#4a2a17', accent: '#d4af37' },
  }),
  makeDesignedTable({
    id: 'table_dragon_hide',
    name: 'Dragon Hide',
    description: 'Emerald dragon-scale hide over rails carved with overlapping scales.',
    rarity: 'epic',
    tierRank: 4,
    felt: '#0f4a36',
    wood: '#1c1410',
    trim: '#c9a227',
    pocket: 'drop',
    feltPattern: { id: 'scales', colors: ['#0f4a36', '#14614a', '#0c3a2a'], scale: 1.1, opacity: 0.5 },
    railCarving: { kind: 'dragonScale', wood: '#1c1410', accent: '#c9a227' },
  }),
  makeDesignedTable({
    id: 'table_serpent',
    name: 'Serpent Skin',
    description: 'Diamond-back snakeskin cloth with twisted rope-carved rails.',
    rarity: 'epic',
    tierRank: 5,
    felt: '#7a5c32',
    wood: '#3a2616',
    trim: '#c9a227',
    pocket: 'net',
    feltPattern: { id: 'snake', colors: ['#8a6b3c', '#5a4224', '#2b1c10'], scale: 1.2, opacity: 0.5 },
    railCarving: { kind: 'rope', wood: '#3a2616', accent: '#c9a227' },
  }),
  makeDesignedTable({
    id: 'table_highland',
    name: 'Highland Tartan',
    description: 'Woven tartan baize with Celtic knot carved rails.',
    rarity: 'rare',
    tierRank: 5,
    felt: '#1b4332',
    wood: '#3d2518',
    trim: '#c9a227',
    pocket: 'net',
    feltPattern: { id: 'tartan', colors: ['#1b4332', '#1e3a8a', '#111827', '#ca8a04'], scale: 1.3, opacity: 0.6 },
    railCarving: { kind: 'celtic', wood: '#3d2518', accent: '#c9a227' },
  }),
  makeDesignedTable({
    id: 'table_croc_leather',
    name: 'Crocodile Leather',
    description: 'Embossed crocodile hide with Greek key rails.',
    rarity: 'epic',
    tierRank: 6,
    felt: '#3a2a1a',
    wood: '#1c1410',
    trim: '#b8924a',
    pocket: 'drop',
    feltPattern: { id: 'croc', colors: ['#3a2a1a', '#6b4a2a'], scale: 1.4, opacity: 0.55 },
    railCarving: { kind: 'greekKey', wood: '#1c1410', accent: '#b8924a' },
  }),
  makeDesignedTable({
    id: 'table_chesterfield',
    name: 'Chesterfield Club',
    description: 'Button-tufted burgundy leather with brass-leaf carved vine rails.',
    rarity: 'legendary',
    tierRank: 3,
    felt: '#5c1a24',
    wood: '#2a1810',
    trim: '#d4af37',
    pocket: 'net',
    feltPattern: { id: 'quilt', colors: ['#5c1a24', '#d4af37'], scale: 1.3, opacity: 0.6 },
    railCarving: { kind: 'vine', wood: '#2a1810', accent: '#d4af37' },
  }),
  makeDesignedTable({
    id: 'table_marble_hall',
    name: 'Marble Hall',
    description: 'Green veined marble cloth in pale stone rails with Greek key carving.',
    rarity: 'epic',
    tierRank: 7,
    felt: '#2d6a4f',
    wood: '#e8dfcb',
    trim: '#b8924a',
    pocket: 'drop',
    feltPattern: { id: 'marble', colors: ['#2d6a4f', '#e5e7eb', '#1b4332'], scale: 1.4, opacity: 0.45 },
    railCarving: { kind: 'greekKey', wood: '#e8dfcb', accent: '#b8924a' },
  }),
  makeDesignedTable({
    id: 'table_galaxy',
    name: 'Deep Space',
    description: 'Nebula cloth with stars and Celtic-knot carved midnight rails.',
    rarity: 'legendary',
    tierRank: 4,
    felt: '#0a0b1e',
    wood: '#0f172a',
    trim: '#67e8f9',
    pocket: 'drop',
    feltPattern: { id: 'galaxy', colors: ['#05060f', '#1b1450', '#6d28d9', '#38bdf8'], scale: 1.6, opacity: 0.65 },
    railCarving: { kind: 'celtic', wood: '#0f172a', accent: '#67e8f9' },
  }),
  makeDesignedTable({
    id: 'table_magma',
    name: 'Magma Floor',
    description: 'Cracked volcanic crust with glowing seams and scale-carved obsidian rails.',
    rarity: 'legendary',
    tierRank: 5,
    felt: '#1a0e0b',
    wood: '#1a0f0c',
    trim: '#ff7a2a',
    pocket: 'drop',
    feltPattern: { id: 'lava', colors: ['#120807', '#ff5a14', '#ffd23f'], scale: 1.5, opacity: 0.55 },
    railCarving: { kind: 'dragonScale', wood: '#1a0f0c', accent: '#ff7a2a' },
  }),
  makeDesignedTable({
    id: 'table_deco_casino',
    name: 'Deco Casino',
    description: 'Black and gold art deco fans with gold Greek key rails.',
    rarity: 'legendary',
    tierRank: 6,
    felt: '#0b0b0f',
    wood: '#0b0b0f',
    trim: '#d4af37',
    pocket: 'drop',
    feltPattern: { id: 'deco', colors: ['#0b0b0f', '#d4af37', '#f3e4a6'], scale: 1.5, opacity: 0.5 },
    railCarving: { kind: 'greekKey', wood: '#0b0b0f', accent: '#d4af37' },
  }),
];

export const CHAMPIONSHIP_DESIGNED_TABLES: DesignedTable[] = [
  makeDesignedTable({
    id: 'table_steel_ball',
    name: 'Steel Ball',
    description: 'Brushed gunmetal-steel worsted cloth framed in riveted titanium rails and polished chrome hardware.',
    rarity: 'common',
    tierRank: 1,
    felt: '#2d3b48',
    wood: '#3d4752',
    trim: '#e2e8f0',
    pocket: 'drop',
    centerLogo: 'STEEL BALL',
    centerLogoStyle: 'stencil_cut',
    feltPattern: { id: 'brushedSteel', colors: ['#2d3b48', '#1e2832', '#94a3b8', '#cbd5e1'], scale: 1.1, opacity: 0.5 },
    railCarving: { kind: 'riveted', wood: '#3d4752', accent: '#e2e8f0' },
  }),
  makeDesignedTable({
    id: 'table_bronze_open',
    name: 'Bronze Open',
    description: 'Burnished bronze herringbone baize paired with rope-carved espresso walnut rails and hammered copper nets.',
    rarity: 'rare',
    tierRank: 6,
    felt: '#4a3222',
    wood: '#2b1a10',
    trim: '#d98a43',
    pocket: 'net',
    centerLogo: 'BRONZE OPEN',
    centerLogoStyle: 'stacked_split',
    feltPattern: { id: 'herringbone', colors: ['#4a3222', '#382416', '#67462f', '#d98a43'], scale: 1.1, opacity: 0.54 },
    railCarving: { kind: 'rope', wood: '#2b1a10', accent: '#d98a43' },
  }),
  makeDesignedTable({
    id: 'table_silver_classic',
    name: 'Silver Classic',
    description: 'Classic midnight-sapphire herringbone cloth with sterling-silver Greek key carved ebony-ash rails.',
    rarity: 'rare',
    tierRank: 7,
    felt: '#223c58',
    wood: '#282f38',
    trim: '#d8e0ea',
    pocket: 'drop',
    centerLogo: 'SILVER CLASSIC',
    centerLogoStyle: 'tall_deco',
    feltPattern: { id: 'herringbone', colors: ['#223c58', '#172a3e', '#33577a', '#cbd5e1'], scale: 1.0, opacity: 0.5 },
    railCarving: { kind: 'greekKey', wood: '#282f38', accent: '#cbd5e1' },
  }),
  makeDesignedTable({
    id: 'table_arctic_trophy',
    name: 'Arctic Trophy',
    description: 'Crystalline glacier-ice cloth with frost fractals and Nordic Celtic-knot carved pale birch rails.',
    rarity: 'rare',
    tierRank: 8,
    felt: '#3b7496',
    wood: '#dcd4c4',
    trim: '#e0f2fe',
    pocket: 'drop',
    centerLogo: 'ARCTIC TROPHY',
    centerLogoStyle: 'hollow_double',
    feltPattern: { id: 'frost', colors: ['#3b7496', '#6cb2d4', '#e0f2fe'], scale: 1.2, opacity: 0.52 },
    railCarving: { kind: 'celtic', wood: '#dcd4c4', accent: '#3b82a6' },
  }),
  makeDesignedTable({
    id: 'table_gold_masters',
    name: 'Gold Masters',
    description: 'Prestigious Masters midnight-navy baize with gilded corner filigree and vine-carved mahogany rails.',
    rarity: 'epic',
    tierRank: 8,
    felt: '#142d4c',
    wood: '#401e12',
    trim: '#eab308',
    pocket: 'drop',
    centerLogo: 'GOLD MASTERS',
    centerLogoStyle: 'engraved_serif',
    feltPattern: { id: 'filigree', colors: ['#142d4c', '#0d1f36', '#eab308', '#fde68a'], scale: 1.15, opacity: 0.5 },
    railCarving: { kind: 'vine', wood: '#401e12', accent: '#eab308' },
  }),
  makeDesignedTable({
    id: 'table_crimson_crown',
    name: 'Crimson Crown',
    description: 'Imperial ruby-crimson filigree cloth with Celtic gold-carved rosewood rails and braided pocket nets.',
    rarity: 'epic',
    tierRank: 9,
    felt: '#781423',
    wood: '#331015',
    trim: '#e5b842',
    pocket: 'net',
    centerLogo: 'CRIMSON CROWN',
    centerLogoStyle: 'italic_ribbon',
    feltPattern: { id: 'filigree', colors: ['#781423', '#4f0a15', '#e5b842', '#fce7a2'], scale: 1.1, opacity: 0.52 },
    railCarving: { kind: 'celtic', wood: '#331015', accent: '#e5b842' },
  }),
  makeDesignedTable({
    id: 'table_shadow_slate',
    name: 'Shadow Slate',
    description: 'Stealth storm-slate Damascus cloth with riveted charred-oak rails and smoked copper trim.',
    rarity: 'epic',
    tierRank: 10,
    felt: '#1e252d',
    wood: '#14171c',
    trim: '#c87a4b',
    pocket: 'drop',
    centerLogo: 'SHADOW SLATE',
    centerLogoStyle: 'offset_echo',
    feltPattern: { id: 'damascus', colors: ['#151a20', '#242d37', '#394654', '#1a2028'], scale: 1.35, seed: 42, opacity: 0.6 },
    railCarving: { kind: 'riveted', wood: '#14171c', accent: '#c87a4b' },
  }),
  makeDesignedTable({
    id: 'table_emerald_cup',
    name: 'Emerald Cup',
    description: 'Lush championship jewel-emerald baize with ornate gold filigree and carved burl walnut rails.',
    rarity: 'legendary',
    tierRank: 7,
    felt: '#0d5c3b',
    wood: '#362012',
    trim: '#e2b644',
    pocket: 'drop',
    centerLogo: 'EMERALD CUP',
    centerLogoStyle: 'arched_cupped',
    feltPattern: { id: 'filigree', colors: ['#0d5c3b', '#073924', '#e2b644', '#a7f3d0'], scale: 1.2, opacity: 0.5 },
    railCarving: { kind: 'vine', wood: '#362012', accent: '#e2b644' },
  }),
  makeDesignedTable({
    id: 'table_platinum_circuit',
    name: 'Platinum Circuit',
    description: 'Precision titanium-platinum cloth etched with telemetry traces and circuit-milled ebony rails.',
    rarity: 'legendary',
    tierRank: 8,
    felt: '#313b47',
    wood: '#11151b',
    trim: '#e2e8f0',
    pocket: 'drop',
    centerLogo: 'PLATINUM',
    centerLogoStyle: 'cyber_tracked',
    feltPattern: { id: 'circuit', colors: ['#313b47', '#94a3b8', '#7dd3fc'], scale: 1.1, opacity: 0.54 },
    railCarving: { kind: 'circuit', wood: '#11151b', accent: '#7dd3fc' },
  }),
  makeDesignedTable({
    id: 'table_obsidian_invitational',
    name: 'Obsidian Invitational',
    description: 'Volcanic obsidian cloth veined with molten amber gold over dragon-scale carved ebony rails.',
    rarity: 'legendary',
    tierRank: 9,
    felt: '#141219',
    wood: '#0b0a0e',
    trim: '#f59e0b',
    pocket: 'drop',
    centerLogo: 'OBSIDIAN',
    centerLogoStyle: 'slanted_speed',
    feltPattern: { id: 'marble', colors: ['#141219', '#f59e0b', '#272033'], scale: 1.35, seed: 29, opacity: 0.54 },
    railCarving: { kind: 'dragonScale', wood: '#0b0a0e', accent: '#f59e0b' },
  }),
];

/** Combined designed tables export (kept compatible with `DESIGNED_TABLES`). */
export const DESIGNED_TABLES: DesignedTable[] = [
  ...EXOTIC_DESIGNED_TABLES,
  ...CHAMPIONSHIP_DESIGNED_TABLES,
];

// ============================================================================
// 4. COMBINED RAW TABLE LIST (SHOP + DESIGNED NON-EXCLUSIVE TABLES ONLY)
// ============================================================================

export const RAW_TABLE_SKINS: RawTableSkin[] = [
  ...CORE_TABLE_SKINS,
  ...DESIGNED_TABLES,
];
