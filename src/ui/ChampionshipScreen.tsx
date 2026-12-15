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
import { Chip, NavRail, useSwipeGuard } from './components';
import { TablePreviewCanvas } from './shop/ShopPreviewCanvas';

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
  const [scrollerBox, setScrollerBox] = useState<{ width: number; height: number }>({
    width: 640,
    height: 260,
  });

  const unlockedCount = championships.filter(
    (c) => prog.getChampionshipRecord(c.id).unlocked
  ).length;
  const totalStars = championships.reduce(
    (acc, c) => acc + prog.getChampionshipRecord(c.id).stars,
    0
  );

  const isCompactPortrait = scrollerBox.width < 520 && scrollerBox.height >= 360;
  const isHorizontalMobile = scrollerBox.height < 380;

  const cardWidth = useMemo(() => {
    if (scrollerBox.width <= 0) return 300;
    if (isCompactPortrait) {
      return Math.round(Math.max(236, Math.min(310, scrollerBox.width * 0.8)));
    }
    const heightRatio = isHorizontalMobile ? 1.42 : 1.22;
    const heightDriven = scrollerBox.height > 0 ? scrollerBox.height * 0.88 * heightRatio : 320;
    return Math.round(
      Math.max(244, Math.min(368, scrollerBox.width * (isHorizontalMobile ? 0.45 : 0.36), heightDriven))
    );
  }, [scrollerBox.width, scrollerBox.height, isCompactPortrait, isHorizontalMobile]);

  const sidePadding = Math.max(12, Math.round(scrollerBox.width / 2 - cardWidth / 2));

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
      const step = Math.max(rect.width + 16, 1);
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
      if (rect.width > 0 && rect.height > 0) {
        setScrollerBox({ width: rect.width, height: rect.height });
      }
      update3DTransforms();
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

  const stepChampionship = (dir: -1 | 1) => {
    soundEngine.playUiTap();
    scrollToIndex(selectedIdx + dir);
  };

  const activeChamp = championships[selectedIdx];

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        {/* Crisp Game HUD Header */}
        <header className="flex items-center justify-between gap-2 px-1 pt-0.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shadow-xs shrink-0 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(15px,2.1dvw,19px)] font-black tracking-tight uppercase text-[#111111] leading-none truncate">
                Championships
              </h1>
              <p className="hidden md:block text-[11px] text-[#6E6E74] mt-0.5 leading-none truncate">
                {activeChamp
                  ? `Tap ${activeChamp.name} table to start match`
                  : 'Select a championship table'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111] shadow-2xs"
            >
              <Trophy className="w-3.5 h-3.5 text-[#D9820B]" strokeWidth={2} />
              <span className="font-num font-bold text-[11px] sm:text-[12px]">
                {unlockedCount}/{championships.length}
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111] shadow-2xs"
            >
              <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={2} />
              <span className="font-num font-bold text-[11px] sm:text-[12px]">{totalStars}</span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111] shadow-2xs"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
              <span className="font-num font-bold text-[11px] sm:text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        </header>

        {/* Light Arcade Stage with Table-Shaped Cards */}
        <div
          className="relative flex-1 min-h-0 w-full rounded-[22px] bg-gradient-to-b from-white/85 to-[#E6E6EB]/85 border border-[#DFDFE5] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] flex items-center overflow-hidden"
          style={{ perspective: '1050px' }}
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
            className="w-full h-full flex items-center gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar py-2"
          >
            {championships.map((champ, idx) => {
              const rec = prog.getChampionshipRecord(champ.id);
              const lockReason = prog.getChampionshipUnlockReason(champ.id);
              const unlocked = rec.unlocked;
              const target = champ.starsToUnlockNext;
              const pct = Math.max(0, Math.min(100, Math.round((rec.stars / target) * 100)));
              const maxed = rec.stars >= target;

              const offset = cardOffsets[idx] ?? idx;
              const absOffset = Math.min(Math.abs(offset), 2.5);
              const isSelected = idx === selectedIdx && absOffset < 0.45;

              const scale = Math.max(0.78, 1 - absOffset * 0.13);
              const rotateY = Math.max(-20, Math.min(20, -offset * 12));
              const translateZ = -absOffset * 38;
              const opacity = Math.max(0.64, 1 - absOffset * 0.2);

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
                    width: `${cardWidth}px`,
                    transform: `perspective(1050px) translate3d(0, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex: Math.round(20 - absOffset * 5),
                  }}
                  className={`group relative h-full max-h-[340px] landscape:max-h-[262px] shrink-0 snap-center rounded-[28px] p-2.5 sm:p-3 flex flex-col justify-between transition-[box-shadow,border-color,transform] duration-200 will-change-transform overflow-hidden select-none ${
                    unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                  } ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#784321] via-[#5A3015] to-[#3E1F0C] border-2 border-[#F05A1A] ring-3 ring-[#F05A1A]/25 shadow-[0_14px_28px_rgba(17,17,17,0.28)]'
                      : 'bg-gradient-to-b from-[#5E361C] to-[#3B200F] border border-[#8D5A38]/60 shadow-[0_8px_18px_rgba(17,17,17,0.16)]'
                  }`}
                >
                  {/* Brass-Trimmed Corner & Side Pockets */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute top-1.5 left-1.5 w-3.5 h-3.5 rounded-full bg-[#121614] border-[1.5px] border-[#D8A34A] shadow-inner"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-[#121614] border-[1.5px] border-[#D8A34A] shadow-inner"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 w-4 h-2.5 rounded-b-full bg-[#121614] border-x border-b border-[#D8A34A]"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-1.5 left-1.5 w-3.5 h-3.5 rounded-full bg-[#121614] border-[1.5px] border-[#D8A34A] shadow-inner"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-[#121614] border-[1.5px] border-[#D8A34A] shadow-inner"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-2.5 rounded-t-full bg-[#121614] border-x border-t border-[#D8A34A]"
                  />

                  {/* Baize Felt Surface with Table Markings & Championship Info */}
                  <div className="relative flex-1 min-h-0 w-full rounded-[18px] bg-gradient-to-b from-[#1B633F] via-[#155233] to-[#104128] border-2 border-[#2D8257] shadow-[inset_0_3px_12px_rgba(0,0,0,0.55)] overflow-hidden flex flex-col justify-between p-2.5 sm:p-3 text-white">
                    {/* Subtle Table Texture Layer */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 opacity-20 flex items-center justify-center scale-125"
                    >
                      <TablePreviewCanvas table={champ.tableSkin} compact />
                    </div>

                    {/* Subtle Baize Table Markings */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-3 rounded-[12px] border border-white/10"
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-y-3 left-1/2 -translate-x-1/2 w-px bg-white/10"
                    />

                    {/* Top Felt Row: Stage + Ruleset & Star Progress */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-black/30 border border-white/15 text-[10px] sm:text-[11px] font-num font-extrabold tracking-wider uppercase text-amber-200">
                        #{champ.index} · {champ.gameType === 'nineBall' ? '9-Ball' : '8-Ball'}
                      </span>

                      <span className="px-2 py-0.5 rounded-md bg-black/30 border border-white/15 text-[11px] font-num font-extrabold text-white inline-flex items-center gap-1">
                        <Star
                          className="w-3 h-3 text-amber-300 fill-amber-300"
                          strokeWidth={2}
                        />
                        {rec.stars}/{target}
                      </span>
                    </div>

                    {/* Center Stylized Championship Title & Table Metadata */}
                    <div className="relative z-10 my-auto text-center px-1">
                      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100/80">
                        {champ.tableSkin.name}
                      </div>
                      <h3
                        className="mt-0.5 text-[clamp(16px,2.4vw,22px)] font-black tracking-tight uppercase leading-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] line-clamp-2"
                        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                      >
                        {champ.name}
                      </h3>
                      <div className="mt-1 inline-block text-[10px] font-bold uppercase tracking-widest text-amber-200">
                        {maxed ? 'Championship Cleared' : `${champ.tableSkin.rarity} Table`}
                      </div>
                    </div>

                    {/* Bottom Felt Row: Tap Prompt & Progress Bar */}
                    <div className="relative z-10 space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-num font-bold text-white/90">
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
                      <div className="h-1.5 w-full rounded-full bg-black/40 overflow-hidden border border-white/10">
                        <div
                          className="h-full rounded-full bg-[#F05A1A] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Lock Overlay */}
                    {!unlocked && (
                      <div className="absolute inset-0 z-20 bg-[#0E1C14]/82 backdrop-blur-[1.5px] flex flex-col items-center justify-center gap-1 px-4 text-center">
                        <div className="w-8 h-8 rounded-full bg-white/12 border border-white/20 flex items-center justify-center">
                          <Lock className="w-4 h-4 text-amber-300" strokeWidth={2.2} />
                        </div>
                        <span className="text-[11px] font-bold text-white line-clamp-2">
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
            className="absolute left-1.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shadow-sm transition-colors disabled:opacity-25 disabled:cursor-default"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={2.4} />
          </button>
          <button
            type="button"
            aria-label="Next championship"
            disabled={selectedIdx === championships.length - 1}
            onClick={() => stepChampionship(1)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shadow-sm transition-colors disabled:opacity-25 disabled:cursor-default"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </div>
  );
};