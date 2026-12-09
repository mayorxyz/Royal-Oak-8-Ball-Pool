import { BALL_RADIUS } from '../engine/constants';
import { Ball } from '../engine/types';
import { BallSetSkin } from '../data/skins';
import { getBallFaceSprite, getBallLightingSprite, getFullBallSprite } from './textures';

function withAlpha(color: string, alpha: number): string {
  const clean = color.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255, 255, 255, ${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

/**
 * Draws an active or sinking ball onto the game canvas using cached face and
 * overhead-lighting sprites so stripes/numbers roll cleanly with `visualAngle`
 * while specular highlights stay anchored to the overhead parlor light.
 */
export function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: Ball,
  skin: BallSetSkin,
  isTargetHighlight = false,
  dpr?: number,
  shadowStrength = 0.45
): void {
  if (ball.pocketed) return;

  const scale = ball.sinking ? Math.max(0.25, 1 - ball.sinkProgress * 0.75) : 1;
  const alpha = ball.sinking ? Math.max(0, 1 - ball.sinkProgress * 0.85) : 1;
  const r = BALL_RADIUS * scale;
  const spriteSize = BALL_RADIUS * 2 + 4;
  const drawSize = spriteSize * scale;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft directional felt shadow scaled by the table's shadowStrength
  if (!ball.sinking && shadowStrength > 0.01) {
    const spread = 1.02 + shadowStrength * 0.18;
    const shadowR = r * spread;
    const shadowGrad = ctx.createRadialGradient(
      ball.x + 3.2,
      ball.y + 4.2,
      shadowR * 0.55,
      ball.x + 3.2,
      ball.y + 4.2,
      shadowR
    );
    shadowGrad.addColorStop(0, `rgba(0, 0, 0, ${0.28 * shadowStrength + 0.06})`);
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.beginPath();
    ctx.arc(ball.x + 3.2, ball.y + 4.2, shadowR, 0, Math.PI * 2);
    ctx.fillStyle = shadowGrad;
    ctx.fill();
  }

  // Soft halo for glowing ball sets
  if (skin.glow && !ball.sinking) {
    const glowR = r + skin.glow.blur;
    const glowGrad = ctx.createRadialGradient(ball.x, ball.y, r * 0.8, ball.x, ball.y, glowR);
    glowGrad.addColorStop(0, withAlpha(skin.glow.color, 0.4));
    glowGrad.addColorStop(0.55, withAlpha(skin.glow.color, 0.16));
    glowGrad.addColorStop(1, withAlpha(skin.glow.color, 0));
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, glowR, 0, Math.PI * 2);
    ctx.fillStyle = glowGrad;
    ctx.fill();
  }

  if (isTargetHighlight && !ball.sinking) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r + 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const face = getBallFaceSprite(skin, ball.id, BALL_RADIUS, dpr);
  const lighting = getBallLightingSprite(skin, BALL_RADIUS, dpr);

  // Rotating face sprite (cue dot, stripe band, number badge)
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.visualAngle * 0.45);
  ctx.drawImage(face, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
  ctx.restore();

  // Fixed overhead lighting / rim shadow / finish sheen
  ctx.drawImage(
    lighting,
    ball.x - drawSize * 0.5,
    ball.y - drawSize * 0.5,
    drawSize,
    drawSize
  );

  ctx.restore();
}

/**
 * Draws all 16 balls (cue ball + 1..15) cleanly in a horizontal row for shop previews.
 */
export function drawBallSetRow(
  ctx: CanvasRenderingContext2D,
  skin: BallSetSkin,
  x: number,
  y: number,
  width: number,
  height: number,
  dpr?: number
): void {
  const count = 16;
  const slotW = width / count;
  const r = Math.min(height * 0.36, slotW * 0.41);
  const spriteSize = r * 2 + 4;
  const cy = y + height * 0.5;

  for (let id = 0; id < count; id++) {
    const cx = x + slotW * (id + 0.5);
    const sprite = getFullBallSprite(skin, id, r, dpr);

    if (skin.glow) {
      const glowR = r + skin.glow.blur;
      const glowGrad = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, glowR);
      glowGrad.addColorStop(0, withAlpha(skin.glow.color, 0.4));
      glowGrad.addColorStop(0.55, withAlpha(skin.glow.color, 0.16));
      glowGrad.addColorStop(1, withAlpha(skin.glow.color, 0));
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fillStyle = glowGrad;
      ctx.fill();
    }

    // Subtle table-surface shadow under each preview ball
    ctx.beginPath();
    ctx.arc(cx + 1, cy + r * 0.2, r * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.fill();

    ctx.drawImage(sprite, cx - spriteSize * 0.5, cy - spriteSize * 0.5, spriteSize, spriteSize);
  }
}
