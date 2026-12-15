/**
 * ============================================================================
 * CUE MATERIAL & TEXTURE SPECS (`src/data/cues/cueTextures.ts`)
 * ============================================================================
 * Surface finish parameters for every cue skin (keyed by cue `id`):
 *   - Wood grain contrast, scale & wobble
 *   - Gloss strength, highlight width & clearcoat layer
 *   - Wrap weave strength & leather stitch thread color
 *   - Joint collar material ('steel' | 'brass' | 'none')
 *   - Pearl iridescence & carbon/burl pattern scale
 *
 * Cue design colors & gameplay stats live in `src/data/cues/cueCatalog.ts`.
 */

export interface CueTexture {
  /** 0-1 wood grain line contrast */
  grainContrast: number;
  /** Grain lines across the cue width */
  grainScale: number;
  /** 0-1 grain waviness */
  grainWobble: number;
  /** 0-1 specular strength */
  gloss: number;
  /** Highlight band, fraction of cue width */
  glossWidth: number;
  /** Soft secondary clearcoat highlight */
  clearcoat: boolean;
  /** 0-1 cylinder shading toward silhouette edges */
  edgeShade: number;
  /** 0-1 wrap fabric/leather texture strength */
  wrapWeave: number;
  /** Stitch colour for leather wraps (null = subtle fallback) */
  wrapStitch: string | null;
  /** Warm ivory ferrule tone instead of flat white */
  ferruleTint: string;
  /** Joint collar metal ring style */
  jointRing: 'steel' | 'brass' | 'none';
  /** Carbon twill or burl swirl scale */
  patternScale: number;
  /** Pearl/metallic hue shift [startHex, endHex] */
  iridescence: [string, string] | null;
}

const CUE_BASE: Record<string, Partial<CueTexture>> = {
  wood: { grainContrast: 0.35, grainScale: 18, grainWobble: 0.35, gloss: 0.35, glossWidth: 0.22 },
  burl: { grainContrast: 0.55, grainScale: 9, grainWobble: 0.85, gloss: 0.5, glossWidth: 0.2, patternScale: 1.4 },
  carbon: { grainContrast: 0.6, gloss: 0.55, glossWidth: 0.16, patternScale: 1 },
  pearl: { grainContrast: 0.05, gloss: 0.85, glossWidth: 0.26, clearcoat: true },
  gloss: { grainContrast: 0.05, gloss: 0.95, glossWidth: 0.2, clearcoat: true },
};

