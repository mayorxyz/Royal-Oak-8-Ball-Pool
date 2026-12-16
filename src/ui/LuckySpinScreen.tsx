import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  Disc,
  Gift,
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
import { formatDollar, formatNumber } from '../utils/format';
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

function sliceKindTag(slice: SpinSlice): string {
  switch (slice.kind) {
    case 'coins':
      return 'Cash';
    case 'mystery_crate':
      return 'Crate';
    case 'boost_2x':
      return 'Boost';
    case 'spin_token':
      return 'Token';
    case 'spotlight_skin':
      return slice.skinRarity === 'epic' ? 'Epic' : 'Rare';
    case 'club_xp':
      return 'Club XP';
  }
}

export const LuckySpinScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const prog = useProgressionStore();

  const wheel = useMemo(() => getDailySpinWheel(), []);
  const tomorrowWheel = useMemo(() => getUpcomingSpinPreview(), []);
  const sliceCount = wheel.slices.length;
  const sliceDeg = 360 / sliceCount;

  const totalWeight = useMemo(
    () => wheel.slices.reduce((acc, s) => acc + Math.max(1, s.weight), 0),
    [wheel.slices]
  );

  const topCashJackpot = useMemo(() => {
    let best = 0;
    for (const s of wheel.slices) {
      if (s.kind === 'coins' && s.amount > best) best = s.amount;
    }
    return best;
  }, [wheel.slices]);

  const tomorrowTopSlice = useMemo(() => {
    const epic = tomorrowWheel.slices.find((s) => s.kind === 'spotlight_skin' && s.skinRarity === 'epic');
    if (epic) return epic.label;
    let bestCash = tomorrowWheel.slices.find((s) => s.kind === 'coins');
    for (const s of tomorrowWheel.slices) {
      if (s.kind === 'coins' && (!bestCash || s.amount > bestCash.amount)) bestCash = s;
    }
    return bestCash?.label ?? tomorrowWheel.slices[0]?.label ?? '';
  }, [tomorrowWheel.slices]);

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

  // Determine which wedge is currently under the top pointer (0 deg)
  const activeSliceIndex = useMemo(() => {
    const normalized = ((rotationDeg % 360) + 360) % 360;
    const pointerAngle = (360 - normalized) % 360;
    return Math.floor(pointerAngle / sliceDeg) % sliceCount;
  }, [rotationDeg, sliceDeg, sliceCount]);

  const activeSlice = wheel.slices[activeSliceIndex] ?? wheel.slices[0];

  const handleSpin = () => {
    if (!canSpin) return;
    soundEngine.playUiTap();

    const { index, slice } = pickWeightedSpinSlice(wheel);
    const sliceCenterDeg = index * sliceDeg + sliceDeg / 2;
    const jitter = (Math.random() - 0.5) * (sliceDeg * 0.42);
    const desiredMod = (360 - ((sliceCenterDeg + jitter) % 360) + 360) % 360;
    const currentMod = ((rotRef.current % 360) + 360) % 360;
    const deltaToTarget = (desiredMod - currentMod + 360) % 360;
    const startRot = rotRef.current;
    const endRot = startRot + 360 * 6 + deltaToTarget;

    setSpinning(true);
    setSpinResult(null);

    let elapsedMs = 0;
    let lastTime = performance.now();
    const durationMs = 3800;
    let lastWedgeCross = Math.floor(startRot / sliceDeg);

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

      const wedgeCross = Math.floor(cur / sliceDeg);
      if (wedgeCross !== lastWedgeCross) {
        lastWedgeCross = wedgeCross;
        soundEngine.playUiTap();
        setPointerTick(true);
        window.setTimeout(() => {
          if (mountedRef.current) setPointerTick(false);
        }, 65);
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

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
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
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="text-[clamp(15px,2.1dvw,20px)] font-bold text-[#111111] tracking-tight leading-none truncate">
                  {wheel.themeTitle}
                </h1>
                {topCashJackpot > 0 && (
                  <span className="hidden md:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#ECFDF3] border border-[#16A34A]/25 text-[#15803D] font-num font-bold text-[10px] shrink-0">
                    <Trophy className="w-2.5 h-2.5" />
                    Top {formatDollar(topCashJackpot)}
                  </span>
                )}
              </div>
              <p className="hidden sm:block text-[11px] text-[#7A7A82] mt-0.5 leading-none truncate">
                {wheel.themeSubtitle}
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

        {/* Zero-Scroll 2-Column Interactive Wheel + Rewards Panel */}
        <div className="flex-1 min-h-0 grid grid-cols-12 gap-2 overflow-hidden">
          {/* Left: 12-Wedge Interactive Wheel Stage */}
          <section className="col-span-6 lg:col-span-5 h-full min-h-0 rounded-[20px] bg-white border border-[#E2E2E7] p-2 h-xs:p-1.5 flex flex-col items-center justify-between gap-1 overflow-hidden">
            {/* Live Active Slice Readout */}
            <div className="shrink-0 w-full flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#7A7A82]">
                <Zap className="w-3 h-3 text-[#F05A1A]" />
                {spinning ? 'Rolling...' : 'Pointer'}
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold font-num truncate max-w-[70%] border"
                style={{
                  backgroundColor: activeSlice.color,
                  color: activeSlice.textColor,
                  borderColor: 'rgba(17,17,17,0.14)',
                }}
              >
                <span className="truncate">{activeSlice.label}</span>
              </span>
            </div>

            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center py-0.5">
              {/* Top Pointer Peg with Tick Nudge */}
              <div
                style={{
                  transform: pointerTick
                    ? 'translate(-50%, 3px) rotate(-14deg)'
                    : 'translate(-50%, 0px) rotate(0deg)',
                }}
                className="absolute top-0 left-1/2 z-20 flex flex-col items-center pointer-events-none transition-transform duration-75"
              >
                <div className="w-3.5 h-3.5 rounded-full bg-[#111111] border-2 border-white shadow-sm flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F05A1A]" />
                </div>
                <div className="w-0 h-0 -mt-0.5 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[14px] border-t-[#F05A1A] drop-shadow-sm" />
              </div>

              <svg
                viewBox="0 0 320 320"
                className="w-auto h-full max-h-full max-w-full aspect-square select-none drop-shadow-[0_10px_18px_rgba(17,17,17,0.18)]"
                aria-label="Daily lucky spin wheel"
              >
                {/* Outer metallic bezel */}
                <circle cx="160" cy="160" r="154" fill="#121318" />
                <circle
                  cx="160"
                  cy="160"
                  r="146"
                  fill="none"
                  stroke="#F05A1A"
                  strokeWidth="1.5"
                  strokeOpacity="0.5"
                />

                <g transform={`rotate(${rotationDeg.toFixed(2)} 160 160)`}>
                  {wheel.slices.map((slice, idx) => {
                    const startDeg = idx * sliceDeg;
                    const endDeg = startDeg + sliceDeg;
                    const midDeg = startDeg + sliceDeg / 2;
                    const path = buildWedgePath(160, 160, 141, startDeg, endDeg);
                    const isPointed = idx === activeSliceIndex;

                    return (
                      <g key={slice.id} opacity={spinning && !isPointed ? 0.88 : 1}>
                        <path
                          d={path}
                          fill={slice.color}
                          stroke="#121318"
                          strokeWidth="1.4"
                        />
                        {/* Radial text along wedge spoke so all 12 rewards stay crisp */}
                        <g transform={`rotate(${midDeg - 90} 160 160)`}>
                          <text
                            x="252"
                            y="163.5"
                            textAnchor="middle"
                            fill={slice.textColor}
                            fontSize="10.2"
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

                {/* 12 Outer rim lights */}
                {Array.from({ length: sliceCount }).map((_, i) => {
                  const [px, py] = polarToSvg(160, 160, 147.5, i * sliceDeg);
                  const isActiveStud = i === activeSliceIndex;
                  const altGlow = i % 2 === 0;
                  return (
                    <circle
                      key={i}
                      cx={px}
                      cy={py}
                      r={isActiveStud ? '3.8' : '2.5'}
                      fill={isActiveStud ? '#F05A1A' : altGlow ? '#FDE68A' : '#FFFFFF'}
                      opacity={isActiveStud ? '1' : '0.85'}
                    />
                  );
                })}

                {/* Center Hub */}
                <circle
                  cx="160"
                  cy="160"
                  r="33"
                  fill="#121318"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="13"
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
                className={`press-feedback absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-[clamp(50px,10.5vmin,74px)] h-[clamp(50px,10.5vmin,74px)] rounded-full flex flex-col items-center justify-center gap-0.5 border-[3px] border-white cursor-pointer transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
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

          {/* Right: 12-Reward Prize Board + Tomorrow Preview + Action */}
          <aside className="col-span-6 lg:col-span-7 h-full min-h-0 rounded-[20px] bg-white border border-[#E2E2E7] p-2.5 h-xs:p-2 flex flex-col justify-between gap-1.5 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Gift className="w-3.5 h-3.5 text-[#F05A1A] shrink-0" />
                <span className="text-[12px] font-bold text-[#111111] truncate">
                  Today&apos;s {sliceCount} Wheel Prizes
                </span>
              </div>
              <span className="text-[10px] font-semibold text-[#7A7A82] shrink-0">
                {canFree ? '1 free spin ready' : 'Resets daily'}
              </span>
            </div>

            {/* Compact Zero-Scroll 2x6 Grid of All 12 Wedges */}
            <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-6 gap-1 overflow-hidden">
              {wheel.slices.map((slice, idx) => {
                const isPointed = idx === activeSliceIndex;
                const chancePct = Math.max(1, Math.round((slice.weight / totalWeight) * 100));
                const isCash = slice.kind === 'coins';
                return (
                  <div
                    key={slice.id}
                    className={`rounded-[10px] px-2 py-1 border flex items-center justify-between gap-1.5 min-w-0 overflow-hidden transition-colors ${
                      isPointed
                        ? 'bg-[#FFF5F0] border-[#F05A1A] shadow-[0_0_0_1px_rgba(240,90,26,0.25)]'
                        : 'bg-[#F8F8FA] border-[#ECECEF]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span
                        className={`text-[10px] sm:text-[11px] font-bold truncate font-num ${
                          isCash ? 'text-[#15803D]' : 'text-[#111111]'
                        }`}
                      >
                        {slice.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="hidden md:inline text-[9px] font-semibold uppercase tracking-wide text-[#8A8A92]">
                        {sliceKindTag(slice)}
                      </span>
                      <span className="text-[9px] sm:text-[10px] font-num font-bold text-[#6E6E74]">
                        {chancePct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Strip: Tomorrow Preview + Spin CTA */}
            <div className="shrink-0 flex items-center justify-between gap-2 pt-1 border-t border-[#ECECEF]">
              <div className="min-w-0 flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-[9px] bg-[#F4F4F7] border border-[#E6E6EC] flex items-center justify-center shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-[#55555C]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] uppercase tracking-wide font-bold text-[#8A8A92] leading-none">
                    Tomorrow
                  </div>
                  <div className="text-[11px] font-bold text-[#111111] truncate leading-tight mt-0.5">
                    {tomorrowWheel.themeTitle} · <span className="text-[#15803D]">{tomorrowTopSlice}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!canSpin}
                onClick={handleSpin}
                className={`press-feedback min-h-[44px] px-3.5 sm:px-4 rounded-[12px] text-[12px] font-bold flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 ${
                  hasAvailableSpin
                    ? 'bg-[#F05A1A] hover:bg-[#DC4F12] text-white shadow-[0_3px_0_#A83304] active:translate-y-[1px]'
                    : 'bg-[#E8E8EC] text-[#7A7A82]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {spinning
                    ? 'Spinning...'
                    : canFree
                    ? 'Spin Free'
                    : prog.inventory.spinTokens > 0
                    ? `Use Token (${formatNumber(prog.inventory.spinTokens)})`
                    : 'Come Back Tomorrow'}
                </span>
              </button>
            </div>
          </aside>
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