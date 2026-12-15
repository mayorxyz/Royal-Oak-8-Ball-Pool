import React, { useEffect, useRef } from 'react';
import { Check, Crown, Flame, Lock, Star } from 'lucide-react';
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
  fullHeight?: boolean;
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
  fullHeight = false,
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
  const worldStars = stages.reduce((sum, s) => sum + (tourProgress[s.id]?.stars ?? 0), 0);

  return (
    <section
      className={`${
        fullHeight
          ? 'flex-1 h-full'
          : 'landscape:flex-1 portrait:h-auto landscape:h-full portrait:shrink-0'
      } min-w-0 bg-gradient-to-b from-white via-[#FAFAFC] to-[#F2F3F7] border border-white/90 rounded-[22px] p-3 h-compact:p-2.5 h-short:p-2 shadow-[0_14px_28px_-12px_rgba(17,17,17,0.14),inset_0_1px_1px_#ffffff] flex flex-col justify-between gap-2 h-short:gap-1.5 overflow-hidden`}
    >
      {/* Compact World Progress Strip */}
      <div className="flex items-center justify-between gap-2 px-0.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-full bg-[#111111] text-white text-[11px] font-num font-bold uppercase tracking-wider shrink-0">
            World {world.world}
          </span>
          <span className="text-[12px] font-bold text-[#111111] truncate">
            {world.name}
          </span>
          {!worldUnlockStatus.unlocked && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/25 text-[11px] font-semibold text-[#F05A1A] truncate">
              <Lock className="w-3 h-3 shrink-0" strokeWidth={2.2} />
              <span className="truncate">{worldUnlockStatus.reason ?? 'Locked'}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[12px] font-num font-bold text-[#6E6E74] shrink-0">
          <span>
            {clearedCount}/{stages.length}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[#111111]">
            <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={2} />
            {worldStars}/{stages.length * 3}
          </span>
        </div>
      </div>

      {/* Stage Matrix: 2-col spacious grid in Portrait, 5x2 in Landscape */}
      <div
        className={`${
          fullHeight
            ? 'flex-1 min-h-0 overflow-y-auto'
            : 'landscape:flex-1 landscape:min-h-0 landscape:overflow-y-auto'
        } custom-scroll py-0.5`}
      >
        <div
          className={`${
            fullHeight ? 'h-full min-h-[300px] landscape:min-h-[146px]' : 'landscape:h-full landscape:min-h-[146px] h-compact:min-h-[124px]'
          } grid portrait:grid-cols-2 landscape:grid-cols-5 landscape:grid-rows-2 gap-2`}
        >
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
                aria-label={`Stage ${stage.stageNumber}: ${stage.title}${completed ? ', completed' : unlocked ? '' : ', locked'}`}
                className={`press-feedback group relative min-h-[66px] landscape:min-h-0 rounded-[16px] p-2.5 h-compact:p-2 text-left flex flex-col justify-between border cursor-pointer transition-all duration-150 will-change-transform overflow-hidden select-none ${
                  isSelected
                    ? 'scale-100 z-10 ring-2 ring-[#F05A1A] ring-offset-1 ring-offset-white shadow-[0_10px_22px_-7px_rgba(240,90,26,0.42)]'
                    : 'scale-[0.985] hover:scale-100'
                } ${
                  completed
                    ? 'bg-gradient-to-br from-[#252833] via-[#171920] to-[#101115] text-white border-[#343743] shadow-[0_4px_0_#0A0B0E]'
                    : unlocked
                    ? isCurrent
                      ? 'bg-gradient-to-br from-[#FFF8F3] to-white text-[#111111] border-[#F05A1A]/70 shadow-[0_4px_0_#E3C2B2]'
                      : 'bg-gradient-to-br from-white to-[#F5F5F8] text-[#111111] border-[#E2E3EA] shadow-[0_4px_0_#DFDFE6] hover:border-[#C8C9D4]'
                    : 'bg-gradient-to-br from-[#F1F1F3] to-[#E7E7EB] text-[#8A8A8E] border-[#E0E0E6] opacity-80'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -right-7 -top-8 h-24 w-24 rounded-full blur-2xl ${
                    completed ? 'bg-[#F05A1A]/15' : isCurrent ? 'bg-[#F05A1A]/10' : 'bg-transparent'
                  }`}
                />

                {/* Stage number and status */}
                <div className="relative z-10 flex items-start justify-between gap-1 w-full">
                  <div className="flex flex-col gap-1">
                    <span className={`text-[9px] font-bold uppercase tracking-[0.16em] ${completed ? 'text-white/45' : unlocked ? 'text-[#92929A]' : 'text-[#A0A0A8]'}`}>
                      Stage
                    </span>
                    <span className={`font-num text-[25px] h-compact:text-[21px] font-black leading-none tracking-tight ${completed ? 'text-white' : unlocked ? 'text-[#17181D]' : 'text-[#8A8A8E]'}`}>
                      {String(stage.stageNumber).padStart(2, '0')}
                    </span>
                  </div>

                  {isBoss ? (
                    <span
                      className={`px-1.5 py-1 rounded-[7px] text-[9px] font-extrabold uppercase tracking-wide leading-none inline-flex items-center gap-0.5 ${
                        completed || unlocked ? 'bg-[#F05A1A] text-white' : 'bg-[#DCDCE2] text-[#7A7A82]'
                      }`}
                    >
                      <Crown className="w-2.5 h-2.5" strokeWidth={2.2} />
                      {raceCount > 1 ? `R${raceCount}` : 'Boss'}
                    </span>
                  ) : !unlocked ? (
                    <span className="w-6 h-6 rounded-full bg-black/5 flex items-center justify-center" title="Locked">
                      <Lock className="w-3 h-3" strokeWidth={2.2} />
                    </span>
                  ) : completed ? (
                    <span className="w-6 h-6 rounded-full bg-[#F05A1A]/15 border border-[#F05A1A]/20 flex items-center justify-center" title="Completed">
                      <Check className="w-3 h-3 text-[#FF7A3D]" strokeWidth={3} />
                    </span>
                  ) : isCurrent ? (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/30 text-[9px] font-extrabold uppercase tracking-wider text-[#F05A1A]" title="Current stage">
                      <Flame className="w-2.5 h-2.5 fill-[#F05A1A]" strokeWidth={2} />
                      Next
                    </span>
                  ) : null}
                </div>

                {/* Objective and stage title */}
                <div className="relative z-10 min-w-0 my-1">
                  <div className={`text-[10px] font-extrabold uppercase tracking-[0.12em] ${completed ? 'text-[#FF8A52]' : isSelected || isCurrent ? 'text-[#F05A1A]' : unlocked ? 'text-[#777780]' : 'text-[#8A8A8E]'}`}>
                    {OBJECTIVE_SHORT[stage.winCondition.type]}
                  </div>
                  <div className={`mt-1 text-[12px] h-compact:text-[11px] font-bold leading-tight line-clamp-2 ${completed ? 'text-white/90' : unlocked ? 'text-[#22232A]' : 'text-[#8A8A8E]'}`}>
                    {stage.title}
                  </div>
                </div>

                {/* Earned-star footer */}
                <div className={`relative z-10 flex items-center justify-between gap-1 border-t pt-1.5 ${completed ? 'border-white/10' : 'border-black/[0.07]'}`}>
                  <span className={`text-[9px] font-bold uppercase tracking-wider ${completed ? 'text-white/45' : 'text-[#96969E]'}`}>
                    {nodeStars}/3 stars
                  </span>
                  <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => {
                    const earned = n <= nodeStars;
                    return (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          earned
                            ? 'text-[#F05A1A] fill-[#F05A1A]'
                            : completed
                            ? 'text-white/25'
                            : 'text-[#D4D4DC]'
                        }`}
                        strokeWidth={1.85}
                      />
                    );
                  })}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};