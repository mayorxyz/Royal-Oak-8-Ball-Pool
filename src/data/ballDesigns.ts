/**
 * Compatibility barrel — Ball set designs & 3D sphere texture rendering now live in:
 *   - `src/data/balls/ballCatalog.ts`
 *   - `src/data/balls/ballTextures.ts`
 */

export {
  BALL_TEXTURE_OVERRIDES,
  DESIGNED_BALL_SETS,
  getBallFillTexture,
  getFullBallLatLonTexture,
  makeSphereRenderer,
  type BallDesignFields,
  type BallPatternDef,
  type DesignedBallSet,
  type LatLonTextureOptions,
  type SphereRenderer,
  type ToneMode,
} from './balls';
