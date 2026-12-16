import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';

interface FineAimControlProps {
  disabled?: boolean;
  orientation?: 'vertical' | 'horizontal';
  sensitivity: number;
  onAdjustAngle: (deltaRadians: number) => void;
}

export const FineAimControl: React.FC<FineAimControlProps> = ({
  disabled,
  orientation = 'vertical',
  sensitivity,
  onAdjustAngle,
}) => {
  const lastCoordRef = useRef<number | null>(null);
  const stepRad = 0.0045 * sensitivity;

  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      if (disabled || lastCoordRef.current === null) return;
      const coord = orientation === 'horizontal' ? e.clientX : e.clientY;
      const delta = coord - lastCoordRef.current;
      lastCoordRef.current = coord;
      onAdjustAngle(delta * 0.0014 * sensitivity);
    };
    const clearDrag = () => {
      lastCoordRef.current = null;
    };

    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', clearDrag);
    window.addEventListener('pointercancel', clearDrag);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', clearDrag);
      window.removeEventListener('pointercancel', clearDrag);
    };
  }, [disabled, orientation, sensitivity, onAdjustAngle]);

  if (orientation === 'horizontal') {
    return (
      <div className="flex-1 min-w-0 h-11 flex items-center gap-1.5 select-none touch-none-canvas">
        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onAdjustAngle(-stepRad)}
          aria-label="Fine aim counterclockwise"
          className="press-feedback w-11 h-11 shrink-0 rounded-[14px] bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer shadow-soft"
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
        </button>

        <div
          onPointerDown={(e) => {
            if (disabled) return;
            e.preventDefault();
            e.stopPropagation();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Window listeners handle release
            }
            lastCoordRef.current = e.clientX;
          }}
          onPointerMove={(e) => {
            e.stopPropagation();
            if (disabled || lastCoordRef.current === null) return;
            const dx = e.clientX - lastCoordRef.current;
            lastCoordRef.current = e.clientX;
            onAdjustAngle(dx * 0.0014 * sensitivity);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            lastCoordRef.current = null;
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            lastCoordRef.current = null;
          }}
          title="Drag horizontally for precision aim"
          className={`flex-1 min-w-[64px] h-11 rounded-[14px] border flex items-center justify-center gap-1.5 touch-none-canvas shadow-soft ${
            disabled
              ? 'bg-white/60 border-[#ECECEE] opacity-45 cursor-not-allowed'
              : 'bg-white border-[#ECECEE] hover:border-[#111111] cursor-ew-resize'
          }`}
        >
          {Array.from({ length: 7 }).map((_, idx) => (
            <div
              key={idx}
              className={`w-0.5 rounded-full ${
                idx === 3 ? 'h-5 bg-[#F05A1A]' : 'h-3.5 bg-[#D9D9DD]'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onAdjustAngle(stepRad)}
          aria-label="Fine aim clockwise"
          className="press-feedback w-11 h-11 shrink-0 rounded-[14px] bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer shadow-soft"
        >
          <ChevronRight className="w-5 h-5" strokeWidth={1.75} />
        </button>
      </div>
    );
  }

  return (
    <div className="w-11 flex-1 min-h-0 flex flex-col items-center justify-center gap-1 select-none touch-none-canvas">
      <span className="text-[9px] font-bold uppercase tracking-tight text-[#6E6E74] shrink-0 leading-none">
        Aim
      </span>
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onAdjustAngle(-stepRad)}
        aria-label="Fine aim counterclockwise"
        className="press-feedback w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 rounded-[13px] bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer shadow-soft"
      >
        <ChevronUp className="w-5 h-5" strokeWidth={1.75} />
      </button>

      <div
        onPointerDown={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.stopPropagation();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Window listeners handle release
          }
          lastCoordRef.current = e.clientY;
        }}
        onPointerMove={(e) => {
          e.stopPropagation();
          if (disabled || lastCoordRef.current === null) return;
          const dy = e.clientY - lastCoordRef.current;
          lastCoordRef.current = e.clientY;
          onAdjustAngle(dy * 0.0014 * sensitivity);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          lastCoordRef.current = null;
        }}
        onPointerCancel={(e) => {
          e.stopPropagation();
          lastCoordRef.current = null;
        }}
        title="Drag vertically for precision aim"
        aria-label="Fine aim drag strip"
        className={`w-11 min-w-[44px] flex-1 min-h-[44px] max-h-[160px] rounded-[13px] border flex flex-col items-center justify-center gap-1.5 touch-none-canvas shadow-soft ${
          disabled
            ? 'bg-white/60 border-[#ECECEE] opacity-45 cursor-not-allowed'
            : 'bg-white border-[#ECECEE] hover:border-[#111111] cursor-ns-resize'
        }`}
      >
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className={`h-0.5 rounded-full ${
              idx === 2 ? 'w-5 bg-[#F05A1A]' : 'w-3.5 bg-[#D9D9DD]'
            }`}
          />
        ))}
      </div>

      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onAdjustAngle(stepRad)}
        aria-label="Fine aim clockwise"
        className="press-feedback w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 rounded-[13px] bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer shadow-soft"
      >
        <ChevronDown className="w-5 h-5" strokeWidth={1.75} />
      </button>
    </div>
  );
};
