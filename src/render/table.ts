import { OUTER_HEIGHT, OUTER_WIDTH, RAIL_THICKNESS } from '../engine/constants';
import { TableClothSkin } from '../data/skins';
import type { WorldTableSkin } from '../data/worldTables';
import { getFullTableSprite, getMiniTableSprite, type RenderQuality } from './textures';

/**
 * Draws the full 2:1 regulation table sprite starting at the playing-surface origin (0, 0),
 * with a directional floor shadow consistent with the top-left light source.
 */
export function drawTableSurface(
  ctx: CanvasRenderingContext2D,
  skin: TableClothSkin | WorldTableSkin,
  dpr?: number,
  quality: RenderQuality = 'high'
): void {
  const tableSprite = getFullTableSprite(skin, dpr, quality);

  if (quality === 'low') {
    ctx.drawImage(tableSprite, -RAIL_THICKNESS, -RAIL_THICKNESS, OUTER_WIDTH, OUTER_HEIGHT);
    return;
  }

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 10;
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