function cueTex(base: keyof typeof CUE_BASE, over: Partial<CueTexture> = {}): CueTexture {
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
  // Core Shop Cues
  cue_maple_classic: cueTex('wood', { grainContrast: 0.4, wrapWeave: 0.7, jointRing: 'none' }),
  cue_ash_snooker: cueTex('wood', { grainContrast: 0.5, grainScale: 24, wrapStitch: '#8a6b3a', jointRing: 'brass' }),
  cue_walnut_break: cueTex('wood', { grainContrast: 0.55, grainScale: 14, grainWobble: 0.5, wrapWeave: 0.75 }),
  cue_carbon_strike: cueTex('carbon', { wrapWeave: 0.3, patternScale: 0.8, jointRing: 'steel', edgeShade: 0.55 }),
  cue_desert_burl: cueTex('burl', { wrapStitch: '#5b3a1a', wrapWeave: 0.6, jointRing: 'brass' }),
  cue_ebony_pro: cueTex('gloss', { wrapStitch: '#d97706', wrapWeave: 0.45, jointRing: 'brass' }),
  cue_ivory_point: cueTex('wood', { grainContrast: 0.2, gloss: 0.6, clearcoat: true, wrapWeave: 0.7 }),
  cue_pearl_phantom: cueTex('pearl', { iridescence: ['#c7d2fe', '#fbcfe8'], wrapWeave: 0.8, jointRing: 'steel' }),
  cue_royal_oak: cueTex('wood', { grainContrast: 0.5, gloss: 0.7, clearcoat: true, wrapWeave: 0.8, jointRing: 'brass' }),
  cue_midnight_crown: cueTex('gloss', { wrapStitch: '#e0b23a', wrapWeave: 0.45, jointRing: 'brass', edgeShade: 0.6 }),

  // Patterned & Specialty Designed Cues
  cue_birdseye: cueTex('wood', { grainContrast: 0.45, grainScale: 16, grainWobble: 0.65, gloss: 0.52, wrapWeave: 0.72, jointRing: 'steel' }),
  cue_rosewood: cueTex('wood', { grainContrast: 0.5, grainScale: 20, grainWobble: 0.35, gloss: 0.58, clearcoat: true, wrapStitch: '#c29b61', wrapWeave: 0.6, jointRing: 'brass' }),
  cue_dragon_scale: cueTex('gloss', { gloss: 0.92, glossWidth: 0.22, clearcoat: true, edgeShade: 0.58, wrapStitch: '#d4af37', wrapWeave: 0.55, jointRing: 'brass' }),
  cue_cobra: cueTex('gloss', { gloss: 0.72, glossWidth: 0.24, clearcoat: true, edgeShade: 0.52, wrapStitch: '#c9a227', wrapWeave: 0.65, jointRing: 'brass' }),
  cue_damascus: cueTex('carbon', { gloss: 0.68, glossWidth: 0.18, clearcoat: false, edgeShade: 0.58, wrapWeave: 0.35, jointRing: 'steel' }),
  cue_celtic: cueTex('gloss', { gloss: 0.84, glossWidth: 0.22, clearcoat: true, edgeShade: 0.55, wrapStitch: '#c9a227', wrapWeave: 0.6, jointRing: 'brass' }),
  cue_olympian: cueTex('wood', { grainContrast: 0.24, gloss: 0.55, clearcoat: true, wrapStitch: '#9a7b2f', wrapWeave: 0.55, jointRing: 'brass' }),
  cue_gatsby: cueTex('gloss', { gloss: 0.96, glossWidth: 0.2, clearcoat: true, edgeShade: 0.62, wrapStitch: '#d4af37', wrapWeave: 0.45, jointRing: 'brass' }),
  cue_marble_palace: cueTex('pearl', { gloss: 0.88, glossWidth: 0.25, clearcoat: true, edgeShade: 0.5, iridescence: ['#f8fafc', '#fef3c7'], wrapStitch: '#d4af37', wrapWeave: 0.55, jointRing: 'brass' }),
  cue_galaxy: cueTex('gloss', { gloss: 0.96, glossWidth: 0.24, clearcoat: true, edgeShade: 0.6, iridescence: ['#38bdf8', '#c084fc'], wrapWeave: 0.4, jointRing: 'steel' }),
  cue_magma: cueTex('gloss', { gloss: 0.82, glossWidth: 0.2, clearcoat: true, edgeShade: 0.62, wrapWeave: 0.45, jointRing: 'brass' }),
  cue_tribal: cueTex('wood', { grainContrast: 0.3, gloss: 0.48, wrapWeave: 0.72, jointRing: 'steel' }),
  cue_croc: cueTex('gloss', { gloss: 0.74, glossWidth: 0.22, clearcoat: true, edgeShade: 0.56, wrapStitch: '#b8924a', wrapWeave: 0.68, jointRing: 'brass' }),
  cue_runestone: cueTex('gloss', { gloss: 0.9, glossWidth: 0.22, clearcoat: true, edgeShade: 0.58, iridescence: ['#22d3ee', '#818cf8'], wrapStitch: '#67e8f9', wrapWeave: 0.55, jointRing: 'steel' }),
  cue_highland: cueTex('wood', { grainContrast: 0.42, gloss: 0.55, clearcoat: true, wrapWeave: 0.78, jointRing: 'brass' }),
};

const FALLBACK_CUE = cueTex('wood');

export function getCueTexture(skinId: string): CueTexture {
  return CUE_TEXTURES[skinId] ?? FALLBACK_CUE;
}
