import React, { useEffect, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight, Crown, Lock, Star } from 'lucide-react';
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

  const clearedCount = stages.filter((s) => tourProgress[s.id]?.completed).length;
  const worldStars = stages.reduce((acc, s) => acc + (tourProgress[s.id]?.stars ?? 0), 0);
  const selectedIndex = Math.max(
    0,
    stages.findIndex((s) => s.id === selectedStageId)
  );

  const stepStage = (dir: -1 | 1) => {
    const next = stages[selectedIndex + dir];
    if (next) onSelectStage(next.id);
  };

  return (
    <section className="landscape:flex-1 min-w-0 portrait:h-auto landscape:h-full portrait:shrink-0 bg-white border border-[#ECECEE] rounded-[20px] p-3 h-compact:p-2.5 shadow-soft flex flex-col justify-between gap-2 overflow-hidden">
      {/* Header + World Progress */}
      <div className="shrink-0 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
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

          <div className="flex items-center gap-1.5 shrink-0">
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

        {/* Continuous World Completion Bar */}
        <div className="h-1.5 w-full rounded-full bg-[#F2F2F5] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${(clearedCount / Math.max(1, stages.length)) * 100}%`,
              backgroundColor: clearedCount === 10 ? '#F05A1A' : world.accentColor,
            }}
          />
        </div>
      </div>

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
                onClick={() => onSelectStage(stage.id)}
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

      {/* Footer Strip: Quick Stage Stepper + Range */}
      <div className="flex items-center justify-between gap-2 text-[12px] text-[#8A8A8E] shrink-0 pt-1.5 border-t border-[#F4F4F6]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous stage"
            disabled={selectedIndex <= 0}
            onClick={() => stepStage(-1)}
            className="hit-expand w-9 h-9 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center cursor-pointer disabled:opacity-35"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={2} />
          </button>
          <span className="font-num font-medium text-[#111111]">
            Stage {selectedIndex + 1} of {stages.length}
          </span>
          <button
            type="button"
            aria-label="Next stage"
            disabled={selectedIndex >= stages.length - 1}
            onClick={() => stepStage(1)}
            className="hit-expand w-9 h-9 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center cursor-pointer disabled:opacity-35"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <span className="font-num">
          Stages {(world.world - 1) * 10 + 1}–{world.world * 10}
        </span>
      </div>
    </section>
  );
};