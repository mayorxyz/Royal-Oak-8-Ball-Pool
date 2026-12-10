import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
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
import { Button, Card, Chip, NavRail, TopBar } from './components';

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

  const handleSpin = () => {
    if (!canSpin) return;
    soundEngine.playUiTap();

    const { index, slice } = pickWeightedSpinSlice(wheel);
    const sliceCenterDeg = index * 45 + 22.5;
    const jitter = (Math.random() - 0.5) * 18;
    const desiredMod = (360 - ((sliceCenterDeg + jitter) % 360) + 360) % 360;
    const currentMod = ((rotRef.current % 360) + 360) % 360;
    const deltaToTarget = (desiredMod - currentMod + 360) % 360;
    const startRot = rotRef.current;
    const endRot = startRot + 360 * 5 + deltaToTarget;

    setSpinning(true);
    setSpinResult(null);

    const startTime = performance.now();
    const durationMs = 3400;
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

  return (
    <div className="h-dvh w-screen bg-[#F2F2F4] flex safe-area-landscape gap-3 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 h-full flex flex-col gap-2.5 h-compact:gap-2 overflow-hidden">
        <TopBar
          title="Daily lucky spin"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate('inventory');
                }}
                className="press-feedback min-h-[38px] px-3 rounded-full bg-white border border-[#ECECEE] text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Backpack className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                Inventory
              </button>
              <Chip variant="neutral" className="py-2 px-3 rounded-full bg-white border border-[#ECECEE]">
                <Disc className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">
                  {prog.inventory.spinTokens} tokens
                </span>
              </Chip>
              <Chip variant="neutral" className="py-2 px-3 rounded-full bg-white border border-[#ECECEE]">
                <Coins className="w-4 h-4 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[13px]">{prog.coins}</span>
              </Chip>
            </div>
          }
        />

        <div className="flex-1 min-h-0 grid grid-cols-12 gap-3 overflow-hidden">
          {/* Left Column: Interactive Wheel */}
          <Card padding="sm" className="col-span-6 h-full min-h-0 flex flex-col items-center justify-between gap-2 overflow-hidden">
            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center">
              {/* Top Pointer Peg */}
              <div className="absolute top-1 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
                <div className="w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-t-[16px] border-t-[#F05A1A] drop-shadow-sm" />
              </div>

              <svg
                viewBox="0 0 320 320"
                className="max-h-full max-w-full aspect-square select-none"
                aria-label="Daily lucky spin wheel"
              >
                <circle cx="160" cy="160" r="152" fill="#111111" />
                <circle cx="160" cy="160" r="144" fill="#ECECEE" />

                <g transform={`rotate(${rotationDeg.toFixed(2)} 160 160)`}>
                  {wheel.slices.map((slice, idx) => {
                    const startDeg = idx * 45;
                    const endDeg = startDeg + 45;
                    const midDeg = startDeg + 22.5;
                    const path = buildWedgePath(160, 160, 140, startDeg, endDeg);

                    return (
                      <g key={slice.id}>
                        <path
                          d={path}
                          fill={slice.color}
                          stroke="#111111"
                          strokeWidth="1.5"
                        />
                        <g transform={`rotate(${midDeg} 160 160)`}>
                          <text
                            x="160"
                            y="58"
                            textAnchor="middle"
                            fill={slice.textColor}
                            fontSize="12.5"
                            fontWeight="700"
                            fontFamily="system-ui, -apple-system, sans-serif"
                          >
                            {slice.shortLabel}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>

                {/* Outer rim brass pegs */}
                {Array.from({ length: 8 }).map((_, i) => {
                  const [px, py] = polarToSvg(160, 160, 147, i * 45);
                  return (
                    <circle
                      key={i}
                      cx={px}
                      cy={py}
                      r="3"
                      fill="#FFFFFF"
                      opacity="0.85"
                    />
                  );
                })}

                {/* Center Hub */}
                <circle cx="160" cy="160" r="30" fill="#111111" stroke="#FFFFFF" strokeWidth="3" />
                <circle cx="160" cy="160" r="11" fill="#F05A1A" />
              </svg>
            </div>

            <div className="w-full flex items-center justify-between gap-3 shrink-0 pt-1">
              <div className="text-[11px] text-[#8A8A8E] leading-tight">
                {canFree
                  ? '1 free daily spin available today'
                  : prog.inventory.spinTokens > 0
                  ? `Using bonus token (${prog.inventory.spinTokens} left)`
                  : 'Daily spin claimed · Earn extra tokens in Events & Clubs'}
              </div>
              <Button
                variant={canFree || prog.inventory.spinTokens > 0 ? 'primary' : 'secondary'}
                disabled={!canSpin}
                onClick={handleSpin}
                icon={<Sparkles className="w-4 h-4" strokeWidth={1.75} />}
                className="min-h-[42px] h-compact:min-h-[38px] shrink-0"
              >
                {spinning
                  ? 'Spinning...'
                  : canFree
                  ? 'Spin free today'
                  : prog.inventory.spinTokens > 0
                  ? `Spin (${prog.inventory.spinTokens})`
                  : 'Claimed today'}
              </Button>
            </div>
          </Card>

          {/* Right Column: Today's Rotating Theme + Rewards Breakdown */}
          <div className="col-span-6 h-full min-h-0 flex flex-col gap-2.5 h-compact:gap-2 overflow-hidden">
            <div className="rounded-[20px] bg-[#111111] text-white p-3.5 h-compact:p-3 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F05A1A] text-white text-[10px] font-semibold">
                    Today&apos;s wheel
                  </span>
                  <span className="text-[11px] text-white/70 font-num">{wheel.dayKey}</span>
                </div>
                <h2 className="text-[17px] h-compact:text-[15px] font-bold truncate mt-1">
                  {wheel.themeTitle}
                </h2>
                <p className="text-[11px] text-white/75 truncate">{wheel.themeSubtitle}</p>
              </div>
            </div>

            <Card padding="sm" className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
              <div className="flex items-center justify-between shrink-0">
                <span className="text-[13px] font-semibold text-[#111111]">
                  8 rewards on today&apos;s board
                </span>
                <span className="text-[11px] text-[#8A8A8E]">Rotates daily at midnight</span>
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-2 gap-1.5 overflow-y-auto custom-scroll pr-0.5">
                {wheel.slices.map((slice) => {
                  const Icon = sliceIcon(slice.kind);
                  const pct = Math.max(1, Math.round((slice.weight / totalWeight) * 100));
                  return (
                    <div
                      key={slice.id}
                      className="rounded-[12px] bg-[#F9F9FB] border border-[#ECECEE] px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border border-black/10"
                          style={{ backgroundColor: slice.color, color: slice.textColor }}
                        >
                          <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold text-[#111111] truncate">
                            {slice.label}
                          </div>
                          <div className="text-[10px] font-num text-[#8A8A8E]">{pct}% chance</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-1.5 border-t border-[#ECECEE] flex items-center justify-between gap-2 text-[11px] shrink-0">
                <span className="text-[#8A8A8E]">Tomorrow&apos;s theme:</span>
                <span className="font-semibold text-[#111111] truncate">
                  {tomorrowWheel.themeTitle}
                </span>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Reward Celebration Modal */}
      {spinResult && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-[22px] bg-white border border-[#ECECEE] p-5 text-center space-y-3 animate-card-enter">
            <div className="w-12 h-12 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#F05A1A] uppercase tracking-wider">
                {spinResult.usedFreeSpin ? 'Daily spin reward' : 'Bonus spin reward'}
              </div>
              <h3 className="text-[20px] font-bold text-[#111111] mt-1">
                {spinResult.headline}
              </h3>
              <p className="text-[12px] text-[#8A8A8E] mt-1">{spinResult.detail}</p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
