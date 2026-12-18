import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Star,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getChampionships } from '../modes/championships';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatNumber } from '../utils/format';
import {
  Chip,
  CoverflowCarousel,
  CurrencyIcon,
  NavRail,
  TABLE_ASPECT,
  type CoverflowCardSize,
  type CoverflowCarouselHandle,
} from './components';
import { ChampionshipTableCard } from './components/ChampionshipTableCard';

export const ChampionshipScreen: React.FC = () => {
  const { navigate, startChampionship } = useGameStore();
  const prog = useProgressionStore();
  const championships = useMemo(() => getChampionships(), []);

  const carouselRef = useRef<CoverflowCarouselHandle>(null);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const unlockedCount = championships.filter(
    (c) => prog.getChampionshipRecord(c.id).unlocked
  ).length;
  const totalStars = championships.reduce(
    (acc, c) => acc + prog.getChampionshipRecord(c.id).stars,
    0
  );

  const measureChampCard = useCallback(
    (rect: { width: number; height: number }): CoverflowCardSize => {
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

      return {
        width: Math.max(180, Math.round(width)),
        height: Math.max(150, Math.round(height)),
        vertical: isPortrait,
      };
    },
    []
  );

  const activeChamp = championships[selectedIdx];

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        {/* Crisp Game HUD Header */}
        <header className="flex items-center justify-between gap-1.5 px-1 pt-0.5 shrink-0 min-h-[36px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-9 h-9 min-w-[36px] min-h-[36px] rounded-full bg-black/55 hover:bg-black/75 border border-white/18 text-white flex items-center justify-center cursor-pointer shadow-xs shrink-0 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(13px,2.8dvw,17px)] font-black tracking-tight uppercase text-white leading-none truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                Championships
              </h1>
              <p className="hidden md:block text-[10px] text-white/75 mt-0.5 leading-none truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                {activeChamp
                  ? `Tap ${activeChamp.name} table to start match`
                  : 'Select a championship table'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Chip
              variant="neutral"
              className="hidden min-[420px]:inline-flex py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6] shadow-2xs"
            >
              <Trophy className="w-3.5 h-3.5 text-[#D9820B] dark:text-[#FBBF24]" strokeWidth={2} />
              <span className="font-num font-bold text-[12px]">
                {unlockedCount}/{championships.length}
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6] shadow-2xs"
            >
              <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={2} />
              <span className="font-num font-bold text-[12px]">{formatNumber(totalStars)}</span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6] shadow-2xs"
            >
              <CurrencyIcon className="w-3.5 h-3.5" strokeWidth={2.4} />
              <span className="font-num font-bold text-[12px]">{formatNumber(prog.coins)}</span>
            </Chip>
          </div>
        </header>

        {/* Main Pool Table Carousel Stage (Light Arena Backdrop, No Black Box) */}
        <div className="relative flex-1 min-h-0 w-full flex items-center">
          <CoverflowCarousel
            ref={carouselRef}
            items={championships}
            getKey={(champ) => champ.id}
            measureCard={measureChampCard}
            onIndexChange={setSelectedIdx}
            onStepInteraction={() => soundEngine.playUiTap()}
            ariaLabel="Championship tables carousel"
            renderItem={(champ, idx, { isSelected, cardBox, centerCard }) => {
              const rec = prog.getChampionshipRecord(champ.id);
              const lockReason = prog.getChampionshipUnlockReason(champ.id);

              const handleCardActivate = () => {
                soundEngine.playUiTap();
                if (!isSelected) {
                  centerCard();
                  return;
                }
                if (rec.unlocked) {
                  startChampionship(champ.id);
                }
              };

              return (
                <ChampionshipTableCard
                  champ={champ}
                  idx={idx}
                  rec={rec}
                  lockReason={lockReason}
                  cardBox={cardBox}
                  isSelected={isSelected}
                  onActivate={handleCardActivate}
                />
              );
            }}
          />
        </div>

        {/* Active Card Position Indicator */}
        <div
          aria-hidden="true"
          className="hidden shrink-0 items-center justify-center gap-1.5 py-0.5 pointer-events-none"
        >
          {championships.map((champ, idx) => (
            <span
              key={champ.id}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === selectedIdx
                  ? 'w-5 bg-white/85'
                  : 'w-1.5 bg-white/30'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};