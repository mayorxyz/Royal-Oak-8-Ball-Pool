import React, { useRef, useState } from 'react';

interface PowerSliderProps {
  disabled?: boolean;
  onPowerChange: (power: number) => void;
  onReleaseShot: (power: number) => void;
}

export const PowerSlider: React.FC<PowerSliderProps> = ({
  disabled,
  onPowerChange,
  onReleaseShot,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const startYRef = useRef<number>(0);
  const [pullRatio, setPullRatio] = useState(0);
  const [active, setActive] = useState(false);

  const computeRatio = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const usable = Math.max(80, rect.height - 52);
    const delta = Math.max(0, clientY - startYRef.current);
    return Math.max(0, Math.min(1, delta / usable));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    startYRef.current = Math.min(e.clientY, rect.top + 32);
    setActive(true);
    const r = computeRatio(e.clientY);
    setPullRatio(r);
    onPowerChange(r);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active || disabled) return;
    const r = computeRatio(e.clientY);
    setPullRatio(r);
    onPowerChange(r);
  };

  const handlePointerEnd = (cancel: boolean) => {
    if (!active) return;
    const finalPower = pullRatio;
    setActive(false);
    setPullRatio(0);
    onPowerChange(0);
    if (!cancel && !disabled && finalPower >= 0.06) {
      onReleaseShot(finalPower);
    }
  };

  const pct = Math.round(pullRatio * 100);
  const isCancelZone = active && pullRatio < 0.06;

  return (
    <div className="h-full w-14 sm:w-16 flex flex-col items-center gap-1.5 select-none py-1">
      <span className="text-[11px] font-num font-semibold text-[#111111] shrink-0">
        {active ? (isCancelZone ? 'Cancel' : `${pct}%`) : 'Power'}
      </span>

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => handlePointerEnd(false)}
        onPointerCancel={() => handlePointerEnd(true)}
        className={`relative w-12 sm:w-14 flex-1 min-h-[160px] rounded-[18px] border transition-colors touch-none shadow-soft ${
          disabled
            ? 'bg-white/60 border-[#ECECEE] opacity-45 cursor-not-allowed'
            : 'bg-white border-[#ECECEE] hover:border-[#111111] cursor-ns-resize'
        }`}
      >
        {/* Solid Orange Power Fill */}
        <div
          className="absolute left-2 right-2 top-3 rounded-[10px] bg-[#F05A1A] pointer-events-none transition-[height] duration-75"
          style={{
            height: `${Math.max(0, pullRatio * 84)}%`,
          }}
        />

        {/* Tick marks */}
        <div className="absolute inset-x-3.5 top-6 bottom-6 flex flex-col justify-between pointer-events-none">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="h-px bg-[#ECECEE]" />
          ))}
        </div>

        {/* Cue Pull Handle */}
        <div
          className="absolute left-1.5 right-1.5 h-10 rounded-[12px] bg-[#111111] flex flex-col items-center justify-center gap-1 pointer-events-none"
          style={{
            top: `calc(${pullRatio * 80}% + 6px)`,
          }}
        >
          <div className="w-4 h-0.5 bg-white/85 rounded-full" />
          <div className="w-4 h-0.5 bg-white/85 rounded-full" />
        </div>
      </div>
    </div>
  );
};
