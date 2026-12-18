import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { wallet } from '../economy/wallet';
import { getGameMode } from '../modes';
import { StageDef, TourId } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatNumber } from '../utils/format';
import { Chip, CoverflowCarousel, CurrencyIcon, TopBar, type CoverflowCardSize } from './components';
import { NewRuleModal, StageDetailsPanel, WorldCard, WorldStagePath } from './tours';

const WORLDS_PER_PAGE = 5;

export const TourMapScreen: React.FC = () => {
  const { navigate, startTourStage, selectedMapTourId } = useGameStore();
  const prog = useProgressionStore();

  const tourId: TourId = selectedMapTourId;
  const mode = getGameMode(tourId);
  const tourProgress = prog.tours[tourId];

  const currentStage = useMemo(
    () =>
      mode.stages.find(
        (s) => prog.isStageUnlocked(tourId, s.id) && !tourProgress[s.id]?.completed
      ) ??
      mode.stages.find((s) => !tourProgress[s.id]?.completed) ??
      mode.stages[mode.stages.length - 1],
    [mode.stages, prog, tourId, tourProgress]
  );

  const [selectedWorldNum, setSelectedWorldNum] = useState<number>(currentStage.world);
  const [selectedStageId, setSelectedStageId] = useState<string>(currentStage.id);
  const [pendingRuleModalStage, setPendingRuleModalStage] = useState<StageDef | null>(null);

  // Use 3-step coverflow flow on all phone sizes (width <= 960 or height <= 540),
  // and full tablet multi-panel layout only on large landscape tablets (e.g. 1024x768).
  const [isCompactFlow, setIsCompactFlow] = useState(true);
  const [mobileStep, setMobileStep] = useState<'worlds' | 'matches' | 'details'>('worlds');
  const [worldPage, setWorldPage] = useState<number>(
    Math.floor(Math.max(0, currentStage.world - 1) / WORLDS_PER_PAGE)
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 960px), (max-height: 540px)');
    const sync = () => setIsCompactFlow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const totalWorldPages = Math.max(1, Math.ceil(mode.worlds.length / WORLDS_PER_PAGE));

  useEffect(() => {
    const targetPage = Math.floor(Math.max(0, selectedWorldNum - 1) / WORLDS_PER_PAGE);
    setWorldPage(Math.min(totalWorldPages - 1, targetPage));
  }, [selectedWorldNum, totalWorldPages]);

  const measureWorldCard = useCallback(
    (rect: { width: number; height: number }): CoverflowCardSize => {
      const height = Math.min(rect.height * 0.92, 360);
      const targetWidth = Math.max(height * 1.15, 240);
      const width = Math.min(rect.width - 36, Math.max(rect.width * 0.54, 230), targetWidth, 400);

      return {
        width: Math.max(180, Math.round(width)),
        height: Math.round(Math.min(rect.height - 8, Math.max(140, height))),
        vertical: false,
      };
    },
    []
  );

  const selectedWorld = mode.getWorld(selectedWorldNum);
  const worldStages = useMemo(
    () => mode.getWorldStages(selectedWorld.world),
    [mode, selectedWorld.world]
  );
  const selectedStage: StageDef =
    mode.stages.find((s) => s.id === selectedStageId) ?? worldStages[0];

  const totalStars = prog.getTourTotalStars(tourId);
  const selectedStageUnlocked = prog.isStageUnlocked(tourId, selectedStage.id);
  const selectedRecord = tourProgress[selectedStage.id];
  const selectedWorldUnlock = prog.getWorldUnlockStatus(tourId, selectedWorld.world);
  const firstClearClaimed = wallet.hasClaimedFirstClear(selectedStage.id, tourId);

  const handleSelectWorld = (worldNum: number) => {
    soundEngine.playUiTap();
    setSelectedWorldNum(worldNum);
    const stagesInWorld = mode.getWorldStages(worldNum);
    const nextInWorld =
      stagesInWorld.find(
        (s) => prog.isStageUnlocked(tourId, s.id) && !tourProgress[s.id]?.completed
      ) ?? stagesInWorld[0];
    if (nextInWorld) {
      setSelectedStageId(nextInWorld.id);
    }
    if (isCompactFlow) {
      setMobileStep('matches');
    }
  };

  const handleCompactBack = () => {
    soundEngine.playUiTap();
    if (mobileStep === 'details') {
      setMobileStep('matches');
    } else if (mobileStep === 'matches') {
      setMobileStep('worlds');
    } else {
      navigate('menu');
    }
  };

  const handlePlayStage = (stage: StageDef) => {
    if (!prog.isStageUnlocked(tourId, stage.id)) return;
    soundEngine.playUiTap();
    if (!prog.hasSeenRuleLevel(tourId, stage.ruleSet.level)) {
      setPendingRuleModalStage(stage);
      return;
    }
    startTourStage(tourId, stage.id);
  };

  const headerTitle = isCompactFlow
    ? mobileStep === 'details'
      ? selectedStage.title
      : mobileStep === 'matches'
      ? selectedWorld.name
      : 'Tour'
    : 'Tour Circuit';

  const visibleWorlds = mode.worlds.slice(
    worldPage * WORLDS_PER_PAGE,
    (worldPage + 1) * WORLDS_PER_PAGE
  );

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex flex-col safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <TopBar
        title={headerTitle}
        leftMode="back"
        onLeftClick={
          isCompactFlow
            ? handleCompactBack
            : () => {
                soundEngine.playUiTap();
                navigate('menu');
              }
        }
        rightContent={
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6]"
            >
              <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-bold text-[12px]">
                {formatNumber(totalStars)}
                <span className="hidden sm:inline text-[#78787E] dark:text-[#9CA3AF]">/300</span>
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6]"
            >
              <CurrencyIcon className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span className="font-num font-bold text-[12px]">{formatNumber(prog.coins)}</span>
            </Chip>
          </div>
        }
      />

      {isCompactFlow ? (
        <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
          {mobileStep === 'worlds' && (
            <div className="relative flex-1 min-h-0 w-full">
              <CoverflowCarousel
                items={mode.worlds}
                getKey={(w) => w.world}
                initialIndex={Math.max(0, selectedWorldNum - 1)}
                resetKey={tourId}
                measureCard={measureWorldCard}
                disableKeyboard={Boolean(pendingRuleModalStage)}
                onIndexChange={(idx) => {
                  const w = mode.worlds[idx];
                  if (w) setSelectedWorldNum(w.world);
                }}
                onStepInteraction={() => soundEngine.playUiTap()}
                ariaLabel="Tour worlds carousel"
                renderItem={(w, _idx, { isSelected, centerCard }) => (
                  <WorldCard
                    showcase
                    world={w}
                    stars={prog.getWorldStars(tourId, w.world)}
                    clearedCount={prog.getWorldClearCount(tourId, w.world)}
                    unlockStatus={prog.getWorldUnlockStatus(tourId, w.world)}
                    selected={isSelected}
                    onSelect={() => {
                      if (!isSelected) {
                        soundEngine.playUiTap();
                        centerCard();
                      } else {
                        handleSelectWorld(w.world);
                      }
                    }}
                  />
                )}
              />
            </div>
          )}

          {mobileStep === 'matches' && (
            <WorldStagePath
              fullHeight
              world={selectedWorld}
              stages={worldStages}
              tourProgress={tourProgress}
              isStageUnlocked={(id) => prog.isStageUnlocked(tourId, id)}
              worldUnlockStatus={selectedWorldUnlock}
              selectedStageId={selectedStage.id}
              currentStageId={currentStage.id}
              onSelectStage={(id) => {
                soundEngine.playUiTap();
                setSelectedStageId(id);
              }}
              onOpenStage={(id) => {
                setSelectedStageId(id);
                setMobileStep('details');
              }}
            />
          )}

          {mobileStep === 'details' && (
            <StageDetailsPanel
              fullWidth
              stage={selectedStage}
              record={selectedRecord}
              unlocked={selectedStageUnlocked}
              worldUnlockStatus={selectedWorldUnlock}
              firstClearClaimed={firstClearClaimed}
              onPlay={() => handlePlayStage(selectedStage)}
            />
          )}
        </div>
      ) : (
        /* Tablet Landscape Layout: Paged 5-World Row + Stage Matrix + Stage Details (Zero Scroll) */
        <div className="flex-1 min-h-0 flex flex-col gap-2 pb-6 overflow-hidden">
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              disabled={worldPage <= 0}
              onClick={() => {
                soundEngine.playUiTap();
                setWorldPage((p) => Math.max(0, p - 1));
              }}
              aria-label="Previous worlds"
              className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-black/55 border border-white/18 text-white flex items-center justify-center shrink-0 transition-opacity ${
                worldPage <= 0 ? 'opacity-35 cursor-not-allowed' : 'cursor-pointer hover:bg-black/75'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex-1 min-w-0 grid grid-cols-5 gap-2">
              {visibleWorlds.map((w) => (
                <WorldCard
                  key={w.world}
                  world={w}
                  stars={prog.getWorldStars(tourId, w.world)}
                  clearedCount={prog.getWorldClearCount(tourId, w.world)}
                  unlockStatus={prog.getWorldUnlockStatus(tourId, w.world)}
                  selected={selectedWorld.world === w.world}
                  onSelect={() => handleSelectWorld(w.world)}
                  compactGrid
                />
              ))}
            </div>

            <button
              type="button"
              disabled={worldPage >= totalWorldPages - 1}
              onClick={() => {
                soundEngine.playUiTap();
                setWorldPage((p) => Math.min(totalWorldPages - 1, p + 1));
              }}
              aria-label="Next worlds"
              className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-black/55 border border-white/18 text-white flex items-center justify-center shrink-0 transition-opacity ${
                worldPage >= totalWorldPages - 1
                  ? 'opacity-35 cursor-not-allowed'
                  : 'cursor-pointer hover:bg-black/75'
              }`}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 min-h-0 flex flex-row gap-2 overflow-hidden">
            <WorldStagePath
              world={selectedWorld}
              stages={worldStages}
              tourProgress={tourProgress}
              isStageUnlocked={(id) => prog.isStageUnlocked(tourId, id)}
              worldUnlockStatus={selectedWorldUnlock}
              selectedStageId={selectedStage.id}
              currentStageId={currentStage.id}
              onSelectStage={(id) => {
                soundEngine.playUiTap();
                setSelectedStageId(id);
              }}
            />

            <StageDetailsPanel
              stage={selectedStage}
              record={selectedRecord}
              unlocked={selectedStageUnlocked}
              worldUnlockStatus={selectedWorldUnlock}
              firstClearClaimed={firstClearClaimed}
              onPlay={() => handlePlayStage(selectedStage)}
            />
          </div>
        </div>
      )}

      {pendingRuleModalStage && (
        <NewRuleModal
          open
          tourId={tourId}
          ruleSet={pendingRuleModalStage.ruleSet}
          shotTimeSec={pendingRuleModalStage.shotTimeSec}
          onCancel={() => setPendingRuleModalStage(null)}
          onDismissAndPlay={() => {
            const st = pendingRuleModalStage;
            setPendingRuleModalStage(null);
            prog.markRuleLevelSeen(tourId, st.ruleSet.level);
            startTourStage(tourId, st.id);
          }}
        />
      )}
    </div>
  );
};