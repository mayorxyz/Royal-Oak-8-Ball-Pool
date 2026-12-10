import React, { useEffect, useRef } from 'react';
import { Check, Crown, Lock, Star } from 'lucide-react';
import { StageDef, StageObjectiveType, WorldDef } from '../../modes/types';
import { StageRecord, WorldUnlockStatus } from '../../store/useProgressionStore';
import { useSwipeGuard } from '../components';

interface WorldStagePathProps {
  world: WorldDef;
  stages: StageDef[];
  tourProgress: Record<string, StageRecord>;
  isStageUnlocked: (stageId: string) => boolean;
  worldUnlockStatus: WorldUnlockStatus;
  selectedStageId: string;
  currentStageId: string;
  onSelectStage: (stageId: string) => void;
}

const OBJECTIVE_SHORT: Record<StageObjectiveType, string> = {
  match: 'Match',
  clear_shots: 'Clear',
  bank_shot: 'Bank',
  combo_kick: 'Combo',
  safety_stage: 'Safety',
  run_out: 'Run out',
  break_and_run: 'Break run',
  nine_on_combo: '9-Combo',
};

export const WorldStagePath: React.FC<WorldStagePathProps> = ({
  world,
  stages,
  tourProgress,
  isStageUnlocked,
  worldUnlockStatus,
  selectedStageId,
  currentStageId,
  onSelectStage,
}) => {
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const swipeGuard = useSwipeGuard();

  useEffect(() => {
    const targetId =
      stages.find((s) => s.id === selectedStageId)?.id ??
      stages.find((s) => s.id === currentStageId)?.id ??
      stages[0]?.id;
    if (!targetId) return;
    const el = nodeRefs.current[targetId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [world.tourId, world.world, selectedStageId, currentStageId, stages]);

  const clearedCount = stages.filter((s) => tourProgress[s.id]?.completed).length;
  const worldStars = stages.reduce((acc, s) => acc + (tourProgress[s.id]?.stars ?? 0), 0);

  return (
    <section className="flex-1 min-w-0 h-full bg-white border border-[#ECECEE] rounded-[20px] p-3.5 h-compact:p-2.5 shadow-soft flex flex-col justify-between overflow-hidden">
      <div className="flex items-start justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: world.accentColor }}
            />
            <h2 className="text-[15px] h-compact:text-[14px] font-semibold text-[#111111] truncate">
              World {world.world} · {world.name}
            </h2>
          </div>
          <p className="text-[12px] text-[#8A8A8E] truncate mt-0.5">
            {worldUnlockStatus.unlocked
              ? world.subtitle
              : worldUnlockStatus.reason ?? `Defeat World ${world.world - 1} boss to unlock`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#F4F4F6] text-[12px] font-semibold font-num text-[#111111]">
            <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.75} />
            {worldStars}/30
          </span>
          <span
            className={`px-2.5 py-1 rounded-[8px] text-[12px] font-semibold font-num ${
              clearedCount === 10
                ? 'bg-[#FFF1EA] text-[#F05A1A]'
                : 'bg-[#F4F4F6] text-[#111111]'
            }`}
          >
            {clearedCount}/10
          </span>
        </div>
      </div>

      <div
        {...swipeGuard}
        className="flex-1 min-h-0 flex items-center overflow-x-auto custom-scroll px-1 py-2"
      >
        <div className="flex items-center min-w-max mx-auto gap-2">
          {stages.map((stage, idx) => {
            const unlocked = isStageUnlocked(stage.id);
            const rec = tourProgress[stage.id];
            const completed = Boolean(rec?.completed);
            const isBoss = stage.stageNumber === 10;
            const raceCount =
              stage.winCondition.type === 'match' ? stage.winCondition.raceTo : 1;
            const isSelected = selectedStageId === stage.id;
            const isCurrent = unlocked && !completed && stage.id === currentStageId;
            const nodeStars = rec?.stars ?? 0;

            return (
              <React.Fragment key={stage.id}>
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <button
                    ref={(el) => {
                      nodeRefs.current[stage.id] = el;
                    }}
                    type="button"
                    onClick={() => onSelectStage(stage.id)}
                    className={`press-feedback relative flex flex-col items-center justify-center transition-all cursor-pointer border ${
                      isBoss
                        ? 'w-[64px] h-[64px] h-compact:w-[54px] h-compact:h-[54px] rounded-[18px]'
                        : 'w-[52px] h-[52px] h-compact:w-[44px] h-compact:h-[44px] rounded-[16px]'
                    } ${
                      completed
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : unlocked
                        ? isCurrent
                          ? 'bg-white text-[#111111] border-[#F05A1A] ring-2 ring-[#F05A1A]/35'
                          : 'bg-white text-[#111111] border-[#ECECEE] hover:border-[#111111]/40'
                        : 'bg-[#F4F4F6] text-[#8A8A8E] border-[#ECECEE]'
                    } ${isSelected ? 'ring-2 ring-offset-2 ring-[#F05A1A]' : ''}`}
                  >
                    {isBoss && (
                      <span
                        className={`absolute -top-2 px-1.5 py-0.5 rounded-[6px] text-[9px] font-semibold leading-none inline-flex items-center gap-0.5 ${
                          completed
                            ? 'bg-[#F05A1A] text-white'
                            : unlocked
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#E4E4E8] text-[#8A8A8E]'
                        }`}
                      >
                        <Crown className="w-2.5 h-2.5" strokeWidth={2} />
                        {raceCount > 1 ? `Race ${raceCount}` : 'Boss'}
                      </span>
                    )}

                    <div className="flex items-center gap-0.5 text-[13px] h-compact:text-[12px] font-bold font-num leading-none">
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                      ) : completed ? (
                        <>
                          <Check className="w-3 h-3 text-[#F05A1A]" strokeWidth={2.5} />
                          <span>{stage.stageNumber}</span>
                        </>
                      ) : (
                        <span>{stage.stageNumber}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 mt-1">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-2.5 h-2.5 ${
                            n <= nodeStars
                              ? 'text-[#F05A1A] fill-[#F05A1A]'
                              : completed
                              ? 'text-white/25'
                              : 'text-[#D9D9DD]'
                          }`}
                          strokeWidth={1.75}
                        />
                      ))}
                    </div>
                  </button>

                  <span
                    className={`text-[12px] font-medium leading-none whitespace-nowrap ${
                      isSelected
                        ? 'text-[#F05A1A] font-semibold'
                        : completed
                        ? 'text-[#111111]'
                        : 'text-[#8A8A8E]'
                    }`}
                  >
                    {OBJECTIVE_SHORT[stage.winCondition.type]}
                  </span>
                </div>

                {idx < stages.length - 1 && (
                  <div
                    className={`w-3 sm:w-4 h-[2px] rounded-full shrink-0 -mt-3.5 ${
                      completed ? 'bg-[#F05A1A]' : 'bg-[#ECECEE]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[12px] text-[#8A8A8E] shrink-0 pt-1 border-t border-[#F4F4F6]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#111111]" />
            Cleared
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-[#F05A1A] bg-white" />
            Current
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E4E4E8]" />
            Locked
          </span>
        </div>
        <span className="font-num hidden sm:inline">
          Stages {(world.world - 1) * 10 + 1}–{world.world * 10}
        </span>
      </div>
    </section>
  );
};
