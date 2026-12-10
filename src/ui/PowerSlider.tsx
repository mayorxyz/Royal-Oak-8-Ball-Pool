import React, { useEffect, useRef, useState } from 'react';

interface PowerSliderProps {
  disabled?: boolean;
  orientation?: 'vertical' | 'horizontal';
  onPowerChange: (power: number) => void;
  onReleaseShot: (power: number) => void;
}

export const PowerSlider: React.FC<PowerSliderProps> = ({
  disabled,
  orientation = 'vertical',
  onPowerChange,
  onReleaseShot,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const startCoordRef = useRef<number>(0);
  const activeRef = useRef<boolean>(false);
  const pullRatioRef = useRef<number>(0);
  const [pullRatio, setPullRatio] = useState(0);
  const [active, setActive] = useState(false);

  const computeRatio = (clientX: number, clientY: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (orientation === 'horizontal') {
      const usable = Math.max(80, rect.width - 52);
      const delta = Math.max(0, clientX - startCoordRef.current);
      return Math.max(0, Math.min(1, delta / usable));
    }
    const usable = Math.max(64, rect.height - 44);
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
        ? Math.min(e.clientX, rect.left + 32)
        : Math.min(e.clientY, rect.top + 28);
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
          className={`relative flex-1 h-12 rounded-[16px] border transition-colors touch-none-canvas shadow-soft ${
            disabled
              ? 'bg-white/60 border-[#ECECEE] opacity-45 cursor-not-allowed'
              : 'bg-white border-[#ECECEE] hover:border-[#111111] cursor-ew-resize'
          }`}
        >
          <div
            className="absolute top-1.5 bottom-1.5 left-2 rounded-[10px] bg-[#F05A1A] pointer-events-none transition-[width] duration-75"
            style={{
              width: `${Math.max(0, pullRatio * 84)}%`,
            }}
          />

          <div className="absolute inset-y-2.5 left-6 right-6 flex items-center justify-between pointer-events-none">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="w-px h-full bg-[#ECECEE]" />
            ))}
          </div>

          {!active && (
            <div className="absolute inset-0 flex items-center justify-center pl-8 pointer-events-none">
              <span className="text-[12px] font-medium text-[#8A8A8E]">
                Slide right &amp; release to shoot
              </span>
            </div>
          )}

          <div
            className="absolute top-1 bottom-1 w-10 rounded-[12px] bg-[#111111] flex items-center justify-center gap-1 pointer-events-none"
            style={{
              left: `calc(${pullRatio * 80}% + 4px)`,
            }}
          >
            <div className="h-4 w-0.5 bg-white/85 rounded-full" />
            <div className="h-4 w-0.5 bg-white/85 rounded-full" />
          </div>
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
        className={`relative w-10 flex-1 min-h-[110px] rounded-[16px] border transition-colors touch-none-canvas shadow-soft ${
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
