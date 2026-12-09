// New designed cue and table skins. Merge into RAW_CUE_SKINS / RAW_TABLE_SKINS in your skins file.
// Adjust the import path to where your skins file lives.
import type { CueSkin, TableClothSkin } from './skins';
import type { PatternSpec, CarvingSpec } from './designPatterns';

export interface CueDesignFields {
  // Patterns for [butt, wrap, forearm]. null = plain segment colour with the normal wood/gloss texture.
  segmentPatterns: [PatternSpec | null, PatternSpec | null, PatternSpec | null];
}

export interface TableDesignFields {
  feltPattern?: PatternSpec; // composited over feltPrimary at feltPattern.opacity
  railCarving?: CarvingSpec; // carved relief on the rail wood
}

export type DesignedCue = Omit<CueSkin, 'price'> & CueDesignFields;
export type DesignedTable = Omit<TableClothSkin, 'price'> & TableDesignFields;

function cue(c: {
  id: string; name: string; description: string;
  rarity: CueSkin['rarity']; tierRank: number;
  aim: number; power: number; spin: number;
  butt: string; wrap: string; shaft: string; accent: string;
  wrapStyle: NonNullable<CueSkin['wrapStyle']>;
  inlay: NonNullable<CueSkin['inlay']>;
  look: 'wood' | 'burl' | 'carbon' | 'pearl' | 'gloss';
  patterns?: CueDesignFields['segmentPatterns'];
  ring?: string;
}): DesignedCue {
  const pat = c.look;
  return {
    id: c.id, name: c.name, description: c.description, rarity: c.rarity, tierRank: c.tierRank,
    aimLength: c.aim, power: c.power, spin: c.spin,
    buttColor: c.butt, wrapColor: c.wrap, shaftColor: c.shaft, ferruleColor: '#f3ead6', accentColor: c.accent,
    segments: [
      { color: c.butt, pattern: pat },
      { color: c.wrap, pattern: pat },
      { color: c.butt, pattern: pat },
      { color: c.shaft, pattern: 'shaft' },
    ],
    wrapStyle: c.wrapStyle, inlay: c.inlay, inlayColor: c.accent, ringColor: c.ring ?? c.accent, tipColor: '#3b6ea5',
    segmentPatterns: c.patterns ?? [null, null, null],
  };
}

