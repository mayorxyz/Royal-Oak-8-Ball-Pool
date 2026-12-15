import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Lock,
  Star,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getChampionships } from '../modes/championships';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import {
  Chip,
  FullTableCardCanvas,
  NavRail,
  TABLE_ASPECT,
  getTableCardGeometry,
  useSwipeGuard,
} from './components';

const TITLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Audiowide&family=Bangers&family=Bungee&family=Cinzel:wght@900&family=Lobster&family=Monoton&family=Permanent+Marker&family=Rye&family=Press+Start+2P&display=swap';

/* One lettering style and line per table, in carousel order. */
const TABLE_TEXT: Array<{ line: string; style: React.CSSProperties }> = [
  { line: 'Every legend starts here', style: { fontFamily: "'Bangers', cursive", color: '#FFE14D', letterSpacing: '0.06em', textShadow: '3px 3px 0 #111' } },
  { line: 'The house is watching', style: { fontFamily: "'Lobster', cursive", color: '#FFFFFF', textShadow: '0 3px 0 #B8321F' } },
  { line: 'Gold or go home', style: { fontFamily: "'Cinzel', serif", fontWeight: 900, color: '#F6D27A', textTransform: 'uppercase', textShadow: '0 2px 8px #000' } },
  { line: 'Lights on, nerves off', style: { fontFamily: "'Monoton', cursive", color: '#7DF9FF', textTransform: 'uppercase', textShadow: '0 0 10px #00C8FF' } },
  { line: 'High noon at the rail', style: { fontFamily: "'Rye', serif", color: '#FFE8C2', textShadow: '2px 3px 0 #5A2A0C' } },
  { line: 'Call it, then sink it', style: { fontFamily: "'Permanent Marker', cursive", color: '#FFFFFF', transform: 'rotate(-3deg)', textShadow: '2px 2px 0 #E0342B' } },
  { line: 'Precision beats power', style: { fontFamily: "'Audiowide', sans-serif", color: '#C9FF4D', textTransform: 'uppercase', textShadow: '0 2px 6px #000' } },
  { line: 'Black tie, cold blood', style: { fontFamily: "'Abril Fatface', serif", color: '#F4EAD5', letterSpacing: '0.02em', textShadow: '0 4px 10px #000' } },
  { line: 'No room for a miss', style: { fontFamily: "'Bungee', sans-serif", color: '#FF7A3D', textShadow: '2px 2px 0 #2A0A00' } },
  { line: 'The final boss break', style: { fontFamily: "'Press Start 2P', monospace", fontSize: '0.7em', lineHeight: 1.5, color: '#FF66C4', textShadow: '3px 3px 0 #2B0A3D' } },
];

