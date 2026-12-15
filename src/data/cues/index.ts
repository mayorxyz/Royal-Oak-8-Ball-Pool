/**
 * ============================================================================
 * CUES PUBLIC MODULE (`src/data/cues/index.ts`)
 * ============================================================================
 * Exports normalized CueSkin instances (`CUE_SKINS`), lookup (`getCueSkin`),
 * migration (`migrateCueSkin`), raw definitions, and material texture profiles.
 */

import {
  attachComputedPrice,
  countByRarity,
  darkenHex,
  lightenHex,
  type CueSegment,
  type CueSkin,
  type RawCueSkin,
} from '../skinShared';
import { RAW_CUE_SKINS } from './cueCatalog';

const CUE_RARITY_COUNTS = countByRarity(RAW_CUE_SKINS);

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

  return attachComputedPrice(migrated, skin, CUE_RARITY_COUNTS);
}

export const CUE_SKINS: CueSkin[] = RAW_CUE_SKINS.map((s) => migrateCueSkin(s));

export function getCueSkin(id: string): CueSkin {
  return CUE_SKINS.find((c) => c.id === id) ?? CUE_SKINS[0];
}

export * from './cueCatalog';
export * from './cueTextures';
export type {
  CuePattern,
  CueSegment,
  CueSkin,
  InlayStyle,
  MaterialSpec,
  RawCueSkin,
  WrapStyle,
} from '../skinShared';
