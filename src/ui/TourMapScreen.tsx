import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Lock, Star } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { wallet } from '../economy/wallet';
import { getGameMode } from '../modes';
import { StageDef, TourId } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Chip, TopBar, useSwipeGuard } from './components';
import { NewRuleModal, StageDetailsPanel, WorldCard, WorldStagePath } from './tours';

export const TourMapScreen: React.FC = () => {
  const { navigate, startTourStage, selectedMapTourId, setSelectedMapTourId } = useGameStore();
  const prog = useProgressionStore();

  const tourId: TourId = selectedMapTourId;
  const mode = getGameMode(tourId);
  const tourProgress = prog.tours[tourId];
  const nineBallUnlocked = prog.isNineBallTourUnlocked();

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

  useEffect(() => {
    const el = worldCardRefs.current[selectedWorldNum];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedWorldNum, tourId, mobileStep, isMobileFlow]);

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

  const handleTourSwitch = (tid: TourId) => {
    if (tid === tourId) return;
    soundEngine.playUiTap();
    setSelectedMapTourId(tid);
    const nextMode = getGameMode(tid);
    const nextProg = prog.tours[tid];
    const nextCurrent =
      nextMode.stages.find(
        (s) => prog.isStageUnlocked(tid, s.id) && !nextProg[s.id]?.completed
      ) ??
      nextMode.stages.find((s) => !nextProg[s.id]?.completed) ??
      nextMode.stages[nextMode.stages.length - 1];
    setSelectedWorldNum(nextCurrent.world);
    setSelectedStageId(nextCurrent.id);
    setMobileStep('worlds');
  };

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
      : 'Tour Circuit'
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
          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* Ruleset Switcher */}
            <div className="flex items-center gap-0.5 p-0.5 sm:p-1 rounded-full bg-white border border-[#E2E2E7]">
              {(['eightBall', 'nineBall'] as TourId[]).map((tid) => {
                const active = tourId === tid;
                const locked = tid === 'nineBall' && !nineBallUnlocked;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => handleTourSwitch(tid)}
                    className={`hit-expand min-h-[34px] px-2.5 sm:px-3 rounded-full text-[11px] sm:text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#111111] text-white'
                        : 'text-[#6E6E74] hover:text-[#111111]'
                    }`}
                  >
                    {locked && <Lock className="w-3 h-3" strokeWidth={2.2} />}
                    <span>{tid === 'eightBall' ? '8-Ball' : '9-Ball'}</span>
                  </button>
                );
              })}
            </div>

            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-bold text-[11px] sm:text-[12px]">
                {totalStars}
                <span className="hidden sm:inline text-[#78787E]">/300</span>
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-bold text-[11px] sm:text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        }
      />

      {isMobileFlow ? (
        <div className="flex-1 min-h-0 flex flex-col gap-1.5">
          {mobileStep === 'worlds' && (
            <div className="flex-1 min-h-0 flex items-center overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2 px-1 py-1">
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
          )}

          {mobileStep === 'matches' && (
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