export const ChampionshipScreen: React.FC = () => {
  const { navigate, startChampionship } = useGameStore();
  const prog = useProgressionStore();
  const championships = useMemo(
    () => getChampionships().filter((c) => c.name !== 'Steel Ball Championship'),
    []
  );
  const swipeGuard = useSwipeGuard();

  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [cardOffsets, setCardOffsets] = useState<number[]>([]);
  const [cardBox, setCardBox] = useState<{ width: number; height: number; vertical: boolean }>({
    width: 480,
    height: 264,
    vertical: false,
  });
  const [scrollerWidth, setScrollerWidth] = useState<number>(640);

  const unlockedCount = championships.filter(
    (c) => prog.getChampionshipRecord(c.id).unlocked
  ).length;
  const totalStars = championships.reduce(
    (acc, c) => acc + prog.getChampionshipRecord(c.id).stars,
    0
  );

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
        const maxW = Math.min(rect.width - 32, 330);
        const maxH = Math.min(rect.height * 0.9, 470);
        height = Math.min(maxH, Math.round(maxW * TABLE_ASPECT));
        width = Math.round(height / TABLE_ASPECT);
        if (width > maxW) {
          width = maxW;
          height = Math.round(width * TABLE_ASPECT);
        }
      } else {
        const maxH = Math.min(rect.height * 0.92, 400);
        const maxW = Math.min(rect.width - 40, 720);
        width = Math.min(maxW, Math.round(maxH * TABLE_ASPECT));
        height = Math.round(width / TABLE_ASPECT);
      }

      setCardBox({
        width: Math.max(180, Math.round(width)),
        height: Math.max(150, Math.round(height)),
        vertical: isPortrait,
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
    const clamped = Math.max(0, Math.min(championships.length - 1, index));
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

  const stepChampionship = (dir: -1 | 1) => {
    soundEngine.playUiTap();
    scrollToIndex(selectedIdx + dir);
  };

  const activeChamp = championships[selectedIdx];

  // Exact geometry matching the rendered table sprite so overlays stay cleanly inside the baize felt
  const { cornerRadius, feltPadX, feltPadY } = getTableCardGeometry(
    cardBox.width,
    cardBox.height,
    cardBox.vertical
  );

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <link rel="stylesheet" href={TITLE_FONTS_URL} />
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        {/* Crisp Game HUD Header */}
        <header className="flex items-center justify-between gap-2 px-1 pt-0.5 shrink-0 min-h-[44px]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback hit-expand w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shadow-xs shrink-0 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(14px,3.2dvw,19px)] font-black tracking-tight uppercase text-[#111111] leading-none truncate">
                Championships
              </h1>
              <p className="hidden md:block text-[12px] text-[#6E6E74] mt-0.5 leading-none truncate">
                {activeChamp
                  ? `Tap ${activeChamp.name} table to start match`
                  : 'Select a championship table'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Chip
              variant="neutral"
              className="hidden min-[420px]:inline-flex py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111] shadow-2xs"
            >
              <Trophy className="w-3.5 h-3.5 text-[#D9820B]" strokeWidth={2} />
              <span className="font-num font-bold text-[12px]">
                {unlockedCount}/{championships.length}
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111] shadow-2xs"
            >
              <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={2} />
              <span className="font-num font-bold text-[12px]">{totalStars}</span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111] shadow-2xs"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
              <span className="font-num font-bold text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        </header>

        {/* Main Pool Table Carousel Stage */}
        <div
          className="relative flex-1 min-h-0 w-full rounded-[22px] bg-gradient-to-b from-white/85 to-[#E6E6EB]/85 border border-[#DFDFE5] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] flex items-center overflow-hidden"
          style={{ perspective: '1100px' }}
        >
          {/* Soft overhead arena light */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-44 rounded-full bg-white/80 blur-2xl"
          />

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
            {championships.map((champ, idx) => {
              const rec = prog.getChampionshipRecord(champ.id);
              const lockReason = prog.getChampionshipUnlockReason(champ.id);
              const unlocked = rec.unlocked;
              const target = champ.starsToUnlockNext;
              const pct = Math.max(0, Math.min(100, Math.round((rec.stars / Math.max(1, target)) * 100)));
              const maxed = rec.stars >= target;

              const offset = cardOffsets[idx] ?? idx;
              const absOffset = Math.min(Math.abs(offset), 2.5);
              const isSelected = idx === selectedIdx && absOffset < 0.45;

              const scale = Math.max(0.84, 1 - absOffset * 0.12);
              const rotateY = Math.max(-20, Math.min(20, -offset * 14));
              const translateZ = -absOffset * 80;
              const translateY = absOffset * 4;
              const opacity = Math.max(0.7, 1 - absOffset * 0.18);

              const text = TABLE_TEXT[idx % TABLE_TEXT.length];

              const handleCardActivate = () => {
                soundEngine.playUiTap();
                if (!isSelected) {
                  scrollToIndex(idx);
                  return;
                }
                if (unlocked) {
                  startChampionship(champ.id);
                }
              };

              return (
                <div
                  key={champ.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  role="button"
                  tabIndex={0}
                  onClick={handleCardActivate}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardActivate();
                    }
                  }}
                  style={{
                    width: `${cardBox.width}px`,
                    height: `${cardBox.height}px`,
                    borderRadius: `${cornerRadius}px`,
                    transform: `perspective(1100px) translate3d(0, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex: Math.round(20 - absOffset * 5),
                    boxShadow: isSelected
                      ? '0 0 0 2.5px #F05A1A, 0 20px 38px -10px rgba(0, 0, 0, 0.48)'
                      : '0 12px 24px -8px rgba(0, 0, 0, 0.34)',
                  }}
                  className={`group relative shrink-0 snap-center transition-[box-shadow,transform] duration-200 will-change-transform select-none ${
                    unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                  }`}
                >
                  {/* Actual Main Game Table Skin */}
                  <FullTableCardCanvas
                    skin={champ.tableSkin}
                    width={cardBox.width}
                    height={cardBox.height}
                    vertical={cardBox.vertical}
                  />

                  {/* Championship Details Strictly Inside the Felt Bed (Rails & Pockets Uncovered) */}
                  <div
                    style={{
                      top: `${feltPadY}px`,
                      bottom: `${feltPadY}px`,
                      left: `${feltPadX}px`,
                      right: `${feltPadX}px`,
                    }}
                    className="absolute flex flex-col justify-between p-2.5 sm:p-3.5 h-short:p-1.5 text-white rounded-[8px] overflow-hidden"
                  >
                    {/* Light felt legibility scrim */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/55"
                    />

                    {/* Top Felt Row: Stage + Ruleset & Star Progress */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-black/45 backdrop-blur-xs border border-white/15 text-[12px] font-num font-extrabold tracking-wider uppercase text-amber-200 shadow-sm">
                        #{champ.index} · {champ.gameType === 'nineBall' ? '9-Ball' : '8-Ball'}
                      </span>

                      <span className="px-2.5 py-0.5 rounded-md bg-black/45 backdrop-blur-xs border border-white/15 text-[12px] font-num font-extrabold text-white inline-flex items-center gap-1 shadow-sm">
                        <Star
                          className="w-3.5 h-3.5 text-amber-300 fill-amber-300"
                          strokeWidth={2}
                        />
                        {rec.stars}/{target}
                      </span>
                    </div>

                    {/* Center Stylized Championship Title & Table Metadata */}
                    <div className="relative z-10 my-auto text-center px-2">
                      <div className="text-[12px] h-short:hidden font-bold uppercase tracking-[0.14em] text-white/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                        {champ.tableSkin.name}
                      </div>
                      <h3 className="mt-1 text-[clamp(20px,3.6dvw,28px)] h-short:text-[18px] leading-tight line-clamp-2">
                        <span className="inline-block" style={text.style}>
                          {champ.name}
                        </span>
                      </h3>
                      <div className="mt-1 text-[12px] font-bold italic text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] truncate">
                        {maxed ? 'Championship cleared' : text.line}
                      </div>
                    </div>

                    {/* Bottom Felt Row: Tap Prompt & Progress Bar */}
                    <div className="relative z-10 space-y-1.5">
                      <div className="flex items-center justify-between text-[12px] font-num font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                        <span>
                          {unlocked
                            ? isSelected
                              ? maxed
                                ? 'Tap table · Coin match'
                                : 'Tap table to play'
                              : 'Tap to center'
                            : 'Locked'}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-black/45 overflow-hidden border border-white/15">
                        <div
                          className="h-full rounded-full bg-[#F05A1A] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Lock Overlay Inside Felt Bed so Table Rails & Pockets Remain Visible */}
                    {!unlocked && (
                      <div className="absolute inset-0 z-20 bg-black/68 backdrop-blur-[1.5px] flex flex-col items-center justify-center gap-1.5 px-4 text-center rounded-[8px]">
                        <div className="w-10 h-10 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
                          <Lock className="w-4 h-4 text-amber-300" strokeWidth={2.2} />
                        </div>
                        <span className="text-[12px] font-bold text-white drop-shadow line-clamp-2">
                          {lockReason ?? 'Locked Championship'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Previous championship"
            disabled={selectedIdx === 0}
            onClick={() => stepChampionship(-1)}
            className="hit-expand absolute left-2 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shadow-sm transition-colors disabled:opacity-25 disabled:cursor-default"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={2.4} />
          </button>
          <button
            type="button"
            aria-label="Next championship"
            disabled={selectedIdx === championships.length - 1}
            onClick={() => stepChampionship(1)}
            className="hit-expand absolute right-2 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shadow-sm transition-colors disabled:opacity-25 disabled:cursor-default"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
          </button>
        </div>

        {/* Active Card Position Indicator */}
        <div
          aria-hidden="true"
          className="shrink-0 flex items-center justify-center gap-1.5 py-0.5 pointer-events-none"
        >
          {championships.map((champ, idx) => (
            <span
              key={champ.id}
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