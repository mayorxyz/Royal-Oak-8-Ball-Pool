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

export const PowerSlider: React.FC<PowerSliderProps> = ({
  disabled,
  orientation = 'vertical',
  cueSkin = CUE_SKINS[0],
  onPowerChange,
  onReleaseShot,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startCoordRef = useRef<number>(0);
  const activeRef = useRef<boolean>(false);
  const pullRatioRef = useRef<number>(0);
  const [pullRatio, setPullRatio] = useState(0);
  const [active, setActive] = useState(false);
  const [trackSize, setTrackSize] = useState({ width: 40, height: 180 });

  const computeRatio = (clientX: number, clientY: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (orientation === 'horizontal') {
      const usable = Math.max(80, rect.width - 42);
      const delta = Math.max(0, clientX - startCoordRef.current);
      return Math.max(0, Math.min(1, delta / usable));
    }
    const usable = Math.max(64, rect.height - 42);
    const delta = Math.max(0, clientY - startCoordRef.current);
    return Math.max(0, Math.min(1, delta / usable));
  };

  const finishDrag = (cancel: boolean) => {
    if (!activeRef.current) return;
    const finalPower = pullRatioRef.current;
    activeRef.current = false;
    pullRatioRef.current = 0;
    setActive(false);
    setPullRatio(0);
    onPowerChange(0);
    if (!cancel && !disabled && finalPower >= 0.06) {
      onReleaseShot(finalPower);
    }
  };

  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      if (!activeRef.current) return;
      const r = computeRatio(e.clientX, e.clientY);
      pullRatioRef.current = r;
      setPullRatio(r);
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

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(32, Math.round(rect.width));
      const h = Math.max(32, Math.round(rect.height));
      setTrackSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [orientation]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { width: w, height: h } = trackSize;
    if (w <= 0 || h <= 0) return;

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const sprite = getCueSprite(cueSkin, dpr, 'high', true);

    if (orientation === 'horizontal') {
      // Recessed dark slate channel so all cue skins & power glow read sharply
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#121822');
      bg.addColorStop(0.5, '#1B2433');
      bg.addColorStop(1, '#10151E');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const restX = 16;
      const maxTravel = Math.max(40, w - restX - 24);
      const tipX = restX + pullRatio * maxTravel;
      const cy = h * 0.5;

      // Subtle charge meter bar opening behind the retreating cue tip
      if (pullRatio > 0.005) {
        const powerGrad = ctx.createLinearGradient(restX, 0, tipX, 0);
        powerGrad.addColorStop(0, 'rgba(240, 90, 26, 0.25)');
        powerGrad.addColorStop(0.65, 'rgba(240, 90, 26, 0.72)');
        powerGrad.addColorStop(1, 'rgba(255, 194, 26, 0.95)');
        ctx.fillStyle = powerGrad;
        ctx.beginPath();
        ctx.roundRect(6, 5, Math.max(4, tipX - 6), h - 10, 8);
        ctx.fill();
      }

      // Scale tick marks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const tx = restX + (maxTravel * i) / 5;
        ctx.beginPath();
        ctx.moveTo(tx, 5);
        ctx.lineTo(tx, 10);
        ctx.moveTo(tx, h - 10);
        ctx.lineTo(tx, h - 5);
        ctx.stroke();
      }

      // Miniature cue-ball contact edge on the left
      const ballGrad = ctx.createRadialGradient(4, cy - 2, 1, 5, cy, 10);
      ballGrad.addColorStop(0, '#FFFFFF');
      ballGrad.addColorStop(0.7, '#E6E1D5');
      ballGrad.addColorStop(1, '#9E978B');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(5, cy, 9.5, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.fill();

      // Draw equipped cue stick horizontally with tip pointing LEFT toward contact ball
      const drawH = Math.min(42, h * 0.94);
      const drawW = Math.max(w * 0.92, 230);
      const scaleX = drawW / CUE_SPRITE_WIDTH;
      const tipOffsetX = CUE_SPRITE_TIP_X * scaleX;

      ctx.save();
      ctx.translate(tipX, cy);
      ctx.scale(-1, 1);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      ctx.drawImage(sprite, -tipOffsetX, -drawH * 0.5, drawW, drawH);
      ctx.restore();

      // Subtle grip notch on cue tip zone
      ctx.fillStyle = active ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.roundRect(tipX + 4, cy - 9, 2.5, 18, 1.5);
      ctx.fill();
      return;
    }

    // Vertical track background
    const bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, '#121822');
    bg.addColorStop(0.5, '#1B2433');
    bg.addColorStop(1, '#10151E');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const restY = 16;
    const maxTravel = Math.max(40, h - restY - 22);
    const tipY = restY + pullRatio * maxTravel;
    const cx = w * 0.5;

    // Power meter fill glowing above retreating cue tip
    if (pullRatio > 0.005) {
      const powerGrad = ctx.createLinearGradient(0, restY, 0, tipY);
      powerGrad.addColorStop(0, 'rgba(240, 90, 26, 0.28)');
      powerGrad.addColorStop(0.65, 'rgba(240, 90, 26, 0.78)');
      powerGrad.addColorStop(1, 'rgba(255, 194, 26, 0.95)');
      ctx.fillStyle = powerGrad;
      ctx.beginPath();
      ctx.roundRect(4, 6, w - 8, Math.max(4, tipY - 6), 8);
      ctx.fill();
    }

    // Precision tick marks along edges
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i++) {
      const ty = restY + (maxTravel * i) / 5;
      ctx.beginPath();
      ctx.moveTo(4, ty);
      ctx.lineTo(8.5, ty);
      ctx.moveTo(w - 8.5, ty);
      ctx.lineTo(w - 4, ty);
      ctx.stroke();
    }

    // Miniature cue ball strike cap at top of track
    const ballGrad = ctx.createRadialGradient(cx - 2, 4, 1, cx, 5, 10);
    ballGrad.addColorStop(0, '#FFFFFF');
    ballGrad.addColorStop(0.72, '#E6E1D5');
    ballGrad.addColorStop(1, '#9E978B');
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(cx, 5, 9.5, 0, Math.PI);
    ctx.fill();

    // Draw equipped cue stick vertically with tip pointing UP toward top contact ball
    const drawH = Math.min(44, w * 1.15);
    const drawW = Math.max(h * 0.92, (drawH / CUE_SPRITE_HEIGHT) * CUE_SPRITE_WIDTH * 0.62);
    const scaleX = drawW / CUE_SPRITE_WIDTH;
    const tipOffsetX = CUE_SPRITE_TIP_X * scaleX;

    ctx.save();
    ctx.translate(cx, tipY);
    ctx.rotate(-Math.PI / 2);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = -2;
    ctx.drawImage(sprite, -tipOffsetX, -drawH * 0.5, drawW, drawH);
    ctx.restore();

    // Crisp pull grip indicator near cue tip
    ctx.fillStyle = active ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.roundRect(cx - 9, tipY + 4, 18, 2.5, 1.5);
    ctx.fill();
  }, [trackSize, pullRatio, active, orientation, cueSkin]);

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
        ? Math.min(e.clientX, rect.left + 26)
        : Math.min(e.clientY, rect.top + 24);
    activeRef.current = true;
    setActive(true);
    const r = computeRatio(e.clientX, e.clientY);
    pullRatioRef.current = r;
    setPullRatio(r);
    onPowerChange(r);
  };

  const pct = Math.round(pullRatio * 100);
  const isCancelZone = active && pullRatio < 0.06;

  if (orientation === 'horizontal') {
    return (
      <div className="w-full flex items-center gap-2.5 select-none touch-none-canvas">
        <span className="w-14 shrink-0 text-[12px] font-num font-semibold text-[#111111] text-center leading-none">
          {active ? (isCancelZone ? 'Cancel' : `${pct}%`) : 'Power'}
        </span>

        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={(e) => {
            e.stopPropagation();
            if (!activeRef.current || disabled) return;
            const r = computeRatio(e.clientX, e.clientY);
            pullRatioRef.current = r;
            setPullRatio(r);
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
          className={`relative flex-1 h-12 rounded-[16px] border overflow-hidden transition-colors touch-none-canvas shadow-soft ${
            disabled
              ? 'border-[#ECECEE] opacity-45 cursor-not-allowed'
              : 'border-[#2B3445] hover:border-[#F05A1A] cursor-ew-resize'
          }`}
        >
          <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />

          {!active && (
            <div className="absolute inset-0 flex items-center justify-end pr-3.5 pointer-events-none">
              <span className="px-2 py-0.5 rounded-full bg-black/50 text-[11px] font-medium text-white/85">
                Pull cue right
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-11 flex flex-col items-center gap-1 select-none py-0.5 touch-none-canvas">
      <span className="text-[11px] font-num font-semibold text-[#111111] shrink-0 leading-none">
        {active ? (isCancelZone ? 'Cancel' : `${pct}%`) : 'Power'}
      </span>

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={(e) => {
          e.stopPropagation();
          if (!activeRef.current || disabled) return;
          const r = computeRatio(e.clientX, e.clientY);
          pullRatioRef.current = r;
          setPullRatio(r);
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
        className={`relative w-10 flex-1 min-h-[110px] rounded-[16px] border overflow-hidden transition-colors touch-none-canvas shadow-soft ${
          disabled
            ? 'border-[#ECECEE] opacity-45 cursor-not-allowed'
            : 'border-[#2B3445] hover:border-[#F05A1A] cursor-ns-resize'
        }`}
      >
        <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />
      </div>
    </div>
  );
};
