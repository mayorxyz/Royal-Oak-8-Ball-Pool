/**
 * ============================================================================
 * TABLES PUBLIC MODULE (`src/data/tables/index.ts`)
 * ============================================================================
 * Exports normalized TableClothSkin instances (`TABLE_SKINS`), lookup
 * (`getTableSkin`), migration (`migrateTableSkin`), raw definitions, and
 * table surface material profiles.
 */

import {
  attachComputedPrice,
  countByRarity,
  lightenHex,
  type Rarity,
  type RawTableSkin,
  type TableClothSkin,
} from '../skinShared';
import { RAW_TABLE_SKINS } from './tableCatalog';

const TABLE_RARITY_COUNTS = countByRarity(RAW_TABLE_SKINS);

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
  return attachComputedPrice(migrated, skin, TABLE_RARITY_COUNTS);
}

export const TABLE_SKINS: TableClothSkin[] = RAW_TABLE_SKINS.map((s) => migrateTableSkin(s));

export function getTableSkin(id: string): TableClothSkin {
  return TABLE_SKINS.find((t) => t.id === id) ?? TABLE_SKINS[0];
}

export * from './tableCatalog';
export * from './tableTextures';
export type { RawTableSkin, TableClothSkin } from '../skinShared';
