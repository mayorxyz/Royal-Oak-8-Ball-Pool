/**
 * Compatibility barrel — Material textures now live separately in:
 *   - Cues:   `src/data/cues/cueTextures.ts`
 *   - Tables: `src/data/tables/tableTextures.ts`
 *   - Balls:  `src/data/balls/ballTextures.ts`
 */

export { CUE_TEXTURES, getCueTexture, type CueTexture } from './cues';
export { TABLE_TEXTURES, getTableTexture, type TableTexture } from './tables';
export { BALL_TEXTURES, getBallTexture, type BallTexture } from './balls';
