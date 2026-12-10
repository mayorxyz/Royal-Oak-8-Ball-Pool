import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Modal } from './components/Modal';

interface SpinSelectorProps {
  spinX: number;
  spinY: number;
  disabled?: boolean;
  onChange: (x: number, y: number) => void;
}

export const SpinSelector: React.FC<SpinSelectorProps> = ({
  spinX,
  spinY,
  disabled,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;

    let dx = (clientX - cx) / maxR;
    let dy = -(clientY - cy) / maxR;
    const dist = Math.hypot(dx, dy);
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
      draggingRef.current = false;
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
        className="press-feedback w-11 h-11 shrink-0 rounded-full bg-white border border-[#ECECEE] hover:border-[#111111] shadow-soft flex items-center justify-center disabled:opacity-45 cursor-pointer"
      >
        <div className="relative w-8 h-8 rounded-full bg-[#F4F4F6] border border-[#ECECEE]">
          <div
            className="absolute w-2.5 h-2.5 rounded-full bg-[#F05A1A] border border-white -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${dotOffsetPctX}%`, top: `${dotOffsetPctY}%` }}
          />
        </div>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Cue strike point"
        maxWidthClass="max-w-xs"
        zLayer="modal"
        headerBadge={
          <button
            type="button"
            onClick={() => onChange(0, 0)}
            className="press-feedback min-h-[38px] hit-expand inline-flex items-center gap-1 text-[12px] font-semibold text-[#F05A1A] px-2.5 py-1 rounded-full bg-[#FFF1EA] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
            Center
          </button>
        }
        footer={
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="press-feedback w-full min-h-[44px] rounded-full bg-[#111111] text-[13px] font-semibold text-white cursor-pointer"
          >
            Done
          </button>
        }
      >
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
            draggingRef.current = false;
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            draggingRef.current = false;
          }}
          className="relative mx-auto w-28 h-28 rounded-full bg-[#F4F4F6] border border-[#ECECEE] touch-none-canvas cursor-crosshair"
        >
          <div className="absolute inset-x-4 top-1/2 h-px bg-[#D9D9DD] pointer-events-none" />
          <div className="absolute inset-y-4 left-1/2 w-px bg-[#D9D9DD] pointer-events-none" />
          <div className="absolute inset-4 rounded-full border border-dashed border-[#B5B5BA] pointer-events-none" />
          <div
            className="absolute w-4 h-4 rounded-full bg-[#F05A1A] border-2 border-white -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${dotOffsetPctX}%`, top: `${dotOffsetPctY}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[12px] text-[#8A8A8E] font-num">
          <span>L/R: {spinX > 0 ? `+${spinX.toFixed(1)}` : spinX.toFixed(1)}</span>
          <span>T/B: {spinY > 0 ? `+${spinY.toFixed(1)}` : spinY.toFixed(1)}</span>
        </div>
      </Modal>
    </>
  );
};
