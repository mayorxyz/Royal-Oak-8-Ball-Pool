/**
 * ============================================================================
 * IN-GAME & PREVIEW CUE RENDERER (`src/render/cue.ts`)
 * ============================================================================
 * Draws the equipped cue stick in gameplay (`drawCueStick`) with world-locked
 * 3D cylindrical shading, metallic collar glints, and shop previews (`drawCueSideProfile`).
 *
 * Related cue files:
 *   - Cue definitions & material specs: `src/data/cues/`
 *   - Cue sprite baking:                `src/render/cueSprites.ts`
 */

import { BALL_RADIUS } from '../engine/constants';
import { Ball } from '../engine/types';
import { getCueTexture, type CueSkin } from '../data/cues';
import {
  CUE_SEGMENT_BOUNDS,
  CUE_SPRITE_BUTT_X,
  CUE_SPRITE_HEIGHT,
  CUE_SPRITE_TIP_X,
  CUE_SPRITE_WIDTH,
  getCueSprite,
} from './cueSprites';
import type { RenderQuality } from './renderUtils';

/**
 * Overhead parlor light direction (from surface toward fixed top-left lamp).
 * Matches the ball lighting & table shadow convention.
 */
const WORLD_LIGHT_X = -0.52;
const WORLD_LIGHT_Y = -0.52;
const WORLD_LIGHT_Z = 0.67764; // normalized: 0.52^2 + 0.52^2 + 0.67764^2 ~= 1.0

export interface CueLightingProfile {
  /** Local-X component of light (+1 = light shines from tip toward butt, -1 = butt toward tip) */
  localLightX: number;
  /** Local-Y cross-section component of light (-1 = sprite top faces light, +1 = sprite bottom faces light) */
  localLightY: number;
  /** Overhead Z component */
  localLightZ: number;
  /** Normalized transverse coordinate t in [-1, 1] where primary specular band centers */
  specularT: number;
  /** Normalized transverse coordinate t in [-1, 1] for secondary cool rim catch-light */
  rimLightT: number;
  /** Darkness alpha at sprite top (t = -1) */
  topShadowAlpha: number;
  /** Darkness alpha at sprite bottom (t = +1) */
  bottomShadowAlpha: number;
  /** Illumination boost alpha at lit side */
  litLiftAlpha: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Projects the table's fixed top-left world light into cue-local coordinates
 * so cylindrical diffuse, terminator darkening, rim highlight, and specular streaks
 * stay locked to the room lighting regardless of aim angle.
 */
export function computeCueLightingProfile(angle: number): CueLightingProfile {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);

  // Cue +X axis = (ca, sa), cue +Y cross-section axis = (-sa, ca)
  const localLightX = ca * WORLD_LIGHT_X + sa * WORLD_LIGHT_Y;
  const localLightY = -sa * WORLD_LIGHT_X + ca * WORLD_LIGHT_Y;
  const localLightZ = WORLD_LIGHT_Z;

  // Half-vector H = normalize(L + V) with overhead orthographic camera V = (0, 0, 1)
  const hz = localLightZ + 1;
  const hLen = Math.hypot(localLightX, localLightY, hz) || 1;
  const halfY = localLightY / hLen;

  // Map surface point t = n_y matching H_y (exaggerated slightly toward visible cylinder arc)
  const specularT = clamp(halfY * 1.45, -0.74, 0.74);
  const rimLightT = localLightY <= 0 ? 0.92 : -0.92;

  // Cylinder diffuse N·L at top edge (N=(0,-1,0)) and bottom edge (N=(0,+1,0))
  const topNdotL = -localLightY;
  const bottomNdotL = localLightY;

  const topShadowAlpha = clamp(0.28 - topNdotL * 0.48, 0.05, 0.68);
  const bottomShadowAlpha = clamp(0.28 - bottomNdotL * 0.48, 0.05, 0.68);
  const litLiftAlpha = clamp(0.08 + Math.abs(localLightY) * 0.14, 0.06, 0.22);

  return {
    localLightX,
    localLightY,
    localLightZ,
    specularT,
    rimLightT,
    topShadowAlpha,
    bottomShadowAlpha,
    litLiftAlpha,
  };
}

