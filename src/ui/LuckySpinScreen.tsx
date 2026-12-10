import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Coins,
  Disc,
  Gift,
  Palette,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  getDailySpinWheel,
  getUpcomingSpinPreview,
  pickWeightedSpinSlice,
  SpinSlice,
} from '../economy/luckySpin';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Chip, Modal, NavRail } from './components';

function sliceIcon(kind: SpinSlice['kind']) {
  if (kind === 'coins') return Coins;
  if (kind === 'boost_2x') return Zap;
  if (kind === 'spin_token') return Disc;
  if (kind === 'mystery_crate') return Gift;
  if (kind === 'spotlight_skin') return Palette;
  return Trophy;
}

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
  const tomorrowWheel = useMemo(() => getUpcomingSpinPreview(), []);
  const totalWeight = useMemo(
    () => wheel.slices.reduce((sum, s) => sum + Math.max(1, s.weight), 0),
    [wheel]
  );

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

    const startTime = performance.now();
    const durationMs = 3600;
    let lastWedgeCross = Math.floor(startRot / 45);

    const step = (now: number) => {
      if (!mountedRef.current) return;
      const t = Math.min(1, (now - startTime) / durationMs);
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
                Spin for coins, tokens, boosts &amp; spotlight skins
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
                {prog.inventory.spinTokens}
                <span className="hidden sm:inline"> tokens</span>
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E2E2E7]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        </header>

        {/* Split Stage: Left Interactive 3D Wheel + Right Theme & Rewards Board */}
        <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2.5 custom-scroll">
          {/* Left Wheel Stage (6 cols in landscape, full width in portrait) */}
          <section className="landscape:col-span-6 landscape:h-full portrait:shrink-0 min-h-0 rounded-[22px] bg-white border border-[#E2E2E7] p-3 flex flex-col items-center justify-between gap-2 landscape:overflow-hidden">
            <div className="relative landscape:flex-1 min-h-0 w-full flex items-center justify-center py-1">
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
                className="w-[min(250px,68dvw)] landscape:w-auto landscape:h-full landscape:max-h-full max-w-full aspect-square select-none drop-shadow-[0_12px_20px_rgba(17,17,17,0.18)]"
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
            </div>

            {/* Spin Status + Action Bar */}
            <div className="w-full rounded-[16px] bg-[#F6F6F9] border border-[#E6E6EB] px-3 py-2 flex items-center justify-between gap-2.5 shrink-0">
              <div className="text-[12px] text-[#6E6E73] leading-snug min-w-0">
                {canFree ? (
                  <span className="font-semibold text-[#111111]">
                    1 free daily spin ready
                  </span>
                ) : prog.inventory.spinTokens > 0 ? (
                  <span className="font-semibold text-[#111111]">
                    Bonus token ready ({prog.inventory.spinTokens} left)
                  </span>
                ) : (
                  <span>Daily spin claimed · Earn tokens in Events &amp; Clubs</span>
                )}
              </div>

              <button
                type="button"
                disabled={!canSpin}
                onClick={handleSpin}
                className={`press-feedback shrink-0 min-h-[44px] px-4 rounded-[12px] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                  hasAvailableSpin
                    ? 'bg-[#F05A1A] hover:bg-[#E14F12] text-white shadow-sm'
                    : 'bg-[#E5E5EA] text-[#6E6E73]'
                }`}
              >
                <Sparkles className="w-4 h-4" strokeWidth={2} />
                <span>
                  {spinning
                    ? 'Spinning...'
                    : canFree
                    ? 'Spin Free'
                    : prog.inventory.spinTokens > 0
                    ? `Spin (${prog.inventory.spinTokens})`
                    : 'Claimed'}
                </span>
              </button>
            </div>
          </section>

          {/* Right Theme & Rewards Column (6 cols in landscape, full width in portrait) */}
          <div className="landscape:col-span-6 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col gap-2 landscape:overflow-hidden">
            {/* Dark Theme Banner */}
            <div className="rounded-[20px] bg-[#121318] text-white p-3.5 h-compact:p-2.5 flex items-center justify-between gap-3 shrink-0 border border-black/10">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F05A1A] text-white text-[12px] font-bold">
                    Today&apos;s Wheel
                  </span>
                  <span className="text-[12px] text-white/70 font-num">{wheel.dayKey}</span>
                </div>
                <h2 className="text-[clamp(15px,2.1dvw,18px)] font-bold truncate mt-1">
                  {wheel.themeTitle}
                </h2>
                <p className="text-[12px] text-white/70 truncate">{wheel.themeSubtitle}</p>
              </div>
            </div>

            {/* 8-Slice Reward Breakdown */}
            <section className="landscape:flex-1 min-h-0 rounded-[20px] bg-white border border-[#E2E2E7] p-3 flex flex-col justify-between gap-2 landscape:overflow-hidden">
              <div className="flex items-center justify-between shrink-0 gap-2">
                <span className="text-[13px] font-bold text-[#111111] truncate">
                  8 Rewards on Today&apos;s Board
                </span>
                <span className="text-[12px] font-medium text-[#7A7A82] shrink-0">
                  Rotates daily
                </span>
              </div>

              <div className="landscape:flex-1 min-h-0 grid grid-cols-2 gap-2 landscape:overflow-y-auto custom-scroll pr-0.5">
                {wheel.slices.map((slice, idx) => {
                  const Icon = sliceIcon(slice.kind);
                  const pct = Math.max(1, Math.round((slice.weight / totalWeight) * 100));
                  const isActive = idx === activeSliceIndex;
                  return (
                    <div
                      key={slice.id}
                      className={`rounded-[13px] px-2.5 py-2 flex items-center justify-between gap-2 border transition-colors ${
                        isActive
                          ? 'bg-[#FFF7F2] border-[#F05A1A]/45'
                          : 'bg-[#F8F8FA] border-[#ECECEE]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border border-black/10"
                          style={{ backgroundColor: slice.color, color: slice.textColor }}
                        >
                          <Icon className="w-3.5 h-3.5" strokeWidth={1.9} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-[#111111] truncate">
                            {slice.label}
                          </div>
                          <div className="text-[12px] font-num text-[#7A7A82]">{pct}%</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-1.5 border-t border-[#ECECEE] flex items-center justify-between gap-2 text-[12px] shrink-0">
                <span className="text-[#7A7A82]">Tomorrow&apos;s theme</span>
                <span className="font-bold text-[#111111] truncate">
                  {tomorrowWheel.themeTitle}
                </span>
              </div>
            </section>
          </div>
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