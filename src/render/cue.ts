import { BALL_RADIUS } from '../engine/constants';
import { Ball } from '../engine/types';
import { CueSkin } from '../data/skins';
import {
  CUE_SPRITE_BUTT_X,
  CUE_SPRITE_HEIGHT,
  CUE_SPRITE_TIP_X,
  CUE_SPRITE_WIDTH,
  getCueSprite,
} from './textures';

/**
 * Draws a horizontal tapered cue stick profile inside a shop/preview box.
 */
export function drawCueSideProfile(
  ctx: CanvasRenderingContext2D,
  skin: CueSkin,
  x: number,
  y: number,
  width: number,
  height: number,
  dpr?: number
): void {
  const sprite = getCueSprite(skin, dpr);
  const aspect = CUE_SPRITE_WIDTH / CUE_SPRITE_HEIGHT;
  let drawW = width;
  let drawH = drawW / aspect;
  if (drawH > height) {
    drawH = height;
    drawW = drawH * aspect;
  }
  const dx = x + (width - drawW) * 0.5;
  const dy = y + (height - drawH) * 0.5;
  ctx.drawImage(sprite, dx, dy, drawW, drawH);
}

/**
 * Draws the equipped cue stick behind the cue ball on the pool table.
 * Tip faces the cue ball along `angle`, butt extends away.
 */
export function drawCueStick(
  ctx: CanvasRenderingContext2D,
  cueBall: Ball,
  angle: number,
  pullBackRatio: number,
  strikeAnimOffset: number,
  skin: CueSkin,
  dpr?: number
): void {
  if (cueBall.pocketed || cueBall.sinking) return;

  const baseGap = BALL_RADIUS + 10;
  const maxPull = 95;
  const offset = baseGap + pullBackRatio * maxPull - strikeAnimOffset * 28;

  const cueLength = 390;
  const activeSpanRatio = (CUE_SPRITE_TIP_X - CUE_SPRITE_BUTT_X) / CUE_SPRITE_WIDTH;
  const drawW = cueLength / activeSpanRatio;
  const drawH = (CUE_SPRITE_HEIGHT / CUE_SPRITE_WIDTH) * drawW;

  // Map tip pixel (CUE_SPRITE_TIP_X) to -offset along aim vector
  const tipFromRight = ((CUE_SPRITE_WIDTH - CUE_SPRITE_TIP_X) / CUE_SPRITE_WIDTH) * drawW;
  const spriteX = -offset - drawW + tipFromRight;
  const spriteY = -drawH * 0.5;

  const sprite = getCueSprite(skin, dpr);

  ctx.save();
  ctx.translate(cueBall.x, cueBall.y);
  ctx.rotate(angle);

  // Soft felt drop shadow beneath cue stick
  ctx.save();
  ctx.translate(-3, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.moveTo(-offset - cueLength, -6.5);
  ctx.lineTo(-offset, -2.8);
  ctx.lineTo(-offset, 2.8);
  ctx.lineTo(-offset - cueLength, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.drawImage(sprite, spriteX, spriteY, drawW, drawH);
  ctx.restore();
}