// Fine shaft sub-slices keep cylindrical gradient radius accurate all the way to the 3px tip
const SHADING_SLICES: ReadonlyArray<readonly [number, number, number, number]> = [
  [4, 8, 7.0, 7.0], // butt cap
  CUE_SEGMENT_BOUNDS[0], // 8..110 (7.0 -> 6.5)
  CUE_SEGMENT_BOUNDS[1], // 110..170 (6.5 -> 6.0)
  CUE_SEGMENT_BOUNDS[2], // 170..200 (6.0 -> 5.4)
  [200, 248, 5.4, 4.64],
  [248, 296, 4.64, 3.87],
  [296, 345, 3.87, 3.1],
  [345, 348.2, 3.1, 3.1], // ferrule
];

function drawWorldLitCueOverlay(
  ctx: CanvasRenderingContext2D,
  skin: CueSkin,
  angle: number
): void {
  const tex = getCueTexture(skin.id);
  const light = computeCueLightingProfile(angle);
  const shade = tex.edgeShade;

  // Unit diffuse/terminator gradient spanning [-1, 1] scaled per tapered slice via CTM
  const diffGrad = ctx.createLinearGradient(0, -1, 0, 1);
  const litT = clamp(light.specularT * 0.85, -0.68, 0.68);
  const litStop = (litT + 1) * 0.5;
  const midLow = Math.max(0.06, litStop - 0.18);
  const midHigh = Math.min(0.94, litStop + 0.18);

  diffGrad.addColorStop(0, `rgba(0, 0, 0, ${(light.topShadowAlpha * shade * 1.15).toFixed(3)})`);
  if (midLow > 0.08) {
    diffGrad.addColorStop(midLow, 'rgba(0, 0, 0, 0.02)');
  }
  diffGrad.addColorStop(litStop, `rgba(255, 255, 255, ${(light.litLiftAlpha * (0.65 + tex.gloss * 0.45)).toFixed(3)})`);
  if (midHigh < 0.92) {
    diffGrad.addColorStop(midHigh, 'rgba(0, 0, 0, 0.04)');
  }
  diffGrad.addColorStop(1, `rgba(0, 0, 0, ${(light.bottomShadowAlpha * shade * 1.15).toFixed(3)})`);

  // Specular + clearcoat streak + cool bottom-edge felt bounce rim
  const segSpec = skin.segments?.[0]?.specular ?? 0.5;
  const specIntensity = Math.min(1, tex.gloss * (0.45 + segSpec * 0.85) * 1.25);
  const bandRadius = Math.max(0.14, tex.glossWidth * 0.95);
  const specCenter = (light.specularT + 1) * 0.5;
  const s0 = clamp(specCenter - bandRadius, 0.02, 0.95);
  const s1 = clamp(specCenter + bandRadius, s0 + 0.02, 0.98);

  let specGrad: CanvasGradient | null = null;
  if (specIntensity > 0.03) {
    specGrad = ctx.createLinearGradient(0, -1, 0, 1);
    const rimPos = (light.rimLightT + 1) * 0.5;
    if (rimPos < 0.2 && tex.clearcoat) {
      specGrad.addColorStop(0.02, 'rgba(190, 220, 255, 0.16)');
    }
    specGrad.addColorStop(s0, 'rgba(255, 255, 255, 0)');
    specGrad.addColorStop(specCenter, `rgba(255, 255, 255, ${(0.56 * specIntensity).toFixed(3)})`);
    specGrad.addColorStop(s1, 'rgba(255, 255, 255, 0)');
    if (rimPos > 0.8 && tex.clearcoat) {
      specGrad.addColorStop(0.98, 'rgba(190, 220, 255, 0.16)');
    }
  }

  for (let i = 0; i < SHADING_SLICES.length; i++) {
    const [x0, x1, h0, h1] = SHADING_SLICES[i];
    const hMid = (h0 + h1) * 0.5;
    // Slight segment-specific gloss scaling (wrap satin vs polished forearm/butt/ferrule)
    const sliceSpecWeight = i === 2 ? 0.42 : i === 7 ? 0.55 : 1.0;

    ctx.save();
    ctx.beginPath();
    if (i === 0) {
      ctx.roundRect(x0, -h0, x1 - x0 + 0.2, h0 * 2, [2.2, 0, 0, 2.2]);
    } else {
      ctx.moveTo(x0 - 0.15, -h0);
      ctx.lineTo(x1 + 0.15, -h1);
      ctx.lineTo(x1 + 0.15, h1);
      ctx.lineTo(x0 - 0.15, h0);
      ctx.closePath();
    }
    ctx.clip();
    ctx.scale(1, hMid);

    ctx.fillStyle = diffGrad;
    ctx.fillRect(x0 - 0.2, -1.06, x1 - x0 + 0.4, 2.12);

    if (specGrad && sliceSpecWeight > 0.05) {
      ctx.globalAlpha = sliceSpecWeight;
      ctx.fillStyle = specGrad;
      ctx.fillRect(x0 - 0.2, -1.06, x1 - x0 + 0.4, 2.12);
    }
    ctx.restore();
  }

  // World-lit metallic joint collar glints (steel / brass collars at x = 109, 198.6, plus ring 167)
  if (tex.jointRing !== 'none') {
    const collars: Array<[number, number, number]> = [
      [109, 2.8, 6.5],
      [198.6, 2.8, 5.4],
    ];
    for (const [cx, cw, ch] of collars) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx, -ch, cw, ch * 2);
      ctx.clip();
      ctx.scale(1, ch);
      const metalGrad = ctx.createLinearGradient(0, -1, 0, 1);
      const glintStop = clamp((light.specularT + 1) * 0.5, 0.14, 0.86);
      const darkStop = clamp(1 - glintStop, 0.1, 0.9);
      const baseShadow = tex.jointRing === 'brass' ? 'rgba(62, 42, 8, 0.52)' : 'rgba(22, 30, 44, 0.48)';
      const glintColor = tex.jointRing === 'brass' ? 'rgba(255, 245, 196, 0.88)' : 'rgba(255, 255, 255, 0.92)';

      if (glintStop < darkStop) {
        metalGrad.addColorStop(Math.max(0.02, glintStop - 0.16), 'rgba(255, 255, 255, 0.08)');
        metalGrad.addColorStop(glintStop, glintColor);
        metalGrad.addColorStop(Math.min(0.95, darkStop), baseShadow);
      } else {
        metalGrad.addColorStop(Math.max(0.05, darkStop), baseShadow);
        metalGrad.addColorStop(glintStop, glintColor);
        metalGrad.addColorStop(Math.min(0.98, glintStop + 0.16), 'rgba(255, 255, 255, 0.08)');
      }
      ctx.fillStyle = metalGrad;
      ctx.fillRect(cx, -1.02, cw, 2.04);
      ctx.restore();
    }
  }

  // World-lit domed leather & chalked tip (x = 348.2..352.2)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(348.2, -3.05);
  ctx.lineTo(350.6, -2.95);
  ctx.quadraticCurveTo(352.3, -2.7, 352.2, 0);
  ctx.quadraticCurveTo(352.3, 2.7, 350.6, 2.95);
  ctx.lineTo(348.2, 3.05);
  ctx.closePath();
  ctx.clip();

  const tipHighlightX = 350.0 + light.localLightX * 1.1;
  const tipHighlightY = light.localLightY * 1.5;
  const tipGrad = ctx.createRadialGradient(
    tipHighlightX,
    tipHighlightY,
    0.2,
    350.0,
    0,
    3.6
  );
  tipGrad.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
  tipGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  tipGrad.addColorStop(1, 'rgba(0, 0, 0, 0.44)');
  ctx.fillStyle = tipGrad;
  ctx.fillRect(348, -3.5, 5, 7);
  ctx.restore();
}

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
  const sprite = getCueSprite(skin, dpr, 'high', true);
  const aspect = CUE_SPRITE_WIDTH / CUE_SPRITE_HEIGHT;
  let drawW = width;
  let drawH = drawW / aspect;
  if (drawH > height) {
    drawH = height;
    drawW = drawH * aspect;
  }
  const dx = x + (width - drawW) * 0.5;
  const dy = y + (height - drawH) * 0.5;

  // Soft studio contact shadow underneath the side profile
  const s = drawW / CUE_SPRITE_WIDTH;
  const midY = dy + drawH * 0.5;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.11)';
  ctx.beginPath();
  ctx.moveTo(dx + 6 * s, midY + 7.2 * s);
  ctx.lineTo(dx + 352 * s, midY + 3.4 * s);
  ctx.lineTo(dx + 352 * s, midY + 5.6 * s);
  ctx.lineTo(dx + 6 * s, midY + 10.6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.drawImage(sprite, dx, dy, drawW, drawH);
}

