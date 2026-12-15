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

const ROUND_LABELS = ['Round of 16', 'Quarterfinal', 'Semifinal', 'Final'];

/* Table scene in the event's own felt: diamond rack for 9-ball, triangle for 8-ball,
   plus a cup for bracket events. */
const EventArt: React.FC<{ felt: string; nine: boolean; cup: boolean }> = ({ felt, nine, cup }) => {
  const rows = nine ? [1, 2, 3, 2, 1] : [1, 2, 3, 4, 5];
  const colors = ['#F7C600', '#1F5FD6', '#E0342B', '#6B2FA0', '#F26B1D', '#12894A', '#8E1F2F', '#111111'];
  let n = 0;
  return (
    <svg viewBox="3 0 120 120" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <rect width="130" height="120" fill={felt} />
      <ellipse cx="60" cy="50" rx="56" ry="50" fill="#fff" opacity="0.1" />
      {rows.map((count, row) =>
        Array.from({ length: count }, (_, i) => {
          const x = 42 + row * 10.5;
          const y = 60 + (i - (count - 1) / 2) * 12;
          return <circle key={`${row}-${i}`} cx={x} cy={y} r="5.8" fill={colors[n++ % colors.length]} stroke="#000" strokeOpacity="0.25" />;
        })
      )}
      <circle cx="62" cy="96" r="5.8" fill="#fff" />
      {cup && (
        <g transform="translate(60 14)" fill="#F2C14E">
          <path d="M-10 0H10V6C10 13 5 17 0 17S-10 13 -10 6Z" />
          <path d="M-10 3h-5c0 6 3 8 7 8M10 3h5c0 6-3 8-7 8" fill="none" stroke="#F2C14E" strokeWidth="2" />
          <path d="M-2 16h4v6h5v3H-7v-3h5z" />
        </g>
      )}
    </svg>
  );
};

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

    const scrollerCenter = scroller.scrollLeft + scroller.clientWidth / 2;

    let closestIdx = 0;
    let minAbsDist = Infinity;

    const offsets = cardRefs.current.map((cardEl, idx) => {
      if (!cardEl) return 0;
      const cardCenter = cardEl.offsetLeft + cardEl.offsetWidth / 2;
      const step = Math.max(cardEl.offsetWidth + 12, 1);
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
        height = Math.min(rect.height * 0.94, 460);
      } else {
        height = Math.min(rect.height * 0.96, 340);
        width = Math.min(rect.width - 36, Math.max(rect.width * 0.7, 300), 540);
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
    const scroller = scrollerRef.current;
    const cardEl = cardRefs.current[clamped];
    if (scroller && cardEl) {
      scroller.scrollTo({
        left: cardEl.offsetLeft + cardEl.offsetWidth / 2 - scroller.clientWidth / 2,
        behavior: 'smooth',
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
                <span className="hidden sm:inline"> {prog.inventory.eventTrophies.length === 1 ? 'trophy' : 'trophies'}</span>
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
            className="relative w-full h-full flex items-center gap-3 sm:gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar py-1"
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
                    if (isSelected) return;
                    soundEngine.playUiTap();
                    scrollToIndex(idx);
                  }}
                  style={{
                    width: `${cardBox.width}px`,
                    height: `${cardBox.height}px`,
                    transform: `perspective(1100px) translate3d(0, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex: Math.round(20 - absOffset * 5),
                  }}
                  className={`shrink-0 snap-center rounded-[22px] p-2 flex portrait:flex-col gap-2 sm:gap-3 transition-[box-shadow,border-color] duration-200 will-change-transform cursor-pointer border-2 overflow-hidden text-white ${
                    isSelected
                      ? 'bg-[#121318] border-[#F05A1A] ring-2 ring-[#F05A1A]/35 shadow-lg'
                      : 'bg-[#1A1C23] border-white/10 shadow-sm'
                  }`}
                >
                  <div className="relative rounded-[16px] overflow-hidden portrait:flex-1 portrait:min-h-[96px] landscape:w-[36%] shrink-0 portrait:shrink">
                    <EventArt
                      felt={table.feltPrimary}
                      nine={ev.poolVariant === 'nineBall'}
                      cup={ev.bracketRounds > 1}
                    />
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-[#F05A1A] text-[11px] font-bold">
                      {ev.cadenceLabel}
                    </span>
                    <span className="absolute bottom-2 inset-x-2 rounded-[8px] bg-black/55 px-2 py-0.5 text-[11px] font-medium text-center truncate">
                      {table.name}
                    </span>
                  </div>

                  <div className="min-w-0 min-h-0 flex-1 portrait:flex-none flex flex-col justify-between gap-1.5 px-1 py-0.5">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-num">
                        <span className="inline-flex items-center gap-1 text-white/80 truncate">
                          <Clock className="w-3 h-3 text-[#F05A1A] shrink-0" strokeWidth={2} />
                          {ev.endsInLabel}
                        </span>
                        {claimable > 0 && (
                          <span className="px-2 rounded-full bg-[#FFF1EA] text-[#F05A1A] font-bold shrink-0">
                            {claimable} reward{claimable > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <h2 className="text-[17px] font-bold tracking-tight truncate">{ev.title}</h2>
                      <p className="text-[12px] text-white/70 truncate h-short:hidden">{ev.subtitle}</p>
                      <p className="text-[11px] text-white/80 font-num truncate">
                        {ev.poolVariant === 'nineBall' ? '9-Ball' : '8-Ball'} · {ev.shotTimeSec}s shots ·{' '}
                        {ev.winCoinMultiplier}x coins
                      </p>
                    </div>

                    {ev.bracketRounds > 1 ? (
                      <div className="rounded-[12px] bg-white/6 px-2 py-1 min-w-0">
                        <Stepper
                          dark
                          steps={ROUND_LABELS.slice(-ev.bracketRounds).map((label, i) => ({
                            label,
                            status:
                              rec.bracketRound > i + 1
                                ? ('done' as const)
                                : rec.bracketRound === i + 1
                                ? ('active' as const)
                                : ('pending' as const),
                          }))}
                        />
                      </div>
                    ) : (
                      <div className="rounded-[12px] bg-white/6 px-2.5 py-1.5 text-[12px] leading-snug text-white/80 line-clamp-2">
                        {ev.rulesNote}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                      <div className="min-w-0 text-[12px]">
                        <div className="text-white/85 truncate">
                          vs <strong className="text-white">{opp}</strong>{' '}
                          <span className="capitalize">({tier})</span>
                        </div>
                        <div className="flex items-center gap-1 text-white/70 min-w-0">
                          <Award
                            className={`w-3.5 h-3.5 shrink-0 ${rec.trophyEarned ? 'text-[#F05A1A]' : 'text-white/50'}`}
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
                          if (!isSelected) scrollToIndex(idx);
                          else startEventMatch(ev.id);
                        }}
                        className="press-feedback shrink-0 min-h-[44px] px-4 rounded-[12px] bg-[#F05A1A] hover:bg-[#E14F12] text-white font-bold text-[13px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {isSelected && <Play className="w-3.5 h-3.5 fill-white" strokeWidth={2} />}
                        <span>{isSelected ? 'Play' : 'View'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Card Position Indicator */}
        <div
          aria-hidden="true"
          className="hidden shrink-0 items-center justify-center gap-1.5 py-0.5 pointer-events-none"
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