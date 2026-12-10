import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface FineAimControlProps {
  disabled?: boolean;
  sensitivity: number;
  onAdjustAngle: (deltaRadians: number) => void;
}

export const FineAimControl: React.FC<FineAimControlProps> = ({
  disabled,
  sensitivity,
  onAdjustAngle,
}) => {
  const lastYRef = useRef<number | null>(null);
  const stepRad = 0.0045 * sensitivity;

  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      if (disabled || lastYRef.current === null) return;
      const dy = e.clientY - lastYRef.current;
      lastYRef.current = e.clientY;
      onAdjustAngle(dy * 0.0014 * sensitivity);
    };
    const clearDrag = () => {
      lastYRef.current = null;
    };

    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', clearDrag);
    window.addEventListener('pointercancel', clearDrag);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', clearDrag);
      window.removeEventListener('pointercancel', clearDrag);
    };
  }, [disabled, sensitivity, onAdjustAngle]);

  return (
    <div className="w-11 flex-1 min-h-0 flex flex-col items-center justify-center gap-1.5 select-none touch-none-canvas">
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onAdjustAngle(-stepRad)}
        aria-label="Fine aim counterclockwise"
        className="press-feedback w-11 h-11 shrink-0 rounded-[14px] bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer shadow-soft"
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
          lastYRef.current = e.clientY;
        }}
        onPointerMove={(e) => {
          e.stopPropagation();
          if (disabled || lastYRef.current === null) return;
          const dy = e.clientY - lastYRef.current;
          lastYRef.current = e.clientY;
          onAdjustAngle(dy * 0.0014 * sensitivity);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          lastYRef.current = null;
        }}
        onPointerCancel={(e) => {
          e.stopPropagation();
          lastYRef.current = null;
        }}
        title="Drag vertically for precision aim"
        className={`w-10 flex-1 min-h-[56px] max-h-[140px] rounded-[14px] border flex flex-col items-center justify-center gap-1.5 touch-none-canvas shadow-soft ${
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
        className="press-feedback w-11 h-11 shrink-0 rounded-[14px] bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer shadow-soft"
      >
        <ChevronDown className="w-5 h-5" strokeWidth={1.75} />
      </button>
    </div>
  );
};
