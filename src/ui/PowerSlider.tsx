import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CUE_SKINS, type CueSkin } from '../data/skins';
import {
  CUE_SPRITE_HEIGHT,
  CUE_SPRITE_TIP_X,
  CUE_SPRITE_WIDTH,
  getCueSprite,
} from '../render/textures';

interface PowerSliderProps {
  disabled?: boolean;
  orientation?: 'vertical' | 'horizontal';
  cueSkin?: CueSkin;
  onPowerChange: (power: number) => void;
  onReleaseShot: (power: number) => void;
}

type MotionPhase = 'idle' | 'pulling' | 'striking' | 'rebounding' | 'canceling';

export const PowerSlider: React.FC<PowerSliderProps> = ({
  disabled,
  orientation = 'vertical',
  cueSkin = CUE_SKINS[0],
  onPowerChange,
  onReleaseShot,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pointer & target tracking
  const startCoordRef = useRef<number>(0);
  const activeRef = useRef<boolean>(false);
  const targetRatioRef = useRef<number>(0);

  // Smooth physics animation state (decoupled from React renders for 60fps+)
  const displayRatioRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const phaseRef = useRef<MotionPhase>('idle');
  const impactFlashRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const [displayPct, setDisplayPct] = useState(0);
  const [active, setActive] = useState(false);
  const [trackSize, setTrackSize] = useState({ width: 36, height: 168 });

  const computeRatio = (clientX: number, clientY: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (orientation === 'horizontal') {
      const usable = Math.max(72, rect.width - 36);
      const delta = Math.max(0, clientX - startCoordRef.current);
      return Math.max(0, Math.min(1, delta / usable));
    }
    const usable = Math.max(60, rect.height - 36);
    const delta = Math.max(0, clientY - startCoordRef.current);
    return Math.max(0, Math.min(1, delta / usable));
  };

  const finishDrag = (cancel: boolean) => {
    if (!activeRef.current) return;
    const finalPower = targetRatioRef.current;
    activeRef.current = false;
    setActive(false);

    if (!cancel && !disabled && finalPower >= 0.06) {
      // Launch forward strike animation
      phaseRef.current = 'striking';
      velocityRef.current = -(4.5 + finalPower * 9.5);
      onPowerChange(0);
      onReleaseShot(finalPower);
    } else {
      // Smoothly ease back to rest
      phaseRef.current = 'canceling';
      targetRatioRef.current = 0;
      onPowerChange(0);
    }
  };

  // Global pointer listeners for reliable drag outside track bounds
  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      if (!activeRef.current) return;
      const r = computeRatio(e.clientX, e.clientY);
      targetRatioRef.current = r;
      setDisplayPct(Math.round(r * 100));
      onPowerChange(r);
    };
    const onWinUp = () => finishDrag(false);
    const onWinCancel = () => finishDrag(true);

    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinCancel);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinCancel);
    };
  });

  // Track size observer
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(28, Math.round(rect.width));
      const h = Math.max(28, Math.round(rect.height));
      setTrackSize((prev) =>
        prev.width === w && prev.height === h ? prev : { width: w, height: h }
      );
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [orientation]);

  // Continuous 60fps canvas renderer + spring/strike physics
  useEffect(() => {
    let mounted = true;
    lastFrameTimeRef.current = performance.now();

    const render = (now: number) => {
      if (!mounted) return;
      if (typeof document !== 'undefined' && document.hidden) {
        lastFrameTimeRef.current = now;
        rafRef.current = requestAnimationFrame(render);
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      // 1. Update smooth cue position based on current motion phase
      const phase = phaseRef.current;
      let current = displayRatioRef.current;

      if (phase === 'pulling') {
        // Silky exponential follow for tactile weight
        const lerpFactor = 1 - Math.exp(-28 * dt);
        current += (targetRatioRef.current - current) * lerpFactor;
      } else if (phase === 'striking') {
        // Accelerate forward into the cue ball
        velocityRef.current -= 42 * dt;
        current += velocityRef.current * dt;
        if (current <= 0) {
          current = 0;
          impactFlashRef.current = 1;
          // Small realistic rebound off the cue ball
          velocityRef.current = Math.min(1.6, Math.abs(velocityRef.current) * 0.14);
          phaseRef.current = 'rebounding';
        }
      } else if (phase === 'rebounding') {
        // Critically damped spring back to resting zero
        const stiffness = 180;
        const damping = 22;
        const force = -stiffness * current - damping * velocityRef.current;
        velocityRef.current += force * dt;
        current += velocityRef.current * dt;
        if (Math.abs(current) < 0.002 && Math.abs(velocityRef.current) < 0.01) {
          current = 0;
          velocityRef.current = 0;
          targetRatioRef.current = 0;
          phaseRef.current = 'idle';
          setDisplayPct(0);
        }
      } else if (phase === 'canceling') {
        const lerpFactor = 1 - Math.exp(-18 * dt);
        current += (0 - current) * lerpFactor;
        if (current < 0.002) {
          current = 0;
          phaseRef.current = 'idle';
          setDisplayPct(0);
        }
      }

      displayRatioRef.current = current;
      if (impactFlashRef.current > 0) {
        impactFlashRef.current = Math.max(0, impactFlashRef.current - dt * 5.5);
      }

      // 2. Render realistic billiards track & cue
      const canvas = canvasRef.current;
      const { width: w, height: h } = trackSize;
      if (canvas && w > 0 && h > 0) {
        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
        const targetW = Math.round(w * dpr);
        const targetH = Math.round(h * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          const sprite = getCueSprite(cueSkin, dpr, 'high', true);
          const isHoriz = orientation === 'horizontal';

          // Recessed slate/baize channel background
          const bg = isHoriz
            ? ctx.createLinearGradient(0, 0, 0, h)
            : ctx.createLinearGradient(0, 0, w, 0);
          bg.addColorStop(0, '#0D131A');
          bg.addColorStop(0.22, '#16222F');
          bg.addColorStop(0.5, '#1B2A38');
          bg.addColorStop(0.78, '#16222F');
          bg.addColorStop(1, '#0D131A');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Subtle center rail groove
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (isHoriz) {
            ctx.moveTo(0, h * 0.5);
            ctx.lineTo(w, h * 0.5);
          } else {
            ctx.moveTo(w * 0.5, 0);
            ctx.lineTo(w * 0.5, h);
          }
          ctx.stroke();

          if (isHoriz) {
            const restX = 14;
            const maxTravel = Math.max(36, w - restX - 18);
            const tipX = restX + current * maxTravel;
            const cy = h * 0.5;

            // Warm power tension glow behind retreating tip
            if (current > 0.004) {
              const pGrad = ctx.createLinearGradient(restX, 0, tipX, 0);
              pGrad.addColorStop(0, 'rgba(240, 90, 26, 0.16)');
              pGrad.addColorStop(0.6, 'rgba(240, 90, 26, 0.55)');
              pGrad.addColorStop(1, 'rgba(255, 200, 65, 0.92)');
              ctx.fillStyle = pGrad;
              ctx.beginPath();
              ctx.roundRect(4, 4, Math.max(4, tipX - 4), h - 8, 6);
              ctx.fill();
            }

            // Brass precision inlays
            for (let i = 1; i <= 5; i++) {
              const tx = restX + (maxTravel * i) / 5;
              ctx.strokeStyle = i === 5 ? 'rgba(245, 190, 80, 0.45)' : 'rgba(255, 255, 255, 0.14)';
              ctx.lineWidth = i === 5 ? 1.5 : 1;
              ctx.beginPath();
              ctx.moveTo(tx, 3.5);
              ctx.lineTo(tx, 7.5);
              ctx.moveTo(tx, h - 7.5);
              ctx.lineTo(tx, h - 3.5);
              ctx.stroke();
            }

            // Strike impact flash
            if (impactFlashRef.current > 0) {
              const flashGrad = ctx.createRadialGradient(11, cy, 1, 11, cy, 18);
              flashGrad.addColorStop(0, `rgba(255, 245, 210, ${impactFlashRef.current * 0.85})`);
              flashGrad.addColorStop(1, 'rgba(255, 180, 60, 0)');
              ctx.fillStyle = flashGrad;
              ctx.beginPath();
              ctx.arc(11, cy, 18, 0, Math.PI * 2);
              ctx.fill();
            }

            // Realistic phenolic cue ball with specular highlight
            const ballR = 8.5;
            const ballX = 4.5;
            const ballGrad = ctx.createRadialGradient(ballX - 1.5, cy - 2.5, 1, ballX, cy, ballR);
            ballGrad.addColorStop(0, '#FFFFFF');
            ballGrad.addColorStop(0.55, '#F2EFE6');
            ballGrad.addColorStop(0.85, '#CFC8B8');
            ballGrad.addColorStop(1, '#8C8476');
            ctx.fillStyle = ballGrad;
            ctx.beginPath();
            ctx.arc(ballX, cy, ballR, -Math.PI * 0.55, Math.PI * 0.55);
            ctx.fill();

            // Specular glossy dot
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.beginPath();
            ctx.arc(ballX + 1.5, cy - 3, 1.5, 0, Math.PI * 2);
            ctx.fill();

            // Draw cue stick
            const drawH = Math.min(34, h * 0.88);
            const drawW = Math.max(w * 0.92, 210);
            const scaleX = drawW / CUE_SPRITE_WIDTH;
            const tipOffsetX = CUE_SPRITE_TIP_X * scaleX;

            ctx.save();
            ctx.translate(tipX, cy);
            ctx.scale(-1, 1);
            ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
            ctx.shadowBlur = 4;
            ctx.shadowOffsetY = 2;
            ctx.drawImage(sprite, -tipOffsetX, -drawH * 0.5, drawW, drawH);
            ctx.restore();

            // Knurled grip notch
            ctx.fillStyle = activeRef.current
              ? 'rgba(255, 255, 255, 0.95)'
              : 'rgba(255, 255, 255, 0.45)';
            ctx.beginPath();
            ctx.roundRect(tipX + 4, cy - 7, 2, 14, 1);
            ctx.fill();
          } else {
            const restY = 14;
            const maxTravel = Math.max(36, h - restY - 18);
            const tipY = restY + current * maxTravel;
            const cx = w * 0.5;

            // Warm power tension glow
            if (current > 0.004) {
              const pGrad = ctx.createLinearGradient(0, restY, 0, tipY);
              pGrad.addColorStop(0, 'rgba(240, 90, 26, 0.18)');
              pGrad.addColorStop(0.6, 'rgba(240, 90, 26, 0.6)');
              pGrad.addColorStop(1, 'rgba(255, 200, 65, 0.92)');
              ctx.fillStyle = pGrad;
              ctx.beginPath();
              ctx.roundRect(3.5, 4, w - 7, Math.max(4, tipY - 4), 6);
              ctx.fill();
            }

            // Brass precision inlays
            for (let i = 1; i <= 5; i++) {
              const ty = restY + (maxTravel * i) / 5;
              ctx.strokeStyle = i === 5 ? 'rgba(245, 190, 80, 0.45)' : 'rgba(255, 255, 255, 0.14)';
              ctx.lineWidth = i === 5 ? 1.5 : 1;
              ctx.beginPath();
              ctx.moveTo(3, ty);
              ctx.lineTo(7, ty);
              ctx.moveTo(w - 7, ty);
              ctx.lineTo(w - 3, ty);
              ctx.stroke();
            }

            // Strike impact flash
            if (impactFlashRef.current > 0) {
              const flashGrad = ctx.createRadialGradient(cx, 11, 1, cx, 11, 18);
              flashGrad.addColorStop(0, `rgba(255, 245, 210, ${impactFlashRef.current * 0.85})`);
              flashGrad.addColorStop(1, 'rgba(255, 180, 60, 0)');
              ctx.fillStyle = flashGrad;
              ctx.beginPath();
              ctx.arc(cx, 11, 18, 0, Math.PI * 2);
              ctx.fill();
            }

            // Realistic phenolic cue ball with specular highlight
            const ballR = 8.5;
            const ballY = 4.5;
            const ballGrad = ctx.createRadialGradient(cx - 2.5, ballY - 1.5, 1, cx, ballY, ballR);
            ballGrad.addColorStop(0, '#FFFFFF');
            ballGrad.addColorStop(0.55, '#F2EFE6');
            ballGrad.addColorStop(0.85, '#CFC8B8');
            ballGrad.addColorStop(1, '#8C8476');
            ctx.fillStyle = ballGrad;
            ctx.beginPath();
            ctx.arc(cx, ballY, ballR, 0, Math.PI);
            ctx.fill();

            // Specular glossy dot
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.beginPath();
            ctx.arc(cx - 2.5, ballY + 2, 1.5, 0, Math.PI * 2);
            ctx.fill();

            // Draw cue stick
            const drawH = Math.min(36, w * 1.08);
            const drawW = Math.max(h * 0.92, (drawH / CUE_SPRITE_HEIGHT) * CUE_SPRITE_WIDTH * 0.62);
            const scaleX = drawW / CUE_SPRITE_WIDTH;
            const tipOffsetX = CUE_SPRITE_TIP_X * scaleX;

            ctx.save();
            ctx.translate(cx, tipY);
            ctx.rotate(-Math.PI / 2);
            ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
            ctx.shadowBlur = 4;
            ctx.shadowOffsetX = -2;
            ctx.drawImage(sprite, -tipOffsetX, -drawH * 0.5, drawW, drawH);
            ctx.restore();

            // Knurled grip notch
            ctx.fillStyle = activeRef.current
              ? 'rgba(255, 255, 255, 0.95)'
              : 'rgba(255, 255, 255, 0.48)';
            ctx.beginPath();
            ctx.roundRect(cx - 7, tipY + 4, 14, 2, 1);
            ctx.fill();
          }

          // Inner recessed bezel shadow
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
          ctx.lineWidth = 2;
          ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
        }
      }

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      mounted = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [trackSize, orientation, cueSkin]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback window listeners handle release
    }
    const rect = e.currentTarget.getBoundingClientRect();
    startCoordRef.current =
      orientation === 'horizontal'
        ? Math.min(e.clientX, rect.left + 22)
        : Math.min(e.clientY, rect.top + 20);

    activeRef.current = true;
    phaseRef.current = 'pulling';
    velocityRef.current = 0;
    setActive(true);

    const r = computeRatio(e.clientX, e.clientY);
    targetRatioRef.current = r;
    setDisplayPct(Math.round(r * 100));
    onPowerChange(r);
  };

  const isCancelZone = active && displayPct < 6;

  if (orientation === 'horizontal') {
    return (
      <div className="w-full flex items-center gap-2 select-none touch-none-canvas">
        <span
          className={`w-12 shrink-0 text-[11px] font-num font-bold tracking-tight text-center leading-none ${
            isCancelZone ? 'text-[#FB923C]' : 'text-white/85'
          }`}
        >
          {active ? (isCancelZone ? 'Cancel' : `${displayPct}%`) : 'Power'}
        </span>

        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={(e) => {
            e.stopPropagation();
            if (!activeRef.current || disabled) return;
            const r = computeRatio(e.clientX, e.clientY);
            targetRatioRef.current = r;
            setDisplayPct(Math.round(r * 100));
            onPowerChange(r);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            finishDrag(false);
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            finishDrag(true);
          }}
          className={`relative flex-1 h-10 rounded-[13px] border-[1.5px] overflow-hidden transition-all duration-150 touch-none-canvas shadow-[inset_0_2px_5px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.18)] ${
            disabled
              ? 'border-white/12 opacity-45 cursor-not-allowed'
              : active
              ? 'border-[#E09F3E] ring-2 ring-[#F05A1A]/25 cursor-ew-resize'
              : 'border-[#4A2E1B] hover:border-[#8C583A] cursor-ew-resize'
          }`}
        >
          <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />

          {!active && (
            <div className="absolute inset-0 flex items-center justify-end pr-3 pointer-events-none">
              <span className="px-2 py-0.5 rounded-full bg-black/55 border border-white/10 text-[10px] font-medium tracking-wide text-white/85">
                Pull right
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-11 flex-1 min-h-[108px] max-h-[290px] flex flex-col items-center gap-1 select-none py-0.5 touch-none-canvas">
      <span
        className={`text-[10px] font-num font-bold tracking-tight shrink-0 leading-none ${
          isCancelZone ? 'text-[#FB923C]' : 'text-white/85'
        }`}
      >
        {active ? (isCancelZone ? 'Cancel' : `${displayPct}%`) : 'Power'}
      </span>

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={(e) => {
          e.stopPropagation();
          if (!activeRef.current || disabled) return;
          const r = computeRatio(e.clientX, e.clientY);
          targetRatioRef.current = r;
          setDisplayPct(Math.round(r * 100));
          onPowerChange(r);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          finishDrag(false);
        }}
        onPointerCancel={(e) => {
          e.stopPropagation();
          finishDrag(true);
        }}
        aria-label="Shot power slider"
        className={`relative w-11 min-w-[44px] flex-1 min-h-[90px] rounded-[13px] border-[1.5px] overflow-hidden transition-all duration-150 touch-none-canvas shadow-[inset_0_2px_5px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.18)] ${
          disabled
            ? 'border-white/12 opacity-45 cursor-not-allowed'
            : active
            ? 'border-[#E09F3E] ring-2 ring-[#F05A1A]/25 cursor-ns-resize'
            : 'border-[#4A2E1B] hover:border-[#8C583A] cursor-ns-resize'
        }`}
      >
        <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />
      </div>
    </div>
  );
};