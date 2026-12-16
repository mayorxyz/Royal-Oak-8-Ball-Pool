import React from 'react';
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
}) => {
  const clearedCount = stages.filter((s) => tourProgress[s.id]?.completed).length;
  const worldStars = stages.reduce((sum, s) => sum + (tourProgress[s.id]?.stars ?? 0), 0);

  return (
    <section className="flex-1 h-full min-w-0 min-h-0 bg-gradient-to-b from-white via-[#FAFAFC] to-[#F2F3F7] border border-white/90 rounded-[20px] p-2 sm:p-2.5 h-xs:p-1.5 shadow-[0_14px_28px_-12px_rgba(17,17,17,0.14),inset_0_1px_1px_#ffffff] flex flex-col gap-1.5 h-xs:gap-1 overflow-hidden">
      {/* Compact World Progress Strip */}
      <div className="flex items-center justify-between gap-2 px-0.5 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-2 py-0.5 rounded-full bg-[#111111] text-white text-[10px] sm:text-[11px] font-num font-bold uppercase tracking-wider shrink-0">
            World {world.world}
          </span>
          <span className="text-[12px] font-bold text-[#111111] truncate">{world.name}</span>
          {!worldUnlockStatus.unlocked && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/25 text-[10px] font-semibold text-[#F05A1A] truncate">
              <Lock className="w-3 h-3 shrink-0" strokeWidth={2.2} />
              <span className="truncate">{worldUnlockStatus.reason ?? 'Locked'}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] sm:text-[12px] font-num font-bold text-[#6E6E74] shrink-0">
          <span>
            {clearedCount}/{stages.length}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[#111111]">
            <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={2} />
            {worldStars}/{stages.length * 3}
          </span>
        </div>
      </div>

      {/* Zero-Scroll 5x2 Landscape Stage Matrix */}
      <div className="flex-1 min-h-0 grid grid-cols-5 grid-rows-2 gap-1.5 sm:gap-2 overflow-hidden p-0.5">
        {stages.map((stage) => {
          const unlocked = isStageUnlocked(stage.id);
          const rec = tourProgress[stage.id];
          const completed = Boolean(rec?.completed);
          const isBoss = stage.stageNumber === 10;
          const raceCount = stage.winCondition.type === 'match' ? stage.winCondition.raceTo : 1;
          const isSelected = selectedStageId === stage.id;
          const isCurrent = unlocked && !completed && stage.id === currentStageId;
          const nodeStars = rec?.stars ?? 0;

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => {
                onSelectStage(stage.id);
                onOpenStage?.(stage.id);
              }}
              aria-label={`Stage ${stage.stageNumber}: ${stage.title}${
                completed ? ', completed' : unlocked ? '' : ', locked'
              }`}
              className={`press-feedback group relative min-w-[44px] min-h-[44px] rounded-[14px] p-1.5 sm:p-2 h-xs:p-1.5 text-left flex flex-col justify-between border cursor-pointer transition-all duration-150 overflow-hidden select-none ${
                isSelected
                  ? 'z-10 ring-2 ring-[#F05A1A] ring-offset-1 ring-offset-white shadow-[0_8px_18px_-6px_rgba(240,90,26,0.42)]'
                  : ''
              } ${
                completed
                  ? 'bg-gradient-to-br from-[#252833] via-[#171920] to-[#101115] text-white border-[#343743]'
                  : unlocked
                  ? isCurrent
                    ? 'bg-gradient-to-br from-[#FFF8F3] to-white text-[#111111] border-[#F05A1A]/70'
                    : 'bg-gradient-to-br from-white to-[#F5F5F8] text-[#111111] border-[#E2E3EA] hover:border-[#C8C9D4]'
                  : 'bg-gradient-to-br from-[#F1F1F3] to-[#E7E7EB] text-[#8A8A8E] border-[#E0E0E6] opacity-80'
              }`}
            >
              {/* Stage number and status */}
              <div className="relative z-10 flex items-center justify-between gap-1 w-full">
                <span
                  className={`font-num text-[17px] sm:text-[21px] h-xs:text-[15px] font-black leading-none tracking-tight ${
                    completed ? 'text-white' : unlocked ? 'text-[#17181D]' : 'text-[#8A8A8E]'
                  }`}
                >
                  {String(stage.stageNumber).padStart(2, '0')}
                </span>

                {isBoss ? (
                  <span
                    className={`px-1 py-0.5 rounded-[5px] text-[8px] font-extrabold uppercase leading-none inline-flex items-center gap-0.5 ${
                      completed || unlocked ? 'bg-[#F05A1A] text-white' : 'bg-[#DCDCE2] text-[#7A7A82]'
                    }`}
                  >
                    <Crown className="w-2.5 h-2.5" strokeWidth={2.2} />
                    {raceCount > 1 ? `R${raceCount}` : 'Boss'}
                  </span>
                ) : !unlocked ? (
                  <Lock className="w-3 h-3 opacity-70 shrink-0" strokeWidth={2.2} />
                ) : completed ? (
                  <Check className="w-3.5 h-3.5 text-[#FF7A3D] shrink-0" strokeWidth={3} />
                ) : isCurrent ? (
                  <Flame className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A] shrink-0" />
                ) : null}
              </div>

              {/* Objective and stage title */}
              <div className="relative z-10 min-w-0">
                <div
                  className={`text-[9px] font-extrabold uppercase tracking-[0.08em] truncate ${
                    completed
                      ? 'text-[#FF8A52]'
                      : isSelected || isCurrent
                      ? 'text-[#F05A1A]'
                      : unlocked
                      ? 'text-[#777780]'
                      : 'text-[#8A8A8E]'
                  }`}
                >
                  {OBJECTIVE_SHORT[stage.winCondition.type]}
                </div>
                <div
                  className={`text-[10px] sm:text-[11px] h-xs:text-[10px] font-bold leading-tight truncate ${
                    completed ? 'text-white/90' : unlocked ? 'text-[#22232A]' : 'text-[#8A8A8E]'
                  }`}
                >
                  {stage.title}
                </div>
              </div>

              {/* Earned-star footer */}
              <div
                className={`relative z-10 flex items-center justify-between gap-1 border-t pt-1 ${
                  completed ? 'border-white/10' : 'border-black/[0.07]'
                }`}
              >
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => {
                    const earned = n <= nodeStars;
                    return (
                      <Star
                        key={n}
                        className={`w-3 h-3 ${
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
                <span
                  className={`hidden sm:inline text-[9px] font-bold font-num ${
                    completed ? 'text-white/45' : 'text-[#96969E]'
                  }`}
                >
                  {nodeStars}/3
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};