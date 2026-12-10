import React, { useEffect, useRef } from 'react';
import { Check, Crown, Lock, Star } from 'lucide-react';
import { StageDef, StageObjectiveType, WorldDef } from '../../modes/types';
import { StageRecord, WorldUnlockStatus } from '../../store/useProgressionStore';

interface WorldStagePathProps {
  world: WorldDef;
  stages: StageDef[];
  tourProgress: Record<string, StageRecord>;
  isStageUnlocked: (stageId: string) => boolean;
  worldUnlockStatus: WorldUnlockStatus;
  selectedStageId: string;
  currentStageId: string;
  onSelectStage: (stageId: string) => void;
  onOpenStage?: (stageId: string) => void;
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
  onOpenStage,
}) => {
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const targetId =
      stages.find((s) => s.id === selectedStageId)?.id ??
      stages.find((s) => s.id === currentStageId)?.id ??
      stages[0]?.id;
    if (!targetId) return;
    cardRefs.current[targetId]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'nearest',
    });
  }, [world.tourId, world.world, selectedStageId, currentStageId, stages]);

  return (
    <section className="landscape:flex-1 min-w-0 portrait:h-auto landscape:h-full portrait:shrink-0 bg-white border border-[#ECECEE] rounded-[20px] p-3 h-compact:p-2.5 h-short:p-2 shadow-soft flex flex-col justify-between gap-2 h-short:gap-1.5 overflow-hidden">
      {/* Stage Matrix: 2-col spacious grid in Portrait, 5x2 in Landscape */}
      <div className="landscape:flex-1 landscape:min-h-0 landscape:overflow-y-auto custom-scroll py-0.5">
        <div className="landscape:h-full landscape:min-h-[146px] h-compact:min-h-[124px] grid portrait:grid-cols-2 landscape:grid-cols-5 landscape:grid-rows-2 gap-2">
          {stages.map((stage) => {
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
              <button
                key={stage.id}
                ref={(el) => {
                  cardRefs.current[stage.id] = el;
                }}
                type="button"
                onClick={() => {
                  onSelectStage(stage.id);
                  onOpenStage?.(stage.id);
                }}
                className={`press-feedback relative min-h-[64px] landscape:min-h-0 rounded-[16px] p-2 text-left flex flex-col justify-between border cursor-pointer transition-all duration-200 will-change-transform overflow-hidden ${
                  isSelected
                    ? 'scale-100 z-10 shadow-md ring-2 ring-[#F05A1A]'
                    : 'scale-[0.97] opacity-90 hover:opacity-100 hover:scale-[0.99]'
                } ${
                  completed
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : unlocked
                    ? isCurrent
                      ? 'bg-white text-[#111111] border-[#F05A1A]'
                      : 'bg-[#F8F8FA] text-[#111111] border-[#ECECEE] hover:bg-white'
                    : 'bg-[#F4F4F6]/80 text-[#8A8A8E] border-[#ECECEE]'
                }`}
              >
                {/* Top Row: Stage Number / Lock + Boss Tag */}
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`inline-flex items-center gap-1 text-[13px] font-bold font-num leading-none ${
                      completed
                        ? 'text-white'
                        : unlocked
                        ? 'text-[#111111]'
                        : 'text-[#8A8A8E]'
                    }`}
                  >
                    {!unlocked ? (
                      <Lock className="w-3 h-3" strokeWidth={2} />
                    ) : completed ? (
                      <Check className="w-3 h-3 text-[#F05A1A]" strokeWidth={2.5} />
                    ) : null}
                    <span>{String(stage.stageNumber).padStart(2, '0')}</span>
                  </span>

                  {isBoss ? (
                    <span
                      className={`px-1.5 py-0.5 rounded-[6px] text-[10px] font-semibold leading-none inline-flex items-center gap-0.5 ${
                        completed || unlocked
                          ? 'bg-[#F05A1A] text-white'
                          : 'bg-[#E4E4E8] text-[#8A8A8E]'
                      }`}
                    >
                      <Crown className="w-2.5 h-2.5" strokeWidth={2} />
                      {raceCount > 1 ? `R${raceCount}` : 'Boss'}
                    </span>
                  ) : isCurrent ? (
                    <span className="w-2 h-2 rounded-full bg-[#F05A1A]" title="Current stage" />
                  ) : null}
                </div>

                {/* Middle: Objective Label */}
                <div className="min-w-0 my-0.5">
                  <div
                    className={`text-[12px] font-semibold truncate leading-tight ${
                      isSelected && !completed
                        ? 'text-[#F05A1A]'
                        : completed
                        ? 'text-white/90'
                        : unlocked
                        ? 'text-[#111111]'
                        : 'text-[#8A8A8E]'
                    }`}
                  >
                    {OBJECTIVE_SHORT[stage.winCondition.type]}
                  </div>
                </div>

                {/* Bottom: 3-Star Rating */}
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-3 h-3 ${
                        n <= nodeStars
                          ? 'text-[#F05A1A] fill-[#F05A1A]'
                          : completed
                          ? 'text-white/25'
                          : 'text-[#D6D6DC]'
                      }`}
                      strokeWidth={1.75}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};