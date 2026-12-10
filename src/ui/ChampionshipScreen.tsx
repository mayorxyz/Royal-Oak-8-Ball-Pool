import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Lock,
  Play,
  Shield,
  Star,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  computeChampionshipDifficulty,
  getChampionships,
} from '../modes/championships';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Chip, NavRail, useSwipeGuard } from './components';
import { TablePreviewCanvas } from './shop/ShopPreviewCanvas';

export const ChampionshipScreen: React.FC = () => {
  const { navigate, startChampionship } = useGameStore();
  const prog = useProgressionStore();
  const championships = useMemo(() => getChampionships(), []);
  const swipeGuard = useSwipeGuard();

  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [cardOffsets, setCardOffsets] = useState<number[]>([]);

  const unlockedCount = championships.filter(
    (c) => prog.getChampionshipRecord(c.id).unlocked
  ).length;
  const totalStars = championships.reduce(
    (acc, c) => acc + prog.getChampionshipRecord(c.id).stars,
    0
  );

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
    update3DTransforms();
    window.addEventListener('resize', update3DTransforms);
    return () => window.removeEventListener('resize', update3DTransforms);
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

  const activeChamp = championships[selectedIdx] ?? championships[0];
  const activeRec = prog.getChampionshipRecord(activeChamp.id);
  const activeLockReason = prog.getChampionshipUnlockReason(activeChamp.id);
  const activeDiffPct = Math.round(
    computeChampionshipDifficulty(activeChamp.index, activeRec.matchesPlayed) * 100
  );

  return (
    <div className="h-dvh w-screen bg-[#EFEFF2] flex safe-area-landscape gap-2.5 overflow-hidden p-2">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 h-full flex flex-col gap-2 overflow-hidden">
        {/* Header Bar */}
        <header className="flex items-center justify-between gap-2 px-1 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-10 h-10 rounded-full bg-white border border-[#E4E4E8] text-[#111111] flex items-center justify-center cursor-pointer shadow-xs shrink-0"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(16px,2.2dvw,20px)] font-bold text-[#111111] tracking-tight leading-none">
                Championships
              </h1>
              <p className="text-[12px] text-[#7E7E84] mt-1 leading-none truncate">
                Swipe or scroll left &amp; right to select a championship
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E4E4E8]"
            >
              <Trophy className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">
                {unlockedCount}/{championships.length}
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E4E4E8]"
            >
              <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">{totalStars}</span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E4E4E8]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
            </Chip>
            <button
              type="button"
              aria-label="Scroll left"
              disabled={selectedIdx === 0}
              onClick={() => stepChampionship(-1)}
              className="press-feedback w-9 h-9 rounded-full bg-white border border-[#E4E4E8] text-[#111111] flex items-center justify-center cursor-pointer disabled:opacity-35"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              aria-label="Scroll right"
              disabled={selectedIdx === championships.length - 1}
              onClick={() => stepChampionship(1)}
              className="press-feedback w-9 h-9 rounded-full bg-white border border-[#E4E4E8] text-[#111111] flex items-center justify-center cursor-pointer disabled:opacity-35"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </div>
        </header>

        {/* Horizontal 3D Depth Scroll Track */}
        <div
          className="relative flex-1 min-h-0 w-full rounded-[22px] bg-white/70 border border-[#E4E4E8] flex items-center overflow-hidden"
          style={{ perspective: '1050px' }}
        >
          <div
            ref={scrollerRef}
            onScroll={update3DTransforms}
            {...swipeGuard}
            style={{
              transformStyle: 'preserve-3d',
              paddingInline: 'calc(50% - 140px)',
            }}
            className="w-full h-full flex items-center gap-3.5 overflow-x-auto snap-x snap-mandatory custom-scroll py-3"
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

              const scale = Math.max(0.76, 1 - absOffset * 0.14);
              const rotateY = Math.max(-22, Math.min(22, -offset * 13));
              const translateZ = -absOffset * 42;
              const opacity = Math.max(0.62, 1 - absOffset * 0.22);

              return (
                <div
                  key={champ.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    soundEngine.playUiTap();
                    if (!isSelected) {
                      scrollToIndex(idx);
                    }
                  }}
                  style={{
                    transform: `perspective(1050px) translate3d(0, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex: Math.round(20 - absOffset * 5),
                  }}
                  className={`w-[clamp(250px,32dvw,296px)] h-full max-h-[360px] shrink-0 snap-center rounded-[20px] p-3 flex flex-col justify-between gap-2 transition-[box-shadow,border-color] duration-200 will-change-transform cursor-pointer border ${
                    isSelected
                      ? 'bg-[#141519] text-white border-[#F05A1A] ring-2 ring-[#F05A1A]/35 shadow-lg'
                      : 'bg-[#1B1C22] text-white border-white/10 shadow-sm'
                  }`}
                >
                  {/* Top Meta Row */}
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-[#F05A1A] text-white text-[11px] font-bold font-num">
                      #{champ.index} · {champ.gameType === 'nineBall' ? '9-Ball' : '8-Ball'}
                    </span>
                    <span className="text-[11px] font-num font-bold text-white/90 inline-flex items-center gap-1">
                      <Star
                        className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]"
                        strokeWidth={1.85}
                      />
                      {rec.stars}/{target}
                    </span>
                  </div>

                  {/* Table Visual */}
                  <div className="relative rounded-[14px] overflow-hidden bg-black/40 border border-white/10 my-0.5">
                    <TablePreviewCanvas table={champ.tableSkin} compact />
                    {!unlocked && (
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-1 px-3 text-center">
                        <Lock className="w-4 h-4 text-white" strokeWidth={2.2} />
                        <span className="text-[11px] font-medium text-white/90 line-clamp-2">
                          {lockReason ?? 'Locked'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Title, Table Name & Progress */}
                  <div className="space-y-1.5 shrink-0">
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-bold text-white truncate leading-tight">
                        {champ.name}
                      </h3>
                      <p className="text-[11px] text-white/60 truncate">
                        {champ.tableSkin.name} · {maxed ? 'Cleared' : champ.tableSkin.rarity}
                      </p>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F05A1A] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Primary Action */}
                  {unlocked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playUiTap();
                        if (!isSelected) {
                          scrollToIndex(idx);
                        } else {
                          startChampionship(champ.id);
                        }
                      }}
                      className="w-full min-h-[40px] shrink-0 rounded-[12px] px-3 bg-[#F05A1A] hover:bg-[#E14F12] text-white font-bold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" strokeWidth={2} />
                      <span>{maxed ? 'Play (Coins only)' : 'Play match'}</span>
                    </button>
                  ) : (
                    <div className="w-full min-h-[40px] shrink-0 rounded-[12px] bg-white/5 border border-white/10 px-3 flex items-center justify-center gap-1.5 text-[12px] font-medium text-white/55">
                      <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span className="truncate">{lockReason ?? 'Locked'}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Dock: Active Championship Summary + Carousel Dots */}
        <footer className="rounded-[16px] bg-white border border-[#E4E4E8] px-3.5 py-2 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 text-[12px]">
            <span className="font-bold text-[#111111] truncate">{activeChamp.name}</span>
            <span className="text-[#8A8A8E] hidden sm:inline">·</span>
            <span className="font-num text-[#6E6E73] inline-flex items-center gap-1 shrink-0">
              <Shield className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
              AI {activeDiffPct}%
            </span>
            <span className="font-num font-semibold text-[#111111] shrink-0">
              {activeRec.wins}/{activeRec.matchesPlayed} W
            </span>
            {!activeRec.unlocked && activeLockReason && (
              <span className="text-[#F05A1A] font-medium truncate hidden md:inline">
                {activeLockReason}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {championships.map((champ, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={champ.id}
                  type="button"
                  aria-label={`Focus ${champ.name}`}
                  onClick={() => {
                    soundEngine.playUiTap();
                    scrollToIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    active ? 'w-5 bg-[#F05A1A]' : 'w-1.5 bg-[#111111]/20 hover:bg-[#111111]/40'
                  }`}
                />
              );
            })}
          </div>
        </footer>
      </div>
    </div>
  );
};