import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Disc,
  Sparkles,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  getDailySpinWheel,
  pickWeightedSpinSlice,
  SpinSlice,
} from '../economy/luckySpin';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatNumber } from '../utils/format';
import { Button, Chip, CurrencyIcon, Modal, NavRail } from './components';

function polarToSvg(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)];
}

function buildWedgePath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const [x1, y1] = polarToSvg(cx, cy, r, startDeg);
  const [x2, y2] = polarToSvg(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

export const LuckySpinScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const prog = useProgressionStore();

  const wheel = useMemo(() => getDailySpinWheel(), []);

  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [pointerTick, setPointerTick] = useState<boolean>(false);
  const [spinResult, setSpinResult] = useState<{
    slice: SpinSlice;
    headline: string;
    detail: string;
    usedFreeSpin: boolean;
  } | null>(null);

  const rafRef = useRef<number | null>(null);
  const rotRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const canFree = prog.canClaimFreeSpin();
  const canSpin = prog.canSpinWheel() && !spinning;

  // Determine which wedge (0..7) is currently under the top pointer (0 deg)
  const activeSliceIndex = useMemo(() => {
    const normalized = ((rotationDeg % 360) + 360) % 360;
    const pointerAngle = (360 - normalized) % 360;
    return Math.floor(pointerAngle / 45) % wheel.slices.length;
  }, [rotationDeg, wheel.slices.length]);

  const handleSpin = () => {
    if (!canSpin) return;
    soundEngine.playUiTap();

    const { index, slice } = pickWeightedSpinSlice(wheel);
    const sliceCenterDeg = index * 45 + 22.5;
    const jitter = (Math.random() - 0.5) * 16;
    const desiredMod = (360 - ((sliceCenterDeg + jitter) % 360) + 360) % 360;
    const currentMod = ((rotRef.current % 360) + 360) % 360;
    const deltaToTarget = (desiredMod - currentMod + 360) % 360;
    const startRot = rotRef.current;
    const endRot = startRot + 360 * 6 + deltaToTarget;

    setSpinning(true);
    setSpinResult(null);

    let elapsedMs = 0;
    let lastTime = performance.now();
    const durationMs = 3600;
    let lastWedgeCross = Math.floor(startRot / 45);

    const step = (now: number) => {
      if (!mountedRef.current) return;
      const dt = Math.min(80, Math.max(0, now - lastTime));
      lastTime = now;
      if (!useGameStore.getState().orientationBlocked && !document.hidden) {
        elapsedMs += dt;
      }
      const t = Math.min(1, elapsedMs / durationMs);
      const eased = 1 - Math.pow(1 - t, 4);
      const cur = startRot + (endRot - startRot) * eased;
      rotRef.current = cur;
      setRotationDeg(cur);

      const wedgeCross = Math.floor(cur / 45);
      if (wedgeCross !== lastWedgeCross) {
        lastWedgeCross = wedgeCross;
        soundEngine.playUiTap();
        setPointerTick(true);
        window.setTimeout(() => {
          if (mountedRef.current) setPointerTick(false);
        }, 70);
      }

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setSpinning(false);
        const outcome = prog.performLuckySpin(slice);
        if (outcome.ok) {
          soundEngine.playWin();
          setSpinResult({
            slice,
            headline: outcome.headline,
            detail: outcome.detail,
            usedFreeSpin: outcome.usedFreeSpin,
          });
        }
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  const hasAvailableSpin = canFree || prog.inventory.spinTokens > 0;

  return (
    <div className="h-dvh w-dvw bg-[#ECECEF] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 overflow-hidden">
        {/* Header Bar */}
        <header className="flex items-center justify-between gap-2 px-0.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-11 h-11 rounded-full bg-white border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(16px,2.2dvw,20px)] font-bold text-[#111111] tracking-tight leading-none truncate">
                Daily Lucky Spin
              </h1>
              <p className="hidden sm:block text-[12px] text-[#7A7A82] mt-1 leading-none truncate">
                Spin for cash, tokens, boosts &amp; spotlight skins
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E2E2E7]"
            >
              <Disc className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">
                {formatNumber(prog.inventory.spinTokens)}
                <span className="hidden sm:inline"> tokens</span>
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E2E2E7]"
            >
              <CurrencyIcon className="w-3.5 h-3.5" strokeWidth={2.4} />
              <span className="font-num font-semibold text-[12px]">{formatNumber(prog.coins)}</span>
            </Chip>
          </div>
        </header>

        {/* Interactive Wheel Stage */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <section className="flex-1 h-full min-h-0 rounded-[20px] bg-white border border-[#E2E2E7] p-2 h-xs:p-1.5 flex flex-col items-center justify-center overflow-hidden">
            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center py-1">
              {/* Top Pointer Peg with Tick Nudge */}
              <div
                style={{
                  transform: pointerTick
                    ? 'translate(-50%, 3px) rotate(-14deg)'
                    : 'translate(-50%, 0px) rotate(0deg)',
                }}
                className="absolute top-0.5 left-1/2 z-20 flex flex-col items-center pointer-events-none transition-transform duration-75"
              >
                <div className="w-4 h-4 rounded-full bg-[#111111] border-2 border-white shadow-sm flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F05A1A]" />
                </div>
                <div className="w-0 h-0 -mt-0.5 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-t-[16px] border-t-[#F05A1A] drop-shadow-sm" />
              </div>

              <svg
                viewBox="0 0 320 320"
                className="w-auto h-full max-h-full max-w-full aspect-square select-none drop-shadow-[0_12px_20px_rgba(17,17,17,0.18)]"
                aria-label="Daily lucky spin wheel"
              >
                <circle cx="160" cy="160" r="153" fill="#121318" />
                <circle
                  cx="160"
                  cy="160"
                  r="146"
                  fill="none"
                  stroke="#F05A1A"
                  strokeWidth="1.5"
                  strokeOpacity="0.45"
                />

                <g transform={`rotate(${rotationDeg.toFixed(2)} 160 160)`}>
                  {wheel.slices.map((slice, idx) => {
                    const startDeg = idx * 45;
                    const endDeg = startDeg + 45;
                    const midDeg = startDeg + 22.5;
                    const path = buildWedgePath(160, 160, 141, startDeg, endDeg);
                    const isPointed = idx === activeSliceIndex;

                    return (
                      <g key={slice.id} opacity={spinning && !isPointed ? 0.88 : 1}>
                        <path
                          d={path}
                          fill={slice.color}
                          stroke="#121318"
                          strokeWidth="1.75"
                        />
                        <g transform={`rotate(${midDeg} 160 160)`}>
                          <text
                            x="160"
                            y="58"
                            textAnchor="middle"
                            fill={slice.textColor}
                            fontSize="12.5"
                            fontWeight="800"
                            fontFamily="system-ui, -apple-system, sans-serif"
                          >
                            {slice.shortLabel}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>

                {/* Outer rim studs */}
                {Array.from({ length: 8 }).map((_, i) => {
                  const [px, py] = polarToSvg(160, 160, 147.5, i * 45);
                  const isActiveStud = i === activeSliceIndex;
                  return (
                    <circle
                      key={i}
                      cx={px}
                      cy={py}
                      r={isActiveStud ? '3.8' : '2.8'}
                      fill={isActiveStud ? '#F05A1A' : '#FFFFFF'}
                      opacity={isActiveStud ? '1' : '0.8'}
                    />
                  );
                })}

                {/* Center Hub */}
                <circle
                  cx="160"
                  cy="160"
                  r="31"
                  fill="#121318"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="12"
                  fill="#F05A1A"
                  className={spinning ? 'animate-pulse' : ''}
                />
              </svg>

              {/* Spin button mounted in the wheel hub */}
              <button
                type="button"
                disabled={!canSpin}
                onClick={handleSpin}
                aria-label="Spin the lucky wheel"
                className={`press-feedback absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-[clamp(54px,11vmin,78px)] h-[clamp(54px,11vmin,78px)] rounded-full flex flex-col items-center justify-center gap-0.5 border-[3px] border-white cursor-pointer transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                  hasAvailableSpin
                    ? 'bg-gradient-to-b from-[#FF7A3D] to-[#E14F12] text-white shadow-[0_4px_14px_rgba(240,90,26,0.55),inset_0_1px_0_rgba(255,255,255,0.5)]'
                    : 'bg-[#2A2A2E] text-white/70 shadow-[0_4px_12px_rgba(0,0,0,0.45)]'
                }`}
              >
                <span className="text-[clamp(7px,1.05vmin,9px)] font-black uppercase leading-none tracking-wide text-center px-1">
                  {spinning
                    ? 'Spinning'
                    : canFree
                    ? 'Free Spin'
                    : prog.inventory.spinTokens > 0
                    ? `Spin ${prog.inventory.spinTokens}`
                    : 'Claimed'}
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Reward Celebration Modal */}
      <Modal
        open={Boolean(spinResult)}
        onClose={() => {
          soundEngine.playUiTap();
          setSpinResult(null);
        }}
        title={spinResult?.headline ?? 'Spin reward'}
        subtitle={spinResult?.usedFreeSpin ? 'Daily spin reward' : 'Bonus spin reward'}
        maxWidthClass="max-w-sm"
        footer={
          <Button
            variant="primary"
            fullWidth
            onClick={() => {
              soundEngine.playUiTap();
              setSpinResult(null);
            }}
          >
            Collect
          </Button>
        }
      >
        <div className="text-center space-y-3 py-1">
          <div className="w-12 h-12 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" strokeWidth={1.85} />
          </div>
          {spinResult && (
            <p className="text-[13px] text-[#7A7A82] leading-snug">{spinResult.detail}</p>
          )}
        </div>
      </Modal>
    </div>
  );
};