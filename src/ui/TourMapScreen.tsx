import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const worldScrollerRef = useRef<HTMLDivElement>(null);
  const worldStripSwipeGuard = useSwipeGuard();

  const [shortLandscape, setShortLandscape] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);

  const [isMobileFlow, setIsMobileFlow] = useState(false);
  const [mobileStep, setMobileStep] = useState<'worlds' | 'matches' | 'details'>('worlds');
  const [worldOffsets, setWorldOffsets] = useState<number[]>([]);
  const [centeredWorldIdx, setCenteredWorldIdx] = useState<number>(Math.max(0, currentStage.world - 1));
  const [worldCardBox, setWorldCardBox] = useState<{ width: number; height: number }>({
    width: 300,
    height: 280,
  });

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

  const updateWorld3DTransforms = useCallback(() => {
    const scroller = worldScrollerRef.current;
    if (!scroller) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const scrollerCenter = scrollerRect.left + scrollerRect.width / 2;

    let closestIdx = 0;
    let minAbsDist = Infinity;

    const offsets = mode.worlds.map((w, idx) => {
      const cardEl = worldCardRefs.current[w.world];
      if (!cardEl) return 0;
      const rect = cardEl.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const step = Math.max(rect.width + 10, 1);
      const normalized = (cardCenter - scrollerCenter) / step;

      const absDist = Math.abs(normalized);
      if (absDist < minAbsDist) {
        minAbsDist = absDist;
        closestIdx = idx;
      }
      return normalized;
    });

    setWorldOffsets(offsets);
    setCenteredWorldIdx(closestIdx);
  }, [mode.worlds]);

  useEffect(() => {
    if (!isMobileFlow || mobileStep !== 'worlds') return;
    const scroller = worldScrollerRef.current;
    if (!scroller) return;

    const measure = () => {
      const rect = scroller.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const isPortrait = rect.height > rect.width * 1.02;
      let width: number;
      let height: number;

      if (isPortrait) {
        width = Math.min(rect.width - 28, Math.max(260, rect.width * 0.84), 390);
        height = Math.min(rect.height * 0.9, Math.max(width * 1.36, 360), 440);
      } else {
        height = Math.min(rect.height * 0.94, 420);
        const targetWidth = Math.max(height * 1.24, 280);
        width = Math.min(rect.width - 36, Math.max(rect.width * 0.64, 260), targetWidth, 420);
      }

      setWorldCardBox({
        width: Math.max(180, Math.round(width)),
        height: Math.max(150, Math.round(height)),
      });
      window.requestAnimationFrame(updateWorld3DTransforms);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isMobileFlow, mobileStep, updateWorld3DTransforms]);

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
    setCenteredWorldIdx(Math.max(0, nextCurrent.world - 1));
    setSelectedStageId(nextCurrent.id);
    setMobileStep('worlds');
  };

  const scrollWorldToCenter = (worldNum: number) => {
    const el = worldCardRefs.current[worldNum];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    setSelectedWorldNum(worldNum);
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
                    className={`hit-expand min-h-[34px] px-2.5 sm:px-3 rounded-full text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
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
              <div
                className="relative flex-1 min-h-0 w-full flex items-center"
                style={{ perspective: '1100px' }}
              >
                <div
                  ref={worldScrollerRef}
                  onScroll={updateWorld3DTransforms}
                  {...worldStripSwipeGuard}
                  style={{
                    transformStyle: 'preserve-3d',
                    paddingInline: `max(12px, calc(50% - ${worldCardBox.width / 2}px))`,
                  }}
                  className="w-full h-full flex items-center gap-2.5 sm:gap-3.5 overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar py-1"
                >
                  {mode.worlds.map((w, idx) => {
                    const offset = worldOffsets[idx] ?? idx - centeredWorldIdx;
                    const absOffset = Math.min(Math.abs(offset), 2.5);
                    const isCentered = idx === centeredWorldIdx && absOffset < 0.45;
                    const scale = Math.max(0.84, 1 - absOffset * 0.12);
                    const rotateY = Math.max(-20, Math.min(20, -offset * 14));
                    const translateZ = -absOffset * 90;
                    const translateY = absOffset * 4;
                    const brightness = Math.max(0.68, 1 - absOffset * 0.18);

                    return (
                      <WorldCard
                        key={w.world}
                        showcase
                        world={w}
                        stars={prog.getWorldStars(tourId, w.world)}
                        clearedCount={prog.getWorldClearCount(tourId, w.world)}
                        unlockStatus={prog.getWorldUnlockStatus(tourId, w.world)}
                        selected={isCentered}
                        onSelect={() => {
                          if (!isCentered) {
                            soundEngine.playUiTap();
                            scrollWorldToCenter(w.world);
                          } else {
                            handleSelectWorld(w.world);
                          }
                        }}
                        cardRef={(el) => {
                          worldCardRefs.current[w.world] = el;
                        }}
                        cardStyle={{
                          width: `${worldCardBox.width}px`,
                          height: `${worldCardBox.height}px`,
                          transform: `perspective(1100px) translate3d(0, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                          filter: `brightness(${brightness})`,
                          zIndex: Math.round(20 - absOffset * 5),
                        }}
                      />
                    );
                  })}
                </div>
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