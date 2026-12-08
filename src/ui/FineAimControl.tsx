import React, { useRef } from 'react';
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

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onAdjustAngle(-stepRad)}
        aria-label="Fine aim counterclockwise"
        className="press-feedback w-12 h-12 h-compact:w-11 h-compact:h-11 rounded-[14px] bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer shadow-soft"
      >
        <ChevronUp className="w-5 h-5" strokeWidth={1.75} />
      </button>

      <div
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          lastYRef.current = e.clientY;
        }}
        onPointerMove={(e) => {
          if (disabled || lastYRef.current === null) return;
          const dy = e.clientY - lastYRef.current;
          lastYRef.current = e.clientY;
          onAdjustAngle(dy * 0.0014 * sensitivity);
        }}
        onPointerUp={() => {
          lastYRef.current = null;
        }}
        onPointerCancel={() => {
          lastYRef.current = null;
        }}
        title="Drag vertically for precision aim"
        className={`w-12 h-28 h-compact:h-20 rounded-[16px] border flex flex-col items-center justify-center gap-1.5 h-compact:gap-1 touch-none shadow-soft ${
          disabled
            ? 'bg-white/60 border-[#ECECEE] opacity-45 cursor-not-allowed'
            : 'bg-white border-[#ECECEE] hover:border-[#111111] cursor-ns-resize'
        }`}
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className={`h-0.5 rounded-full ${
              idx === 2 || idx === 3 ? 'w-6 bg-[#F05A1A]' : 'w-4 bg-[#D9D9DD]'
            }`}
          />
        ))}
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onAdjustAngle(stepRad)}
        aria-label="Fine aim clockwise"
        className="press-feedback w-12 h-12 h-compact:w-11 h-compact:h-11 rounded-[14px] bg-white border border-[#ECECEE] hover:border-[#111111] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer shadow-soft"
      >
        <ChevronDown className="w-5 h-5" strokeWidth={1.75} />
      </button>
    </div>
  );
};
