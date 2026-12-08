import { OUTER_HEIGHT, OUTER_WIDTH, RAIL_THICKNESS } from '../engine/constants';
import { TableClothSkin } from '../data/skins';
import type { WorldTableSkin } from '../data/worldTables';
import { getFullTableSprite, getMiniTableSprite } from './textures';

/**
 * Draws the full 2:1 regulation table sprite (rails, wood grain, felt, vignette,
 * noise, 3px cushion shadows, diamonds, pockets, head string, optional logo)
 * starting at the playing-surface origin (0, 0).
 */
export function drawTableSurface(
  ctx: CanvasRenderingContext2D,
  skin: TableClothSkin | WorldTableSkin,
  dpr?: number
): void {
  const tableSprite = getFullTableSprite(skin, dpr);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 9;
  ctx.drawImage(tableSprite, -RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, OUTER_HEIGHT);
  ctx.restore();
}

/**
 * Draws a scaled mini table preview for shop cards, career world strip, and details panels.
 */
export function drawMiniTablePreview(
  ctx: CanvasRenderingContext2D,
  skin: TableClothSkin | WorldTableSkin,
  x: number,
  y: number,
  width: number,
  height: number,
  dpr?: number
): void {
  const sprite = getMiniTableSprite(skin, width, height, dpr);
  ctx.drawImage(sprite, x, y, width, height);
}
