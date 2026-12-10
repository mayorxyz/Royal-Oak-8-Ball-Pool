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

  // Sync selection when tour switches
  useEffect(() => {
    setSelectedWorldNum(currentStage.world);
    setSelectedStageId(currentStage.id);
  }, [tourId, currentStage.world, currentStage.id]);

  useEffect(() => {
    const el = worldCardRefs.current[selectedWorldNum];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedWorldNum, tourId]);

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

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex flex-col safe-area-landscape gap-2 h-compact:gap-1.5 overflow-hidden">
      <TopBar
        title="Tours"
        leftMode="back"
        onLeftClick={() => {
          soundEngine.playUiTap();
          navigate('menu');
        }}
        rightContent={
          <div className="flex items-center gap-1.5">
            {/* Tour Switcher */}
            <div className="flex items-center gap-0.5 sm:gap-1 p-1 rounded-full bg-white border border-[#ECECEE]">
              {(['eightBall', 'nineBall'] as TourId[]).map((tid) => {
                const active = tourId === tid;
                const locked = tid === 'nineBall' && !nineBallUnlocked;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setSelectedMapTourId(tid);
                    }}
                    className={`hit-expand min-h-[36px] px-2.5 sm:px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#111111] text-white'
                        : 'text-[#8A8A8E] hover:text-[#111111]'
                    }`}
                  >
                    {locked && <Lock className="w-3 h-3" strokeWidth={2} />}
                    <span>{tid === 'eightBall' ? '8-Ball' : '9-Ball'}</span>
                  </button>
                );
              })}
            </div>

            <Chip
              variant="neutral"
              className="py-1.5 px-2 sm:px-2.5 rounded-full bg-white border border-[#ECECEE]"
            >
              <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.75} />
              <span className="font-num font-semibold text-[12px]">
                {totalStars}
                <span className="hidden sm:inline">/300</span>
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1.5 px-2 sm:px-2.5 rounded-full bg-white border border-[#ECECEE]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
              <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        }
      />

      {/* Top Horizontal Strip of 10 Worlds */}
      <div
        {...worldStripSwipeGuard}
        className="shrink-0 overflow-x-auto no-scrollbar pb-0.5"
      >
        <div className="flex items-stretch gap-2 min-w-max">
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

      {/* Bottom Split: 10-Stage Path + Stage Details Panel (Stacks vertically in portrait) */}
      <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:flex-row landscape:overflow-hidden custom-scroll gap-2">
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
