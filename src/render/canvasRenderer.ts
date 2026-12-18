import {
  BALL_RADIUS,
  HEAD_STRING_X,
  OUTER_HEIGHT,
  OUTER_WIDTH,
  RAIL_THICKNESS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from '../core/constants';
import { POCKETS } from '../core/pockets';
import { Ball } from '../core/types';
import { BallSetSkin, CueSkin, TableClothSkin } from '../data/skins';
import { getTableTexture } from '../data/skinTextures';
import type { WorldTableSkin } from '../data/worldTables';
import { drawBall } from './balls';
import { drawCueStick } from './cue';
import { drawAimGuidelines } from './guideRenderer';
import { drawTableSurface } from './table';
import type { RenderQuality } from './textures';

export interface RenderTableState {
  balls: Ball[];
  tableSkin: TableClothSkin | WorldTableSkin;
  ballSkin: BallSetSkin;
  cueSkin: CueSkin;
  targetBallId?: number | null;
  legalTargetIds?: number[] | null;
  forbiddenBallIds?: number[] | null;
  challengeTargetZone?: { x: number; y: number; radius: number } | null;
  challengeTargetPocketId?: number | null;
  challengeOrderedBallIds?: number[] | null;
  showPocketCallRings?: boolean;
  calledPocketId?: number | null;
  firstContactOnly?: boolean;
  showCushionBounce?: boolean;
  hideCueBallPathGuide?: boolean;
  isAiming: boolean;
  showCueAndGuide: boolean;
  aimAngle: number;
  pullBackPower: number;
  strikeAnimOffset: number;
  spinX: number;
  spinY: number;
  maxGuideDistance: number;
  objectPathLength?: number;
  deflectionLength: number;
  bounceLength?: number;
  isBreak: boolean;
  ballInHand: boolean;
  kitchenOnly: boolean;
  ballInHandValid: boolean;
  renderQuality?: RenderQuality;
  dpr?: number;
}

// Track recent ball pass render time so fast-moving balls step down resolution when near 60fps budget
let lastBallPassMs = 0;

export function renderPoolTable(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderTableState
): { scale: number; offsetX: number; offsetY: number } {
  ctx.clearRect(0, 0, width, height);

  const quality: RenderQuality = state.renderQuality ?? 'high';
  const availW = Math.max(100, width);
  const availH = Math.max(100, height);
  const scale = Math.min(availW / OUTER_WIDTH, availH / OUTER_HEIGHT);

  const drawW = OUTER_WIDTH * scale;
  const drawH = OUTER_HEIGHT * scale;
  const offsetX = (width - drawW) * 0.5;
  const offsetY = (height - drawH) * 0.5;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.translate(RAIL_THICKNESS, RAIL_THICKNESS);

  // 1. Table felt, rails, pockets
  drawTableSurface(ctx, state.tableSkin, state.dpr, quality);

  // 1.5 Challenge cue target zone (position play)
  if (state.challengeTargetZone) {
    const z = state.challengeTargetZone;
    ctx.save();
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(240, 90, 26, 0.16)';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(240, 90, 26, 0.9)';
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '700 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillText('CUE ZONE', z.x, z.y);
    ctx.restore();
  }

  // 1.6 Challenge designated target pocket highlight (target_pocket challenge)
  if (
    state.challengeTargetPocketId !== null &&
    state.challengeTargetPocketId !== undefined &&
    POCKETS[state.challengeTargetPocketId]
  ) {
    const p = POCKETS[state.challengeTargetPocketId];
    const pulse =
      typeof performance !== 'undefined'
        ? 0.5 + 0.5 * Math.sin(performance.now() * 0.008)
        : 0.7;
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.visualRadius + 10 + pulse * 3, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(34, 197, 94, ${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.visualRadius + 4.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.28)';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Small inward TARGET tag anchored inside table bounds near the pocket
    const labelX = Math.max(46, Math.min(TABLE_WIDTH - 46, p.x + (p.x < 100 ? 34 : p.x > TABLE_WIDTH - 100 ? -34 : 0)));
    const labelY = Math.max(24, Math.min(TABLE_HEIGHT - 24, p.y + (p.y < 80 ? 36 : -36)));
    ctx.fillStyle = 'rgba(22, 163, 74, 0.94)';
    ctx.beginPath();
    ctx.roundRect(labelX - 28, labelY - 9, 56, 18, 9);
    ctx.fill();
    ctx.font = '800 9px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('TARGET', labelX, labelY + 0.5);
    ctx.restore();
  }

  // 2. Pocket calling highlights (when call-pocket rules apply)
  if (state.showPocketCallRings) {
    const hasSelection =
      state.calledPocketId !== null && state.calledPocketId !== undefined;
    const pulse =
      typeof performance !== 'undefined'
        ? 0.5 + 0.5 * Math.sin(performance.now() * 0.007)
        : 0.7;

    for (const p of POCKETS) {
      const isCalled = state.calledPocketId === p.id;
      ctx.save();
      if (!hasSelection) {
        // Highlight all 6 pockets clearly so player sees where to tap
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.visualRadius + 7 + pulse * 2.2, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 209, 102, ${0.42 + pulse * 0.34})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.visualRadius + 4.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 209, 102, ${0.15 + pulse * 0.12})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 2.1;
        ctx.stroke();
      } else if (isCalled) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.visualRadius + 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(240, 90, 26, 0.34)';
        ctx.fill();
        ctx.strokeStyle = '#F05A1A';
        ctx.lineWidth = 3.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.visualRadius + 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.visualRadius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 3. Ball-in-hand kitchen zone hint
  if (state.ballInHand) {
    ctx.save();
    if (state.kitchenOnly) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(0, 0, HEAD_STRING_X, TABLE_HEIGHT);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(HEAD_STRING_X, 0);
      ctx.lineTo(HEAD_STRING_X, TABLE_HEIGHT);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 4. Sinking balls & active balls (with dynamic frame budget LOD check)
  const tableShadow = getTableTexture(state.tableSkin.id).shadowStrength;
  const ballStart = typeof performance !== 'undefined' ? performance.now() : 0;
  let overBudget = lastBallPassMs > 12;

  for (const b of state.balls) {
    if (b.sinking) {
      drawBall(ctx, b, state.ballSkin, false, state.dpr, tableShadow, quality, overBudget);
    }
  }
  for (const b of state.balls) {
    if (!b.pocketed && !b.sinking) {
      if (!overBudget && typeof performance !== 'undefined' && performance.now() - ballStart > 11) {
        overBudget = true;
      }
      drawBall(ctx, b, state.ballSkin, false, state.dpr, tableShadow, quality, overBudget);
    }
  }
  if (typeof performance !== 'undefined') {
    lastBallPassMs = performance.now() - ballStart;
  }

  // 5. Highlight target ball (pot-in-order / 9-ball lowest)
  if (state.targetBallId != null) {
    const targetBall = state.balls.find(
      (b) => b.id === state.targetBallId && !b.pocketed && !b.sinking
    );
    if (targetBall) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(targetBall.x, targetBall.y, BALL_RADIUS + 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(240, 90, 26, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5.25 Ordered sequence badges (ordered_pot challenge)
  if (state.challengeOrderedBallIds && state.challengeOrderedBallIds.length > 0) {
    state.challengeOrderedBallIds.forEach((bId, seqIdx) => {
      const ob = state.balls.find((b) => b.id === bId && !b.pocketed && !b.sinking);
      if (!ob) return;
      const isNext = state.targetBallId === bId;
      ctx.save();
      const bx = ob.x + BALL_RADIUS * 0.85;
      const by = ob.y - BALL_RADIUS * 0.85;
      ctx.beginPath();
      ctx.arc(bx, by, 8, 0, Math.PI * 2);
      ctx.fillStyle = isNext ? '#16A34A' : 'rgba(17, 17, 17, 0.85)';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.font = '800 9px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(String(seqIdx + 1), bx, by + 0.5);
      ctx.restore();
    });
  }

  // 5.5 Forbidden ball rings (Challenge avoid_forbidden)
  if (state.forbiddenBallIds && state.forbiddenBallIds.length > 0) {
    for (const fId of state.forbiddenBallIds) {
      const fb = state.balls.find((b) => b.id === fId && !b.pocketed && !b.sinking);
      if (!fb) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(fb.x, fb.y, BALL_RADIUS + 6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.95)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. Cue ball-in-hand placement ring
  const cueBall = state.balls.find((b) => b.id === 0);
  if (state.ballInHand && cueBall && !cueBall.pocketed) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cueBall.x, cueBall.y, BALL_RADIUS + 7, 0, Math.PI * 2);
    ctx.strokeStyle = state.ballInHandValid
      ? 'rgba(250, 204, 21, 0.85)'
      : 'rgba(239, 68, 68, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Aiming guidelines + cue stick
  if (state.showCueAndGuide && cueBall && !cueBall.pocketed && !cueBall.sinking) {
    if (state.maxGuideDistance > 0) {
      drawAimGuidelines(
        ctx,
        cueBall,
        state.balls,
        state.aimAngle,
        state.spinY,
        state.maxGuideDistance,
        state.deflectionLength,
        state.legalTargetIds ?? null,
        state.isBreak,
        Boolean(state.firstContactOnly),
        {
          spinX: state.spinX,
          spinY: state.spinY,
          firstContactOnly: Boolean(state.firstContactOnly),
          showCushionBounce: state.showCushionBounce ?? true,
          hideCueBallPathGuide: Boolean(state.hideCueBallPathGuide),
          objectPathLength: state.objectPathLength,
          bounceLength: state.bounceLength,
        }
      );
    }

    drawCueStick(
      ctx,
      cueBall,
      state.aimAngle,
      state.pullBackPower,
      state.strikeAnimOffset,
      state.cueSkin,
      state.dpr,
      quality
    );
  }

  // 8. Faint hand indicator over cue ball to signify drag-to-move
  if (state.ballInHand && cueBall && !cueBall.pocketed) {
    ctx.save();
    ctx.translate(cueBall.x + 1, cueBall.y + 1);
    ctx.rotate(-0.14);
    ctx.scale(0.86, 0.86);
    ctx.globalAlpha = 0.44;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Palm + five fingers open-hand drag silhouette
    ctx.beginPath();
    // Wrist base -> thumb -> index -> middle -> ring -> pinky -> palm right
    ctx.moveTo(-4.5, 9.5);
    ctx.lineTo(-5.5, 4.5);
    ctx.quadraticCurveTo(-8.8, 1.5, -9.2, -0.8);
    ctx.quadraticCurveTo(-9.5, -2.5, -7.8, -2.6);
    ctx.quadraticCurveTo(-6.3, -2.6, -5.2, -0.4);
    // Index finger
    ctx.lineTo(-5.2, -7.8);
    ctx.quadraticCurveTo(-5.2, -9.6, -3.7, -9.6);
    ctx.quadraticCurveTo(-2.3, -9.6, -2.3, -7.8);
    ctx.lineTo(-2.3, -2.6);
    // Middle finger
    ctx.lineTo(-1.8, -9.4);
    ctx.quadraticCurveTo(-1.8, -11.3, -0.2, -11.3);
    ctx.quadraticCurveTo(1.3, -11.3, 1.3, -9.4);
    ctx.lineTo(1.3, -2.4);
    // Ring finger
    ctx.lineTo(1.8, -8.3);
    ctx.quadraticCurveTo(1.8, -10.1, 3.3, -10.1);
    ctx.quadraticCurveTo(4.7, -10.1, 4.7, -8.3);
    ctx.lineTo(4.7, -1.6);
    // Pinky finger
    ctx.lineTo(5.1, -5.8);
    ctx.quadraticCurveTo(5.1, -7.4, 6.5, -7.4);
    ctx.quadraticCurveTo(7.8, -7.4, 7.8, -5.8);
    ctx.lineTo(7.6, 3.2);
    ctx.quadraticCurveTo(7.3, 7.5, 4.2, 9.5);
    ctx.closePath();

    ctx.fillStyle = state.ballInHandValid
      ? 'rgba(255, 255, 255, 0.95)'
      : 'rgba(254, 202, 202, 0.95)';
    ctx.strokeStyle = state.ballInHandValid
      ? 'rgba(17, 24, 39, 0.85)'
      : 'rgba(185, 28, 28, 0.92)';
    ctx.lineWidth = 1.75;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  return { scale, offsetX, offsetY };
}
