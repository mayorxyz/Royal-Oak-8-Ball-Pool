/**
 * ============================================================================
 * UNIFIED SKINS BARREL (`src/data/skins.ts`)
 * ============================================================================
 * Cue, Table, and Ball Set designs have been separated into dedicated folders:
 *   - Cues:   `src/data/cues/`   (`cueCatalog.ts`, `cueTextures.ts`)
 *   - Tables: `src/data/tables/` (`tableCatalog.ts`, `tableTextures.ts`)
 *   - Balls:  `src/data/balls/`  (`ballCatalog.ts`, `ballTextures.ts`)
 *   - Shared: `src/data/skinShared.ts`
 *
 * This file remains as a compatibility barrel so existing imports continue
 * working seamlessly without modification.
 */

import {
  CUE_SKINS,
  RAW_CUE_SKINS,
  getCueSkin,
  migrateCueSkin,
} from './cues';
import {
  CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS,
  RAW_TABLE_SKINS,
  TABLE_SKINS,
  getTableSkin,
  isChampionshipExclusiveTableId,
  migrateTableSkin,
} from './tables';
import {
  BALL_SET_SKINS,
  RAW_BALL_SET_SKINS,
  getBallSetSkin,
  migrateBallSetSkin,
} from './balls';
import {
  computeSkinPrice,
  countByRarity,
  darkenHex,
  lightenHex,
  type AnySkin,
  type BallFinish,
  type BallPatternDef,
  type BallSetSkin,
  type CuePattern,
  type CueSegment,
  type CueSkin,
  type InlayStyle,
  type MaterialSpec,
  type Rarity,
  type RawBallSetSkin,
  type RawCueSkin,
  type RawTableSkin,
  type TableClothSkin,
  type WrapStyle,
} from './skinShared';

const CUE_RARITY_COUNTS = countByRarity(RAW_CUE_SKINS);
const TABLE_RARITY_COUNTS = countByRarity(RAW_TABLE_SKINS);
const BALL_RARITY_COUNTS = countByRarity(RAW_BALL_SET_SKINS);

export function getPrice(skin: AnySkin): number {
  if ('buttColor' in skin) return computeSkinPrice(skin, CUE_RARITY_COUNTS);
  if ('feltPrimary' in skin) return computeSkinPrice(skin, TABLE_RARITY_COUNTS);
  return computeSkinPrice(skin, BALL_RARITY_COUNTS);
}

export function migrateSkin(skin: RawCueSkin | CueSkin): Required<CueSkin>;
export function migrateSkin(
  skin: RawTableSkin | TableClothSkin
): ReturnType<typeof migrateTableSkin>;
export function migrateSkin(
  skin: RawBallSetSkin | BallSetSkin
): ReturnType<typeof migrateBallSetSkin>;
export function migrateSkin(
  skin: AnySkin
): CueSkin | TableClothSkin | BallSetSkin {
  if ('buttColor' in skin) return migrateCueSkin(skin);
  if ('feltPrimary' in skin) return migrateTableSkin(skin);
  return migrateBallSetSkin(skin);
}

export {
  BALL_SET_SKINS,
  CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS,
  CUE_SKINS,
  TABLE_SKINS,
  darkenHex,
  getBallSetSkin,
  getCueSkin,
  getTableSkin,
  isChampionshipExclusiveTableId,
  lightenHex,
  migrateBallSetSkin,
  migrateCueSkin,
  migrateTableSkin,
};

export type {
  AnySkin,
  BallFinish,
  BallPatternDef,
  BallSetSkin,
  CuePattern,
  CueSegment,
  CueSkin,
  InlayStyle,
  MaterialSpec,
  Rarity,
  TableClothSkin,
  WrapStyle,
};