export const DESIGNED_CUES: DesignedCue[] = [
  // Plain sticks (no pattern layer)
  cue({ id: 'cue_birdseye', name: 'Birdseye Maple', description: 'Clean figured maple with a black linen wrap.', rarity: 'rare', tierRank: 5, aim: 1.24, power: 1.06, spin: 1.12, butt: '#c9a066', wrap: '#161412', shaft: '#ecdcb8', accent: '#8a6a3a', wrapStyle: 'linen', inlay: 'dot', look: 'wood' }),
  cue({ id: 'cue_rosewood', name: 'Rosewood Plain', description: 'Deep red rosewood forearm, no inlay clutter.', rarity: 'rare', tierRank: 6, aim: 1.26, power: 1.08, spin: 1.12, butt: '#5a2418', wrap: '#2a1a14', shaft: '#ead7b4', accent: '#c29b61', wrapStyle: 'leather', inlay: 'ring', look: 'wood' }),

  // Patterned cues
  cue({ id: 'cue_dragon_scale', name: 'Dragon Scale', description: 'Overlapping emerald dragon scales with gold-lit edges and a black leather grip.', rarity: 'legendary', tierRank: 3, aim: 1.68, power: 1.18, spin: 1.38, butt: '#0f3d2e', wrap: '#141414', shaft: '#f3e4c6', accent: '#d4af37', wrapStyle: 'leather', inlay: 'spear', look: 'gloss',
    patterns: [{ id: 'scales', colors: ['#0f6b4a', '#13805a', '#b8902a'], scale: 0.9 }, null, { id: 'scales', colors: ['#0f6b4a', '#13805a', '#b8902a'], scale: 0.9 }] }),
  cue({ id: 'cue_cobra', name: 'Cobra Strike', description: 'Diamond-back snakeskin in desert tan and umber.', rarity: 'epic', tierRank: 4, aim: 1.46, power: 1.12, spin: 1.28, butt: '#6b4a2a', wrap: '#2b1c10', shaft: '#eddcc0', accent: '#c9a227', wrapStyle: 'leather', inlay: 'diamond', look: 'gloss',
    patterns: [{ id: 'snake', colors: ['#b08a52', '#6b4a2a', '#2b1c10'] }, null, { id: 'snake', colors: ['#b08a52', '#6b4a2a', '#2b1c10'] }] }),
  cue({ id: 'cue_damascus', name: 'Damascus Blade', description: 'Pattern-welded steel flow in slate and silver.', rarity: 'epic', tierRank: 5, aim: 1.48, power: 1.14, spin: 1.26, butt: '#4b5563', wrap: '#111111', shaft: '#2a2a2a', accent: '#cbd5e1', wrapStyle: 'rubber', inlay: 'ring', look: 'carbon',
    patterns: [{ id: 'damascus', colors: ['#1f2937', '#6b7280', '#d1d5db', '#374151'], seed: 3 }, null, { id: 'damascus', colors: ['#1f2937', '#6b7280', '#d1d5db', '#374151'], seed: 9 }] }),
  cue({ id: 'cue_celtic', name: 'Celtic Knot', description: 'Interlaced gold knotwork over deep forest green.', rarity: 'epic', tierRank: 6, aim: 1.44, power: 1.1, spin: 1.3, butt: '#14301f', wrap: '#0d2416', shaft: '#efdfbf', accent: '#c9a227', wrapStyle: 'leather', inlay: 'ring', look: 'gloss',
    patterns: [{ id: 'braid', colors: ['#0d2416', '#c9a227', '#e7cf7a'] }, null, { id: 'braid', colors: ['#0d2416', '#c9a227', '#e7cf7a'], scale: 1.2 }] }),
  cue({ id: 'cue_olympian', name: 'Olympian', description: 'Gold Greek key meander on ivory-cream maple.', rarity: 'rare', tierRank: 7, aim: 1.3, power: 1.08, spin: 1.14, butt: '#efe6d2', wrap: '#1c1917', shaft: '#ead7b4', accent: '#9a7b2f', wrapStyle: 'leather', inlay: 'point', look: 'wood',
    patterns: [{ id: 'greekKey', colors: ['#efe6d2', '#9a7b2f'] }, null, { id: 'greekKey', colors: ['#efe6d2', '#9a7b2f'] }] }),
  cue({ id: 'cue_gatsby', name: 'Gatsby Deco', description: 'Black lacquer with gold art deco sunburst fans.', rarity: 'legendary', tierRank: 4, aim: 1.66, power: 1.18, spin: 1.36, butt: '#0b0b0f', wrap: '#0b0b0f', shaft: '#f3e4c6', accent: '#d4af37', wrapStyle: 'leather', inlay: 'spear', look: 'gloss',
    patterns: [{ id: 'deco', colors: ['#0b0b0f', '#d4af37', '#f3e4a6'] }, null, { id: 'deco', colors: ['#0b0b0f', '#d4af37', '#f3e4a6'] }] }),
  cue({ id: 'cue_marble_palace', name: 'Marble Palace', description: 'White Carrara marble with gold veining and a navy grip.', rarity: 'epic', tierRank: 7, aim: 1.42, power: 1.1, spin: 1.28, butt: '#e5e7eb', wrap: '#111827', shaft: '#f0e2c4', accent: '#d4af37', wrapStyle: 'leather', inlay: 'diamond', look: 'pearl',
    patterns: [{ id: 'marble', colors: ['#f3f4f6', '#d4af37', '#9ca3af'], seed: 5 }, null, { id: 'marble', colors: ['#f3f4f6', '#d4af37', '#9ca3af'], seed: 12 }] }),
  cue({ id: 'cue_galaxy', name: 'Nebula', description: 'Deep-space nebula with scattered stars under a glossy coat.', rarity: 'legendary', tierRank: 5, aim: 1.7, power: 1.2, spin: 1.4, butt: '#05060f', wrap: '#05060f', shaft: '#f3e4c6', accent: '#59d8ff', wrapStyle: 'rubber', inlay: 'dot', look: 'gloss',
    patterns: [{ id: 'galaxy', colors: ['#05060f', '#2b1a6b', '#a64df0', '#59d8ff'], seed: 4 }, null, { id: 'galaxy', colors: ['#05060f', '#2b1a6b', '#a64df0', '#59d8ff'], seed: 21 }] }),
  cue({ id: 'cue_magma', name: 'Magma Core', description: 'Cooled black crust split by glowing molten cracks.', rarity: 'legendary', tierRank: 6, aim: 1.64, power: 1.2, spin: 1.34, butt: '#150a08', wrap: '#1a0f0c', shaft: '#f3e4c6', accent: '#ff7a2a', wrapStyle: 'rubber', inlay: 'point', look: 'gloss',
    patterns: [{ id: 'lava', colors: ['#150a08', '#ff5a14', '#ffd23f'], seed: 8 }, null, { id: 'lava', colors: ['#150a08', '#ff5a14', '#ffd23f'], seed: 15 }] }),
  cue({ id: 'cue_tribal', name: 'Tribal Chevron', description: 'Bold zig-zag bands in black, red and bone.', rarity: 'rare', tierRank: 8, aim: 1.28, power: 1.1, spin: 1.12, butt: '#1c1917', wrap: '#b91c1c', shaft: '#ecdcb8', accent: '#efe6d2', wrapStyle: 'linen', inlay: 'point', look: 'wood',
    patterns: [{ id: 'chevron', colors: ['#1c1917', '#b91c1c', '#efe6d2'] }, null, { id: 'chevron', colors: ['#1c1917', '#b91c1c', '#efe6d2'] }] }),
  cue({ id: 'cue_croc', name: 'Crocodile Reserve', description: 'Hand-stitched crocodile scutes in dark swamp green.', rarity: 'epic', tierRank: 8, aim: 1.4, power: 1.12, spin: 1.26, butt: '#17301f', wrap: '#0d1a12', shaft: '#eddcc0', accent: '#b8924a', wrapStyle: 'leather', inlay: 'ring', look: 'gloss',
    patterns: [{ id: 'croc', colors: ['#17301f', '#2f5a3a'] }, null, { id: 'croc', colors: ['#17301f', '#2f5a3a'] }] }),
  cue({ id: 'cue_runestone', name: 'Runestone', description: 'Glowing cyan runes etched into a midnight shaft.', rarity: 'legendary', tierRank: 7, aim: 1.66, power: 1.18, spin: 1.38, butt: '#0b1220', wrap: '#0b1220', shaft: '#f3e4c6', accent: '#67e8f9', wrapStyle: 'leather', inlay: 'spear', look: 'gloss',
    patterns: [{ id: 'rune', colors: ['#0b1220', '#67e8f9', '#22d3ee'] }, null, { id: 'rune', colors: ['#0b1220', '#67e8f9', '#22d3ee'], seed: 19 }] }),
  cue({ id: 'cue_highland', name: 'Highland Tartan', description: 'Woven green and navy tartan wrap on dark walnut.', rarity: 'rare', tierRank: 9, aim: 1.27, power: 1.08, spin: 1.14, butt: '#2a1810', wrap: '#1b4332', shaft: '#ecdcb8', accent: '#ca8a04', wrapStyle: 'irish', inlay: 'ring', look: 'wood',
    patterns: [null, { id: 'tartan', colors: ['#1b4332', '#1e3a8a', '#111827', '#ca8a04'] }, null] }),
];