function drawPerspectiveCueShadow(
  ctx: CanvasRenderingContext2D,
  cueBall: Ball,
  angle: number,
  offset: number,
  cueLength: number,
  scaleRatio: number,
  pullBackRatio: number,
  quality: RenderQuality
): void {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const px = -sa;
  const py = ca;

  const tipRadius = 3.1 * scaleRatio;
  const buttRadius = 7.0 * scaleRatio;

  const tipCenterX = cueBall.x - ca * offset;
  const tipCenterY = cueBall.y - sa * offset;
  const buttCenterX = cueBall.x - ca * (offset + cueLength);
  const buttCenterY = cueBall.y - sa * (offset + cueLength);

  if (quality === 'high') {
    // Cue inclines slightly upward from bridge/tip toward the butt end:
    // shadow stays close to felt under tip and spreads further bottom-right toward butt.
    const lift = pullBackRatio * 1.4;
    const tipOffX = 2.6 + lift * 0.7;
    const tipOffY = 3.6 + lift;
    const buttOffX = 7.6 + lift * 1.3;
    const buttOffY = 10.8 + lift * 1.8;

    const drawTaper = (
      oxTip: number,
      oyTip: number,
      oxButt: number,
      oyButt: number,
      padTip: number,
      padButt: number,
      alpha: number
    ) => {
      const tx = tipCenterX + oxTip;
      const ty = tipCenterY + oyTip;
      const bx = buttCenterX + oxButt;
      const by = buttCenterY + oyButt;
      const ht = tipRadius + padTip;
      const hb = buttRadius + padButt;

      ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(bx - px * hb, by - py * hb);
      ctx.lineTo(tx - px * ht, ty - py * ht);
      ctx.lineTo(tx + px * ht, ty + py * ht);
      ctx.lineTo(bx + px * hb, by + py * hb);
      ctx.closePath();
      ctx.fill();
    };

    // Soft penumbra (widens toward elevated butt)
    drawTaper(tipOffX + 0.5, tipOffY + 0.7, buttOffX + 1.0, buttOffY + 1.4, 1.4, 3.0, 0.12);
    // Core felt shadow
    drawTaper(tipOffX, tipOffY, buttOffX, buttOffY, 0.3, 0.9, 0.24);
  } else {
    // Medium quality single clean directional shadow
    ctx.save();
    ctx.translate(cueBall.x + 4.5, cueBall.y + 6.5);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-offset - cueLength, -7.2);
    ctx.lineTo(-offset, -3.2);
    ctx.lineTo(-offset, 3.2);
    ctx.lineTo(-offset - cueLength, 7.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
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
  dpr?: number,
  quality: RenderQuality = 'high'
): void {
  if (cueBall.pocketed || cueBall.sinking) return;

  const baseGap = BALL_RADIUS + 10;
  const maxPull = 95;
  const offset = baseGap + pullBackRatio * maxPull - strikeAnimOffset * 28;

  const cueLength = 390;
  const activeSpanRatio = (CUE_SPRITE_TIP_X - CUE_SPRITE_BUTT_X) / CUE_SPRITE_WIDTH;
  const drawW = cueLength / activeSpanRatio;
  const drawH = (CUE_SPRITE_HEIGHT / CUE_SPRITE_WIDTH) * drawW;
  const spriteScale = drawW / CUE_SPRITE_WIDTH;

  // Map tip pixel (CUE_SPRITE_TIP_X) to -offset along aim vector
  const tipFromRight = ((CUE_SPRITE_WIDTH - CUE_SPRITE_TIP_X) / CUE_SPRITE_WIDTH) * drawW;
  const spriteX = -offset - drawW + tipFromRight;
  const spriteY = -drawH * 0.5;

  if (quality !== 'low') {
    drawPerspectiveCueShadow(
      ctx,
      cueBall,
      angle,
      offset,
      cueLength,
      spriteScale,
      pullBackRatio,
      quality
    );
  }

  // On High quality, draw the directionally unlit base material sprite, then apply
  // world-light-locked 3D cylindrical shading, metallic joint glints, and tip shading.
  const sprite = getCueSprite(skin, dpr, quality, quality !== 'high');

  ctx.save();
  ctx.translate(cueBall.x, cueBall.y);
  ctx.rotate(angle);
  ctx.drawImage(sprite, spriteX, spriteY, drawW, drawH);

  if (quality === 'high') {
    ctx.translate(spriteX, 0);
    ctx.scale(spriteScale, spriteScale);
    drawWorldLitCueOverlay(ctx, skin, angle);
  }

  ctx.restore();
}
