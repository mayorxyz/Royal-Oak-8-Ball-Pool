import React, { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface SpinSelectorProps {
  spinX: number;
  spinY: number;
  disabled?: boolean;
  popoverAlign?: 'left' | 'right';
  onChange: (x: number, y: number) => void;
}

export const SpinSelector: React.FC<SpinSelectorProps> = ({
  spinX,
  spinY,
  disabled,
  popoverAlign = 'right',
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

  const dotOffsetPctX = 50 + spinX * 32;
  const dotOffsetPctY = 50 - spinY * 32;

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-label="Cue ball spin selector"
        className="press-feedback w-12 h-12 rounded-full bg-white border border-[#ECECEE] hover:border-[#111111] shadow-soft flex items-center justify-center disabled:opacity-45 cursor-pointer"
      >
        <div className="relative w-9 h-9 rounded-full bg-[#F4F4F6] border border-[#ECECEE]">
          <div
            className="absolute w-2.5 h-2.5 rounded-full bg-[#F05A1A] border border-white -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${dotOffsetPctX}%`, top: `${dotOffsetPctY}%` }}
          />
        </div>
      </button>

      {open && (
        <div
          className={`absolute bottom-0 ${
            popoverAlign === 'right' ? 'right-14' : 'left-14'
          } z-40 p-3.5 rounded-[20px] bg-white border border-[#ECECEE] shadow-soft animate-sheet-up w-52`}
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[13px] font-semibold text-[#111111]">Cue strike point</span>
            <button
              type="button"
              onClick={() => onChange(0, 0)}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#F05A1A] px-1.5 py-1 rounded cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
              Center
            </button>
          </div>

          <div
            ref={padRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              draggingRef.current = true;
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) {
                updateFromPointer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            className="relative mx-auto w-28 h-28 rounded-full bg-[#F4F4F6] border border-[#ECECEE] touch-none cursor-crosshair"
          >
            <div className="absolute inset-x-4 top-1/2 h-px bg-[#D9D9DD] pointer-events-none" />
            <div className="absolute inset-y-4 left-1/2 w-px bg-[#D9D9DD] pointer-events-none" />
            <div className="absolute inset-4 rounded-full border border-dashed border-[#B5B5BA] pointer-events-none" />
            <div
              className="absolute w-4 h-4 rounded-full bg-[#F05A1A] border-2 border-white -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{ left: `${dotOffsetPctX}%`, top: `${dotOffsetPctY}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#8A8A8E] font-num">
            <span>L/R: {spinX > 0 ? `+${spinX.toFixed(1)}` : spinX.toFixed(1)}</span>
            <span>T/B: {spinY > 0 ? `+${spinY.toFixed(1)}` : spinY.toFixed(1)}</span>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="press-feedback mt-2.5 w-full min-h-[40px] rounded-full bg-[#111111] text-[12px] font-semibold text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
};
