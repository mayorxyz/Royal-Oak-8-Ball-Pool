/**
 * ============================================================================
 * BALLS PUBLIC MODULE (`src/data/balls/index.ts`)
 * ============================================================================
 * Exports normalized BallSetSkin instances (`BALL_SET_SKINS`), lookup
 * (`getBallSetSkin`), migration (`migrateBallSetSkin`), raw definitions, and
 * ball surface/sphere texture generators.
 */

import {
  attachComputedPrice,
  countByRarity,
  darkenHex,
  type BallFinish,
  type BallSetSkin,
  type Rarity,
  type RawBallSetSkin,
} from '../skinShared';
import { RAW_BALL_SET_SKINS } from './ballCatalog';

const BALL_RARITY_COUNTS = countByRarity(RAW_BALL_SET_SKINS);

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
  return attachComputedPrice(migrated, skin, BALL_RARITY_COUNTS);
}

export const BALL_SET_SKINS: BallSetSkin[] = RAW_BALL_SET_SKINS.map((s) => migrateBallSetSkin(s));

export function getBallSetSkin(id: string): BallSetSkin {
  return BALL_SET_SKINS.find((b) => b.id === id) ?? BALL_SET_SKINS[0];
}

export * from './ballCatalog';
export * from './ballTextures';
export type {
  BallFinish,
  BallPatternDef,
  BallSetSkin,
  RawBallSetSkin,
  ToneMode,
} from '../skinShared';
