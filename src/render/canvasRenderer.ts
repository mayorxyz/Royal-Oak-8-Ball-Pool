import {
  BALL_RADIUS,
  HEAD_STRING_X,
  OUTER_HEIGHT,
  OUTER_WIDTH,
  RAIL_THICKNESS,
  TABLE_HEIGHT,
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
  deflectionLength: number;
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
  const pad = 8;
  const availW = Math.max(100, width - pad * 2);
  const availH = Math.max(100, height - pad * 2);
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

  // 2. Pocket calling highlights (when call-pocket rules apply)
  if (state.showPocketCallRings) {
    for (const p of POCKETS) {
      const isCalled = state.calledPocketId === p.id;
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.visualRadius + (isCalled ? 8 : 5), 0, Math.PI * 2);
      if (isCalled) {
        ctx.fillStyle = 'rgba(240, 90, 26, 0.24)';
        ctx.fill();
        ctx.strokeStyle = '#F05A1A';
        ctx.lineWidth = 3.2;
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
      }
      ctx.stroke();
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

  ctx.restore();

  return { scale, offsetX, offsetY };
}
