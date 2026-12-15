import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  ChevronLeft,
  Clock,
  Coins,
  Play,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getTableSkin } from '../data/skins';
import {
  getEffectiveEventBotName,
  getEffectiveEventTier,
  getLiveEvents,
} from '../modes/events';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Chip, NavRail, Stepper, useSwipeGuard } from './components';

export const EventsScreen: React.FC = () => {
  const { navigate, startEventMatch } = useGameStore();
  const prog = useProgressionStore();
  const swipeGuard = useSwipeGuard();

  const events = useMemo(() => getLiveEvents(), []);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [cardOffsets, setCardOffsets] = useState<number[]>([]);
  const [scrollerWidth, setScrollerWidth] = useState<number>(640);
  const [cardBox, setCardBox] = useState<{ width: number; height: number }>({
    width: 340,
    height: 300,
  });

  const sidePadding = Math.max(12, Math.round(scrollerWidth / 2 - cardBox.width / 2));

  const update3DTransforms = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const scrollerCenter = scrollerRect.left + scrollerRect.width / 2;

    let closestIdx = 0;
    let minAbsDist = Infinity;

    const offsets = cardRefs.current.map((cardEl, idx) => {
      if (!cardEl) return 0;
      const rect = cardEl.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const step = Math.max(rect.width + 12, 1);
      const normalized = (cardCenter - scrollerCenter) / step;

      const absDist = Math.abs(normalized);
      if (absDist < minAbsDist) {
        minAbsDist = absDist;
        closestIdx = idx;
      }
      return normalized;
    });

    setCardOffsets(offsets);
    setSelectedIdx(closestIdx);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const measure = () => {
      const rect = scroller.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      setScrollerWidth(rect.width);
      const isPortrait = rect.height > rect.width * 1.02;
      let width: number;
      let height: number;

      if (isPortrait) {
        width = Math.min(rect.width - 28, Math.max(260, rect.width * 0.84), 390);
        height = Math.min(rect.height * 0.9, Math.max(width * 1.32, 360), 440);
      } else {
        height = Math.min(rect.height * 0.94, 420);
        const targetWidth = Math.max(height * 1.26, 300);
        width = Math.min(rect.width - 36, Math.max(rect.width * 0.64, 280), targetWidth, 430);
      }

      setCardBox({
        width: Math.max(180, Math.round(width)),
        height: Math.max(150, Math.round(height)),
      });
      window.requestAnimationFrame(update3DTransforms);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [update3DTransforms]);

  const scrollToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(events.length - 1, index));
    const cardEl = cardRefs.current[clamped];
    if (cardEl) {
      cardEl.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
    setSelectedIdx(clamped);
  };

  return (
    <div className="h-dvh w-dvw bg-[#ECECEF] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 overflow-hidden">
        {/* Top Bar */}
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
                Live Events
              </h1>
              <p className="hidden sm:block text-[12px] text-[#7A7A82] mt-1 leading-none truncate">
                Scroll left &amp; right to browse active cups
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E2E2E7]"
            >
              <Trophy className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">
                {prog.inventory.eventTrophies.length}
                <span className="hidden sm:inline"> trophies</span>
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

        {/* Center 3D Horizontal Event Stage */}
        <div
          className="relative flex-1 min-h-0 w-full flex items-center overflow-hidden"
          style={{ perspective: '1100px' }}
        >
          <div
            ref={scrollerRef}
            onScroll={update3DTransforms}
            {...swipeGuard}
            style={{
              transformStyle: 'preserve-3d',
              paddingInline: `${sidePadding}px`,
            }}
            className="w-full h-full flex items-center gap-3 sm:gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar py-1"
          >
            {events.map((ev, idx) => {
              const rec = prog.getEventProgress(ev.id);
              const tier = getEffectiveEventTier(ev, rec.bracketRound);
              const opp = getEffectiveEventBotName(ev, rec.bracketRound);
              const table = getTableSkin(ev.tableSkinId);
              const claimable = ev.milestones.filter(
                (m) => rec.points >= m.pointsRequired && !rec.claimedMilestoneIds.includes(m.id)
              ).length;

              const offset = cardOffsets[idx] ?? idx;
              const absOffset = Math.min(Math.abs(offset), 2.5);
              const isSelected = idx === selectedIdx && absOffset < 0.45;

              const scale = Math.max(0.84, 1 - absOffset * 0.12);
              const rotateY = Math.max(-20, Math.min(20, -offset * 14));
              const translateZ = -absOffset * 80;
              const opacity = Math.max(0.68, 1 - absOffset * 0.18);

              return (
                <div
                  key={ev.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    soundEngine.playUiTap();
                    if (!isSelected) scrollToIndex(idx);
                  }}
                  style={{
                    width: `${cardBox.width}px`,
                    height: `${cardBox.height}px`,
                    transform: `perspective(1100px) translate3d(0, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex: Math.round(20 - absOffset * 5),
                  }}
                  className={`shrink-0 snap-center rounded-[22px] p-4 sm:p-5 h-compact:p-3 flex flex-col justify-between gap-2 transition-[box-shadow,border-color] duration-200 will-change-transform cursor-pointer border-2 relative overflow-y-auto custom-scroll ${
                    isSelected
                      ? 'bg-[#121318] text-white border-[#F05A1A] ring-2 ring-[#F05A1A]/35 shadow-lg'
                      : 'bg-[#1A1C23] text-white border-white/10 shadow-sm'
                  }`}
                >
                  {/* Subtle Felt Color Accent Bar */}
                  <div
                    className="absolute top-0 inset-x-0 h-1"
                    style={{ backgroundColor: table.feltPrimary }}
                    aria-hidden="true"
                  />

                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F05A1A] text-white text-[12px] font-bold shrink-0">
                        {ev.cadenceLabel}
                      </span>
                      <span className="text-[12px] text-white/75 font-num truncate">
                        {ev.poolVariant === 'nineBall' ? '9-Ball' : '8-Ball'} · {ev.shotTimeSec}s ·{' '}
                        {ev.winCoinMultiplier}x
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {claimable > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFF1EA] text-[#F05A1A] text-[12px] font-bold">
                          {claimable} reward{claimable > 1 ? 's' : ''}
                        </span>
                      )}
                      <span className="text-[12px] font-num text-white/80 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
                        {ev.endsInLabel}
                      </span>
                    </div>
                  </div>

                  {/* Title & Subtitle */}
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[clamp(16px,2.3dvw,20px)] font-bold tracking-tight truncate">
                        {ev.title}
                      </h2>
                      <div
                        className="px-2 py-1 rounded-[10px] bg-white/8 border border-white/10 flex items-center gap-1.5 shrink-0"
                        title={table.name}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: table.feltPrimary }}
                        />
                        <span className="text-[12px] font-medium text-white/85 max-w-[92px] truncate">
                          {table.name}
                        </span>
                      </div>
                    </div>
                    <p className="text-[12px] text-white/70 truncate mt-0.5">{ev.subtitle}</p>
                  </div>

                  {/* Bracket Stepper (if bracket event) or Rules Note */}
                  {ev.bracketRounds > 1 ? (
                    <div className="rounded-[12px] bg-white/6 px-2.5 py-1.5 shrink-0">
                      <Stepper
                        dark
                        steps={[
                          {
                            label: 'Quarterfinal',
                            status:
                              rec.bracketRound > 1
                                ? 'done'
                                : rec.bracketRound === 1
                                ? 'active'
                                : 'pending',
                          },
                          {
                            label: 'Semifinal',
                            status:
                              rec.bracketRound > 2
                                ? 'done'
                                : rec.bracketRound === 2
                                ? 'active'
                                : 'pending',
                          },
                          {
                            label: 'Final',
                            status: rec.bracketRound === 3 ? 'active' : 'pending',
                          },
                        ]}
                      />
                    </div>
                  ) : (
                    <div className="rounded-[12px] bg-white/6 px-3 py-1.5 text-[12px] text-white/80 truncate shrink-0">
                      {ev.rulesNote}
                    </div>
                  )}

                  {/* Matchup Info + Play Trigger */}
                  <div className="flex items-center justify-between gap-2.5 pt-1.5 border-t border-white/10 shrink-0">
                    <div className="min-w-0 space-y-0.5 text-[12px]">
                      <div className="text-white/85 truncate">
                        vs <strong className="text-white">{opp}</strong> ({tier})
                      </div>
                      <div className="text-white/70 inline-flex items-center gap-1 truncate max-w-full">
                        <Award
                          className={`w-3.5 h-3.5 shrink-0 ${
                            rec.trophyEarned ? 'text-[#F05A1A]' : 'text-white/50'
                          }`}
                          strokeWidth={2}
                        />
                        <span className="truncate">
                          {rec.trophyEarned ? `Won: ${ev.trophyName}` : ev.trophyName}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playUiTap();
                        if (!isSelected) {
                          scrollToIndex(idx);
                        } else {
                          startEventMatch(ev.id);
                        }
                      }}
                      className="press-feedback shrink-0 min-h-[44px] px-4 rounded-[12px] bg-[#F05A1A] hover:bg-[#E14F12] text-white font-bold text-[13px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" strokeWidth={2} />
                      <span>Play</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Card Position Indicator */}
        <div
          aria-hidden="true"
          className="shrink-0 flex items-center justify-center gap-1.5 py-0.5 pointer-events-none"
        >
          {events.map((ev, idx) => (
            <span
              key={ev.id}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === selectedIdx
                  ? 'w-5 bg-[#111111]/80'
                  : 'w-1.5 bg-[#111111]/25'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};