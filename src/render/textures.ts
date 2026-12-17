/**
 * ============================================================================
 * RENDER SPRITE BARREL (`src/render/textures.ts`)
 * ============================================================================
 * Backward-compatible re-export hub pointing to the separated renderers:
 *   - Shared utils & quality settings: `src/render/renderUtils.ts`
 *   - Cue sticks:                      `src/render/cueSprites.ts`
 *   - Table pockets & cutouts:         `src/render/pockets.ts`
 *   - Tables (rails, cloth, cushions): `src/render/tableSprites.ts`
 *   - Pool balls (2D/3D/equirect):     `src/render/ballSprites.ts`
 *
 * Edit those individual files directly to customize cues, tables, pockets, or balls.
 */

export {
  type RenderQuality,
  createSeededRng,
  hashString,
  getSafeDpr,
  createCanvas,
  hexToRgba,
  addQualityGradientStops,
} from './renderUtils';

export {
  CUE_SPRITE_WIDTH,
  CUE_SPRITE_HEIGHT,
  CUE_SPRITE_BUTT_X,
  CUE_SPRITE_TIP_X,
  CUE_SEGMENT_BOUNDS,
  getCueSprite,
  prewarmCueSprite,
} from './cueSprites';

export {
  getPocketMetalColors,
  getPocketMouthAngle,
  drawPocketVisual,
  drawTablePockets,
  traceTableBedWithPocketCutouts,
} from './pockets';

export {
  getFullTableSprite,
  getCardTableSprite,
  getMiniTableSprite,
  prewarmTableSprite,
} from './tableSprites';

export {
  getBallFaceSprite,
  getBallLightingSprite,
  getFullBallSprite,
  getFlatBallSprite,
  getBallEquirectImageData,
} from './ballSprites';
