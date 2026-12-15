/**
 * Compatibility barrel — Cue & Table designs now live separately in:
 *   - Cues:   `src/data/cues/cueCatalog.ts`
 *   - Tables: `src/data/tables/tableCatalog.ts`
 */

export {
  DESIGNED_CUES,
  type CueDesignFields,
  type DesignedCue,
} from './cues';
export {
  CHAMPIONSHIP_DESIGNED_TABLES,
  DESIGNED_TABLES,
  EXOTIC_DESIGNED_TABLES,
  type DesignedTable,
  type TableDesignFields,
} from './tables';
