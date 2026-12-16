import React, { useEffect, useRef, useState } from 'react';
import { getBallSetSkin, type BallSetSkin } from '../data/skins';
import { getFullBallSprite } from '../render/textures';
import { Modal } from './components/Modal';

interface SpinSelectorProps {
  spinX: number;
  spinY: number;
  disabled?: boolean;
  ballSkin?: BallSetSkin;
  onChange: (x: number, y: number) => void;
}

const DEFAULT_BALL_SKIN = getBallSetSkin('balls_classic');

/** Renders the equipped cue ball with the same sprite pipeline as the table. */
const CueBallSprite: React.FC<{ skin: BallSetSkin; size: number; className?: string }> = ({
  skin,
  size,
  className,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const sprite = getFullBallSprite(skin, 0, size / 2, dpr);
    canvas.width = sprite.width;
    canvas.height = sprite.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sprite, 0, 0);
  }, [skin, size]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={className}
      style={{ width: size + 4, height: size + 4, display: 'block' }}
    />
  );
};

export const SpinSelector: React.FC<SpinSelectorProps> = ({
  spinX,
  spinY,
  disabled,
  ballSkin = DEFAULT_BALL_SKIN,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const finishDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setOpen(false);
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    if (!Number.isFinite(maxR) || maxR <= 0) return;

    let dx = (clientX - cx) / maxR;
    let dy = -(clientY - cy) / maxR;
    const dist = Math.hypot(dx, dy);
    if (!Number.isFinite(dist)) return;
    if (dist > 1) {
      dx /= dist;
      dy /= dist;
    }
    onChange(Number(dx.toFixed(2)), Number(dy.toFixed(2)));
  };

  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      if (draggingRef.current) {
        updateFromPointer(e.clientX, e.clientY);
      }
    };
    const stopDrag = () => {
      finishDrag();
    };
    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    };
  });

  // Perfectly centered at 50%, 50% when spinX and spinY are 0
  const dotOffsetPctX = 50 + spinX * 32;
  const dotOffsetPctY = 50 - spinY * 32;

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => setOpen(true)}
        aria-label="Cue ball spin selector"
        className="press-feedback relative w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 rounded-full bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center disabled:opacity-80 cursor-pointer transition-colors shadow-sm"
      >
        <div className="relative w-8 h-8 rounded-full flex items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center rounded-full">
            <CueBallSprite skin={ballSkin} size={32} />
          </div>
          {/* Spin indicator dot perfectly centered */}
          <div
            className="absolute w-2.5 h-2.5 rounded-full bg-[#F05A1A] border border-white shadow-sm -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-75"
            style={{ left: `${dotOffsetPctX}%`, top: `${dotOffsetPctY}%` }}
          />
        </div>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        hideHeader
        maxWidthClass="max-w-[210px]!"
        zLayer="modal"
      >
        <div className="flex flex-col items-center gap-2 py-1">
          <div
            ref={padRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Window fallback handles release
              }
              draggingRef.current = true;
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              e.stopPropagation();
              if (draggingRef.current) {
                updateFromPointer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              finishDrag();
            }}
            onPointerCancel={(e) => {
              e.stopPropagation();
              finishDrag();
            }}
            className="relative mx-auto w-28 h-28 select-none touch-none cursor-crosshair rounded-full bg-white/60 backdrop-blur-sm border border-white/80 shadow-inner"
          >
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <CueBallSprite skin={ballSkin} size={112} />
            </div>
            {/* Centered spin indicator dot in modal */}
            <div
              className="absolute w-5 h-5 rounded-full bg-[#F05A1A] border-2 border-white shadow-md -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-75"
              style={{ left: `${dotOffsetPctX}%`, top: `${dotOffsetPctY}%` }}
            >
              <div className="absolute inset-[4px] rounded-full bg-white/40" />
            </div>
          </div>

          <div className="flex items-center gap-2 w-full">
            <button
              type="button"
              onClick={() => {
                onChange(0, 0);
                setOpen(false);
              }}
              className="flex-1 min-h-[44px] rounded-xl bg-[#F4F4F6] text-[#111111] text-[11px] font-bold cursor-pointer"
            >
              Center
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 min-h-[44px] rounded-xl bg-[#111111] text-white text-[11px] font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};