function table(t: {
  id: string; name: string; description: string;
  rarity: TableClothSkin['rarity']; tierRank: number;
  felt: string; wood: string; trim: string; pocket: 'drop' | 'net';
  feltPattern?: PatternSpec; railCarving?: CarvingSpec; centerLogo?: string;
}): DesignedTable {
  const dark = (hex: string, a: number) => {
    const n = parseInt(hex.slice(1), 16);
    const k = 1 - a;
    const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };
  return {
    id: t.id, name: t.name, description: t.description, rarity: t.rarity, tierRank: t.tierRank,
    feltPrimary: t.felt, feltSecondary: dark(t.felt, 0.2),
    railWoodLight: t.wood, railWoodDark: dark(t.wood, 0.4), railTrim: t.trim,
    pocketType: t.pocket, centerLogo: t.centerLogo, feltNoise: 0.05, vignette: 0.18,
    feltPattern: t.feltPattern, railCarving: t.railCarving,
  };
}

// feltPattern.opacity is kept low (0.45-0.7) so balls stay readable. Reduce it further inside the playing field if needed.
export const DESIGNED_TABLES: DesignedTable[] = [
  table({ id: 'table_persian', name: 'Persian Court', description: 'Woven Persian rug cloth with a central medallion, bordered edge and carved vine rails.', rarity: 'legendary', tierRank: 2, felt: '#7a1f2b', wood: '#4a2a17', trim: '#d4af37', pocket: 'drop',
    feltPattern: { id: 'rug', colors: ['#7a1f2b', '#1e2a5a', '#d4af37', '#e8d9b0'], opacity: 0.55 }, railCarving: { kind: 'vine', wood: '#4a2a17', accent: '#d4af37' } }),
  table({ id: 'table_dragon_hide', name: 'Dragon Hide', description: 'Emerald dragon-scale hide over rails carved with overlapping scales.', rarity: 'epic', tierRank: 4, felt: '#0f4a36', wood: '#1c1410', trim: '#c9a227', pocket: 'drop',
    feltPattern: { id: 'scales', colors: ['#0f4a36', '#14614a', '#0c3a2a'], scale: 1.1, opacity: 0.5 }, railCarving: { kind: 'dragonScale', wood: '#1c1410', accent: '#c9a227' } }),
  table({ id: 'table_serpent', name: 'Serpent Skin', description: 'Diamond-back snakeskin cloth with twisted rope-carved rails.', rarity: 'epic', tierRank: 5, felt: '#7a5c32', wood: '#3a2616', trim: '#c9a227', pocket: 'net',
    feltPattern: { id: 'snake', colors: ['#8a6b3c', '#5a4224', '#2b1c10'], scale: 1.2, opacity: 0.5 }, railCarving: { kind: 'rope', wood: '#3a2616', accent: '#c9a227' } }),
  table({ id: 'table_highland', name: 'Highland Tartan', description: 'Woven tartan baize with Celtic knot carved rails.', rarity: 'rare', tierRank: 5, felt: '#1b4332', wood: '#3d2518', trim: '#c9a227', pocket: 'net',
    feltPattern: { id: 'tartan', colors: ['#1b4332', '#1e3a8a', '#111827', '#ca8a04'], scale: 1.3, opacity: 0.6 }, railCarving: { kind: 'celtic', wood: '#3d2518', accent: '#c9a227' } }),
  table({ id: 'table_croc_leather', name: 'Crocodile Leather', description: 'Embossed crocodile hide with Greek key rails.', rarity: 'epic', tierRank: 6, felt: '#3a2a1a', wood: '#1c1410', trim: '#b8924a', pocket: 'drop',
    feltPattern: { id: 'croc', colors: ['#3a2a1a', '#6b4a2a'], scale: 1.4, opacity: 0.55 }, railCarving: { kind: 'greekKey', wood: '#1c1410', accent: '#b8924a' } }),
  table({ id: 'table_chesterfield', name: 'Chesterfield Club', description: 'Button-tufted burgundy leather with brass-leaf carved vine rails.', rarity: 'legendary', tierRank: 3, felt: '#5c1a24', wood: '#2a1810', trim: '#d4af37', pocket: 'net',
    feltPattern: { id: 'quilt', colors: ['#5c1a24', '#d4af37'], scale: 1.3, opacity: 0.6 }, railCarving: { kind: 'vine', wood: '#2a1810', accent: '#d4af37' } }),
  table({ id: 'table_marble_hall', name: 'Marble Hall', description: 'Green veined marble cloth in pale stone rails with Greek key carving.', rarity: 'epic', tierRank: 7, felt: '#2d6a4f', wood: '#e8dfcb', trim: '#b8924a', pocket: 'drop',
    feltPattern: { id: 'marble', colors: ['#2d6a4f', '#e5e7eb', '#1b4332'], scale: 1.4, opacity: 0.45 }, railCarving: { kind: 'greekKey', wood: '#e8dfcb', accent: '#b8924a' } }),
  table({ id: 'table_galaxy', name: 'Deep Space', description: 'Nebula cloth with stars and Celtic-knot carved midnight rails.', rarity: 'legendary', tierRank: 4, felt: '#0a0b1e', wood: '#0f172a', trim: '#67e8f9', pocket: 'drop',
    feltPattern: { id: 'galaxy', colors: ['#05060f', '#1b1450', '#6d28d9', '#38bdf8'], scale: 1.6, opacity: 0.65 }, railCarving: { kind: 'celtic', wood: '#0f172a', accent: '#67e8f9' } }),
  table({ id: 'table_magma', name: 'Magma Floor', description: 'Cracked volcanic crust with glowing seams and scale-carved obsidian rails.', rarity: 'legendary', tierRank: 5, felt: '#1a0e0b', wood: '#1a0f0c', trim: '#ff7a2a', pocket: 'drop',
    feltPattern: { id: 'lava', colors: ['#120807', '#ff5a14', '#ffd23f'], scale: 1.5, opacity: 0.55 }, railCarving: { kind: 'dragonScale', wood: '#1a0f0c', accent: '#ff7a2a' } }),
  table({ id: 'table_deco_casino', name: 'Deco Casino', description: 'Black and gold art deco fans with gold Greek key rails.', rarity: 'legendary', tierRank: 6, felt: '#0b0b0f', wood: '#0b0b0f', trim: '#d4af37', pocket: 'drop',
    feltPattern: { id: 'deco', colors: ['#0b0b0f', '#d4af37', '#f3e4a6'], scale: 1.5, opacity: 0.5 }, railCarving: { kind: 'greekKey', wood: '#0b0b0f', accent: '#d4af37' } }),
  table({ id: 'table_steel_ball', name: 'Steel Ball', description: 'Brushed gunmetal-steel worsted cloth framed in riveted titanium rails and polished chrome hardware.', rarity: 'common', tierRank: 1, felt: '#2d3b48', wood: '#3d4752', trim: '#e2e8f0', pocket: 'drop', centerLogo: 'STEEL BALL',
    feltPattern: { id: 'brushedSteel', colors: ['#2d3b48', '#1e2832', '#94a3b8', '#cbd5e1'], scale: 1.1, opacity: 0.5 }, railCarving: { kind: 'riveted', wood: '#3d4752', accent: '#e2e8f0' } }),
  table({ id: 'table_bronze_open', name: 'Bronze Open', description: 'Burnished bronze herringbone baize paired with rope-carved espresso walnut rails and hammered copper nets.', rarity: 'rare', tierRank: 6, felt: '#4a3222', wood: '#2b1a10', trim: '#d98a43', pocket: 'net', centerLogo: 'BRONZE OPEN',
    feltPattern: { id: 'herringbone', colors: ['#4a3222', '#382416', '#67462f', '#d98a43'], scale: 1.1, opacity: 0.54 }, railCarving: { kind: 'rope', wood: '#2b1a10', accent: '#d98a43' } }),
  table({ id: 'table_silver_classic', name: 'Silver Classic', description: 'Classic midnight-sapphire herringbone cloth with sterling-silver Greek key carved ebony-ash rails.', rarity: 'rare', tierRank: 7, felt: '#223c58', wood: '#282f38', trim: '#d8e0ea', pocket: 'drop', centerLogo: 'SILVER CLASSIC',
    feltPattern: { id: 'herringbone', colors: ['#223c58', '#172a3e', '#33577a', '#cbd5e1'], scale: 1.0, opacity: 0.5 }, railCarving: { kind: 'greekKey', wood: '#282f38', accent: '#cbd5e1' } }),
  table({ id: 'table_arctic_trophy', name: 'Arctic Trophy', description: 'Crystalline glacier-ice cloth with frost fractals and Nordic Celtic-knot carved pale birch rails.', rarity: 'rare', tierRank: 8, felt: '#3b7496', wood: '#dcd4c4', trim: '#e0f2fe', pocket: 'drop', centerLogo: 'ARCTIC TROPHY',
    feltPattern: { id: 'frost', colors: ['#3b7496', '#6cb2d4', '#e0f2fe'], scale: 1.2, opacity: 0.52 }, railCarving: { kind: 'celtic', wood: '#dcd4c4', accent: '#3b82a6' } }),
  table({ id: 'table_gold_masters', name: 'Gold Masters', description: 'Prestigious Masters midnight-navy baize with gilded corner filigree and vine-carved mahogany rails.', rarity: 'epic', tierRank: 8, felt: '#142d4c', wood: '#401e12', trim: '#eab308', pocket: 'drop', centerLogo: 'GOLD MASTERS',
    feltPattern: { id: 'filigree', colors: ['#142d4c', '#0d1f36', '#eab308', '#fde68a'], scale: 1.15, opacity: 0.5 }, railCarving: { kind: 'vine', wood: '#401e12', accent: '#eab308' } }),
  table({ id: 'table_crimson_crown', name: 'Crimson Crown', description: 'Imperial ruby-crimson filigree cloth with Celtic gold-carved rosewood rails and braided pocket nets.', rarity: 'epic', tierRank: 9, felt: '#781423', wood: '#331015', trim: '#e5b842', pocket: 'net', centerLogo: 'CRIMSON CROWN',
    feltPattern: { id: 'filigree', colors: ['#781423', '#4f0a15', '#e5b842', '#fce7a2'], scale: 1.1, opacity: 0.52 }, railCarving: { kind: 'celtic', wood: '#331015', accent: '#e5b842' } }),
  table({ id: 'table_shadow_slate', name: 'Shadow Slate', description: 'Stealth storm-slate Damascus cloth with riveted charred-oak rails and smoked copper trim.', rarity: 'epic', tierRank: 10, felt: '#1e252d', wood: '#14171c', trim: '#c87a4b', pocket: 'drop', centerLogo: 'SHADOW SLATE',
    feltPattern: { id: 'damascus', colors: ['#151a20', '#242d37', '#394654', '#1a2028'], scale: 1.35, seed: 42, opacity: 0.6 }, railCarving: { kind: 'riveted', wood: '#14171c', accent: '#c87a4b' } }),
  table({ id: 'table_emerald_cup', name: 'Emerald Cup', description: 'Lush championship jewel-emerald baize with ornate gold filigree and carved burl walnut rails.', rarity: 'legendary', tierRank: 7, felt: '#0d5c3b', wood: '#362012', trim: '#e2b644', pocket: 'drop', centerLogo: 'EMERALD CUP',
    feltPattern: { id: 'filigree', colors: ['#0d5c3b', '#073924', '#e2b644', '#a7f3d0'], scale: 1.2, opacity: 0.5 }, railCarving: { kind: 'vine', wood: '#362012', accent: '#e2b644' } }),
  table({ id: 'table_platinum_circuit', name: 'Platinum Circuit', description: 'Precision titanium-platinum cloth etched with telemetry traces and circuit-milled ebony rails.', rarity: 'legendary', tierRank: 8, felt: '#313b47', wood: '#11151b', trim: '#e2e8f0', pocket: 'drop', centerLogo: 'PLATINUM',
    feltPattern: { id: 'circuit', colors: ['#313b47', '#94a3b8', '#7dd3fc'], scale: 1.1, opacity: 0.54 }, railCarving: { kind: 'circuit', wood: '#11151b', accent: '#7dd3fc' } }),
  table({ id: 'table_obsidian_invitational', name: 'Obsidian Invitational', description: 'Volcanic obsidian cloth veined with molten amber gold over dragon-scale carved ebony rails.', rarity: 'legendary', tierRank: 9, felt: '#141219', wood: '#0b0a0e', trim: '#f59e0b', pocket: 'drop', centerLogo: 'OBSIDIAN',
    feltPattern: { id: 'marble', colors: ['#141219', '#f59e0b', '#272033'], scale: 1.35, seed: 29, opacity: 0.54 }, railCarving: { kind: 'dragonScale', wood: '#0b0a0e', accent: '#f59e0b' } }),
];
