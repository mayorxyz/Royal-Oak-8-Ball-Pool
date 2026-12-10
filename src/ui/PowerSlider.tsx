import React, { useEffect, useRef, useState } from 'react';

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
  const activeRef = useRef<boolean>(false);
  const pullRatioRef = useRef<number>(0);
  const [pullRatio, setPullRatio] = useState(0);
  const [active, setActive] = useState(false);

  const computeRatio = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const usable = Math.max(64, rect.height - 44);
    const delta = Math.max(0, clientY - startYRef.current);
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
      const r = computeRatio(e.clientY);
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
    startYRef.current = Math.min(e.clientY, rect.top + 28);
    activeRef.current = true;
    setActive(true);
    const r = computeRatio(e.clientY);
    pullRatioRef.current = r;
    setPullRatio(r);
    onPowerChange(r);
  };

  const pct = Math.round(pullRatio * 100);
  const isCancelZone = active && pullRatio < 0.06;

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
          const r = computeRatio(e.clientY);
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
        className={`relative w-10 flex-1 min-h-[120px] rounded-[16px] border transition-colors touch-none-canvas shadow-soft ${
          disabled
            ? 'bg-white/60 border-[#ECECEE] opacity-45 cursor-not-allowed'
            : 'bg-white border-[#ECECEE] hover:border-[#111111] cursor-ns-resize'
        }`}
      >
        <div
          className="absolute left-1.5 right-1.5 top-2.5 rounded-[8px] bg-[#F05A1A] pointer-events-none transition-[height] duration-75"
          style={{
            height: `${Math.max(0, pullRatio * 82)}%`,
          }}
        />

        <div className="absolute inset-x-2.5 top-5 bottom-5 flex flex-col justify-between pointer-events-none">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-px bg-[#ECECEE]" />
          ))}
        </div>

        <div
          className="absolute left-1 right-1 h-9 rounded-[10px] bg-[#111111] flex flex-col items-center justify-center gap-1 pointer-events-none"
          style={{
            top: `calc(${pullRatio * 78}% + 5px)`,
          }}
        >
          <div className="w-3.5 h-0.5 bg-white/85 rounded-full" />
          <div className="w-3.5 h-0.5 bg-white/85 rounded-full" />
        </div>
      </div>
    </div>
  );
};
