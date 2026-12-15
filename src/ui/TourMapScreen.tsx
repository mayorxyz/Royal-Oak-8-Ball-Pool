import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Star } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { wallet } from '../economy/wallet';
import { getGameMode } from '../modes';
import { StageDef, TourId } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import {
  Chip,
  CoverflowCarousel,
  TopBar,
  useSwipeGuard,
  type CoverflowCardSize,
} from './components';
import { NewRuleModal, StageDetailsPanel, WorldCard, WorldStagePath } from './tours';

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
  const worldCardRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const worldStripSwipeGuard = useSwipeGuard();

  const [shortLandscape, setShortLandscape] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);

  const [isMobileFlow, setIsMobileFlow] = useState(false);
  const [mobileStep, setMobileStep] = useState<'worlds' | 'matches' | 'details'>('worlds');
  const [centeredWorldIdx, setCenteredWorldIdx] = useState<number>(Math.max(0, currentStage.world - 1));

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px), (orientation: portrait)');
    const sync = () => setIsMobileFlow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 520px)');
    const sync = () => {
      setShortLandscape(mq.matches);
      setDetailsOpen(!mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const measureWorldCard = useCallback(
    (rect: { width: number; height: number }): CoverflowCardSize => {
      const isPortrait = rect.height > rect.width * 1.02;
      let width: number;
      let height: number;

      if (isPortrait) {
        width = Math.min(rect.width - 28, Math.max(250, rect.width * 0.8), 380);
        height = Math.min(rect.height * 0.9, Math.max(width * 1.28, 340), 430);
      } else {
        height = Math.min(rect.height * 0.92, 410);
        const targetWidth = Math.max(height * 1.12, 280);
        width = Math.min(rect.width - 36, Math.max(rect.width * 0.56, 260), targetWidth, 410);
      }

      return {
        width: Math.max(180, Math.round(width)),
        height: Math.round(Math.min(rect.height - 8, Math.max(150, height))),
        vertical: isPortrait,
      };
    },
    []
  );

  useEffect(() => {
    if (isMobileFlow) return;
    const el = worldCardRefs.current[selectedWorldNum];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedWorldNum, tourId, isMobileFlow]);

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
    setMobileStep('matches');
  };

  const handleMobileBack = () => {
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

  const headerTitle = isMobileFlow
    ? mobileStep === 'details'
      ? selectedStage.title
      : mobileStep === 'matches'
      ? selectedWorld.name
      : 'Tour'
    : 'Tour Circuit';

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex flex-col safe-area-landscape gap-1.5 sm:gap-2 h-compact:gap-1 h-short:gap-1 overflow-hidden">
      <TopBar
        title={headerTitle}
        leftMode="back"
        onLeftClick={
          isMobileFlow
            ? handleMobileBack
            : () => {
                soundEngine.playUiTap();
                navigate('menu');
              }
        }
        rightContent={
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Chip
              variant="neutral"
              className="hidden min-[420px]:inline-flex py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-bold text-[12px]">
                {totalStars}
                <span className="hidden sm:inline text-[#78787E]">/300</span>
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-bold text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        }
      />

      {isMobileFlow ? (
        <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
          {mobileStep === 'worlds' && (
            <>
              <div className="relative flex-1 min-h-0 w-full">
                <CoverflowCarousel
                  items={mode.worlds}
                  getKey={(w) => w.world}
                  initialIndex={Math.max(0, selectedWorldNum - 1)}
                  resetKey={tourId}
                  measureCard={measureWorldCard}
                  disableKeyboard={Boolean(pendingRuleModalStage)}
                  onIndexChange={(idx) => {
                    setCenteredWorldIdx(idx);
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

              <div
                aria-hidden="true"
                className="hidden shrink-0 items-center justify-center gap-1.5 py-0.5 pointer-events-none"
              >
                {mode.worlds.map((w, idx) => (
                  <span
                    key={w.world}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === centeredWorldIdx
                        ? 'w-5 bg-[#111111]/80'
                        : 'w-1.5 bg-[#111111]/25'
                    }`}
                  />
                ))}
              </div>
            </>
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
        <>
          {/* Horizontal World Strip */}
          <div
            {...worldStripSwipeGuard}
            className="shrink-0 overflow-x-auto no-scrollbar pb-0.5 h-short:pb-0"
          >
            <div className="flex items-stretch gap-2 min-w-max px-0.5">
              {mode.worlds.map((w) => (
                <WorldCard
                  key={w.world}
                  world={w}
                  stars={prog.getWorldStars(tourId, w.world)}
                  clearedCount={prog.getWorldClearCount(tourId, w.world)}
                  unlockStatus={prog.getWorldUnlockStatus(tourId, w.world)}
                  selected={selectedWorld.world === w.world}
                  onSelect={() => handleSelectWorld(w.world)}
                  cardRef={(el) => {
                    worldCardRefs.current[w.world] = el;
                  }}
                />
              ))}
            </div>
          </div>

          {/* Stage Path + Stage Details Panel */}
          <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:flex-row landscape:overflow-hidden custom-scroll gap-2 h-short:gap-1.5">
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
              collapsed={shortLandscape && !detailsOpen}
              onToggle={() => setDetailsOpen((v) => !v)}
            />
          </div>
        </>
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