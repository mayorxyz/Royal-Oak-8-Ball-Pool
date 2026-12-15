import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Coins, Lock, Play, ShieldAlert, Sparkles, Star } from 'lucide-react';
import { getTableSkin } from '../../data/skins';
import { stageReward } from '../../economy/formulas';
import { StageDef } from '../../modes/types';
import { StageRecord, WorldUnlockStatus } from '../../store/useProgressionStore';
import { Chip } from '../components';
import { TablePreviewCanvas } from '../shop/ShopPreviewCanvas';

interface StageDetailsPanelProps {
  stage: StageDef;
  record?: StageRecord;
  unlocked: boolean;
  worldUnlockStatus: WorldUnlockStatus;
  firstClearClaimed: boolean;
  onPlay: () => void;
  collapsed?: boolean;
  onToggle?: () => void;
  fullWidth?: boolean;
}

function formatObjectiveLabel(stage: StageDef): string {
  const wc = stage.winCondition;
  const gameName = stage.tourId === 'nineBall' ? '9-Ball' : '8-Ball';
  switch (wc.type) {
    case 'match':
      return wc.raceTo > 1
        ? `Race to ${wc.raceTo} vs ${wc.botName}`
        : `${gameName} vs ${wc.botName}`;
    case 'run_out':
      return `Run out (${wc.targetOrder.length} balls)`;
    case 'safety_stage':
      return 'Zero-foul clear';
    case 'bank_shot':
      return 'Bank shot clear';
    case 'combo_kick':
      return 'Combo / kick clear';
    case 'break_and_run':
      return `Break & run (${wc.ballCount} balls)`;
    case 'nine_on_combo':
      return '9-ball carom combo';
    case 'clear_shots':
      return 'Shot-limited clear';
  }
}

function formatDetailMeta(stage: StageDef): { label: string; value: string } {
  const wc = stage.winCondition;
  if (wc.type === 'match') {
    const tier = wc.botDifficulty.charAt(0).toUpperCase() + wc.botDifficulty.slice(1);
    return {
      label: 'Bot tier',
      value: wc.raceTo > 1 ? `${tier} · Race ${wc.raceTo}` : tier,
    };
  }
  if (wc.type === 'break_and_run') {
    return { label: 'Requirement', value: 'No misses' };
  }
  return { label: 'Shot limit', value: `${wc.maxShots} shots` };
}

export const StageDetailsPanel: React.FC<StageDetailsPanelProps> = ({
  stage,
  record,
  unlocked,
  worldUnlockStatus,
  firstClearClaimed,
  onPlay,
  collapsed = false,
  onToggle,
  fullWidth = false,
}) => {
  const [tableTilt, setTableTilt] = useState({ rx: 0, ry: 0, active: false });

  const worldTable = getTableSkin(stage.tableSkinId);
  const objectiveText = formatObjectiveLabel(stage);
  const detailMeta = formatDetailMeta(stage);
  const firstReward = stageReward(stage.world, 1, true);
  const threeStarReward = stageReward(stage.world, 3, true);
  const replayReward = stageReward(stage.world, 3, false);

  const lockCta = !worldUnlockStatus.unlocked
    ? worldUnlockStatus.reason ?? 'Locked'
    : 'Clear previous stage';

  const handleTablePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTableTilt({
      rx: -ny * 14,
      ry: nx * 16,
      active: true,
    });
  };

  const resetTableTilt = () => setTableTilt({ rx: 0, ry: 0, active: false });

  if (fullWidth) {
    const earnedStars = record?.stars ?? 0;
    const playLabel = unlocked ? (record?.completed ? 'Replay' : 'Play') : lockCta;

    return (
      <aside
        key={stage.id}
        className="relative w-full h-full shrink-0 rounded-[20px] p-2.5 flex flex-col gap-2 overflow-hidden bg-gradient-to-b from-white via-[#FAFAFC] to-[#F1F2F6] border border-white/90 shadow-[0_12px_24px_-10px_rgba(17,17,17,0.14),inset_0_1px_1px_#ffffff]"
      >
        {/* Compact header: badge + title + stars + play */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Chip
              variant={unlocked ? 'accent' : 'neutral'}
              className="shrink-0 leading-none"
            >
              W{stage.world} · Stage {stage.stageNumber}
            </Chip>
            <h3 className="text-[14px] font-bold text-[#111111] truncate leading-tight">
              {stage.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#F4F4F7] border border-[#E6E6EB]">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-3 h-3 ${
                    n <= earnedStars ? 'text-[#F05A1A] fill-[#F05A1A]' : 'text-[#D2D2D8]'
                  }`}
                  strokeWidth={1.85}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={!unlocked}
              onClick={onPlay}
              className={`min-h-[36px] px-3 rounded-[11px] font-bold text-[12px] flex items-center justify-center gap-1.5 transition-all duration-150 select-none ${
                unlocked
                  ? 'cursor-pointer text-white bg-gradient-to-b from-[#FF6E2E] to-[#E64D0E] border border-[#FF854D]/60 shadow-[0_3px_0_#A83304,inset_0_1px_1px_rgba(255,255,255,0.45)] hover:brightness-105 active:translate-y-[2px] active:shadow-[0_1px_0_#A83304]'
                  : 'cursor-not-allowed text-[#8A8A8E] bg-[#E8E8EC] border border-[#DCDCE2]'
              }`}
            >
              {unlocked ? (
                <Play className="w-3.5 h-3.5 fill-white" strokeWidth={2} />
              ) : (
                <Lock className="w-3.5 h-3.5" strokeWidth={2} />
              )}
              <span className="truncate max-w-[120px]">{playLabel}</span>
            </button>
          </div>
        </div>

        {/* Body: left table showcase, right spec sheet */}
        <div className="flex-1 min-h-0 flex portrait:flex-col landscape:flex-row gap-2 portrait:overflow-y-auto portrait:custom-scroll">
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
            <p className="text-[12px] text-[#7A7A80] leading-snug line-clamp-2">
              {stage.subtitle}
            </p>
            <div className="relative rounded-[14px] bg-gradient-to-br from-[#23252C] via-[#17181D] to-[#0E0F12] p-2 flex items-center gap-2.5 border border-white/15 shadow-[0_8px_18px_-8px_rgba(17,17,17,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)] overflow-hidden">
              <div className="relative z-10 w-[76px] shrink-0 rounded-[9px] overflow-hidden ring-1 ring-white/20 shadow-[0_4px_10px_rgba(0,0,0,0.55)]">
                <TablePreviewCanvas table={worldTable} compact />
              </div>
              <div className="relative z-10 min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-white/12 text-[10px] font-semibold text-white/90 border border-white/15">
                  <Sparkles className="w-2.5 h-2.5 text-[#F05A1A]" />
                  World table
                </span>
                <div className="text-[12px] font-bold text-white truncate mt-0.5">
                  {worldTable.name}
                </div>
                <div className="text-[11px] text-white/65 truncate capitalize">
                  {worldTable.rarity} cloth · {worldTable.pocketType}
                </div>
              </div>
            </div>
          </div>

          <div className="landscape:w-[46%] landscape:max-w-[280px] shrink-0 rounded-[14px] bg-[#F2F3F7] p-2 border border-[#E4E5EC] shadow-[inset_0_2px_5px_rgba(17,17,17,0.05),0_1px_0_#ffffff] flex flex-col justify-between gap-1.5">
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wide text-[#9A9AA0] leading-none">
                  Objective
                </div>
                <div className="text-[11px] font-semibold text-[#111111] truncate mt-0.5">
                  {objectiveText}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wide text-[#9A9AA0] leading-none">
                  Rules
                </div>
                <div className="text-[11px] font-semibold text-[#111111] truncate mt-0.5">
                  {stage.ruleSet.levelName}
                </div>
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-[#9A9AA0] leading-none">
                  <Clock className="w-3 h-3 text-[#55555C]" strokeWidth={1.75} />
                  Shot clock
                </div>
                <div className="text-[11px] font-bold font-num text-[#111111] mt-0.5">
                  {stage.shotTimeSec}s
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wide text-[#9A9AA0] leading-none">
                  {detailMeta.label}
                </div>
                <div className="text-[11px] font-bold font-num text-[#111111] truncate mt-0.5">
                  {detailMeta.value}
                </div>
              </div>
            </div>

            <div className="pt-1.5 border-t border-[#E2E3EA] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#7E7E85] inline-flex items-center gap-1 min-w-0">
                <Coins className="w-3 h-3 text-[#F05A1A]" strokeWidth={1.85} />
                <span className="truncate">
                  {firstClearClaimed ? 'Replay (3★)' : 'First-clear'}
                </span>
              </span>
              <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/25 font-bold font-num text-[11px] text-[#F05A1A]">
                {firstClearClaimed
                  ? `+${replayReward}`
                  : `+${firstReward}–${threeStarReward}`}
              </span>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  if (collapsed) {
    return (
      <aside className="shrink-0 w-[70px] landscape:h-full rounded-[18px] p-2 flex flex-col items-center justify-between gap-2 bg-gradient-to-b from-white via-[#FAFAFC] to-[#F1F2F6] border border-white/90 shadow-[0_12px_24px_-10px_rgba(17,17,17,0.14),inset_0_1px_1px_#ffffff]">
        <button
          type="button"
          aria-label="Show stage details"
          onClick={onToggle}
          className="w-8 h-8 rounded-full bg-white border border-[#E6E6EB] flex items-center justify-center text-[#111111] cursor-pointer shadow-sm active:translate-y-[1px]"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={2} />
        </button>

        <div className="flex flex-col items-center gap-1.5 text-center min-w-0">
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F4F4F7] text-[#111111] border border-[#E6E6EB] leading-none">
            W{stage.world}
          </span>
          <span className="text-[16px] font-bold font-num leading-none text-[#111111]">
            {String(stage.stageNumber).padStart(2, '0')}
          </span>
          <div className="flex flex-col items-center gap-0.5">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-2.5 h-2.5 ${
                  n <= (record?.stars ?? 0)
                    ? 'text-[#F05A1A] fill-[#F05A1A]'
                    : 'text-[#D2D2D8]'
                }`}
                strokeWidth={1.85}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={!unlocked}
          onClick={onPlay}
          aria-label={unlocked ? 'Play stage' : lockCta}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-150 ${
            unlocked
              ? 'cursor-pointer text-white bg-gradient-to-b from-[#FF6E2E] to-[#E64D0E] border border-[#FF854D]/60 shadow-[0_4px_0_#A83304,0_8px_16px_-4px_rgba(240,90,26,0.48),inset_0_1px_1px_rgba(255,255,255,0.45)] active:translate-y-[2px] active:shadow-[0_2px_0_#A83304]'
              : 'cursor-not-allowed text-[#8A8A8E] bg-[#E8E8EC] border border-[#DCDCE2] shadow-[0_3px_0_#CFCFD6,inset_0_1px_0_rgba(255,255,255,0.7)]'
          }`}
        >
          {unlocked ? (
            <Play className="w-5 h-5 fill-white" strokeWidth={2} />
          ) : (
            <Lock className="w-4 h-4" strokeWidth={2} />
          )}
        </button>
      </aside>
    );
  }

  return (
    <aside
      key={stage.id}
      className={`relative ${
        fullWidth
          ? 'w-full h-full'
          : 'portrait:w-full portrait:h-auto landscape:w-[clamp(210px,33dvw,300px)] landscape:h-full'
      } shrink-0 rounded-[22px] p-3 h-compact:p-2.5 flex flex-col justify-between gap-2 animate-panel-right overflow-hidden bg-gradient-to-b from-white via-[#FAFAFC] to-[#F1F2F6] border border-white/90 shadow-[0_18px_36px_-12px_rgba(17,17,17,0.16),0_4px_12px_-2px_rgba(17,17,17,0.06),inset_0_1px_1px_#ffffff]`}
    >
      {onToggle && (
        <button
          type="button"
          aria-label="Hide stage details"
          onClick={onToggle}
          className="hidden landscape:flex absolute top-2 right-2 z-20 w-7 h-7 rounded-full bg-white border border-[#E6E6EB] items-center justify-center text-[#111111] cursor-pointer shadow-sm active:translate-y-[1px]"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={2} />
        </button>
      )}
      <div className="landscape:flex-1 landscape:min-h-0 landscape:overflow-y-auto custom-scroll space-y-2.5 h-compact:space-y-1.5 pr-0.5">
        {/* Top Stage Badge & 3D Popping Stars */}
        <div className="flex items-center justify-between gap-2 landscape:pr-7">
          <Chip
            variant={unlocked ? 'accent' : 'neutral'}
            className={
              unlocked
                ? 'shadow-[0_3px_8px_rgba(240,90,26,0.25),inset_0_1px_0_rgba(255,255,255,0.4)]'
                : 'shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]'
            }
          >
            W{stage.world} · Stage {stage.stageNumber}
          </Chip>

          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#F4F4F7] border border-[#E6E6EB] shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)]">
            {[1, 2, 3].map((n) => {
              const earned = n <= (record?.stars ?? 0);
              return (
                <Star
                  key={n}
                  style={{ transitionDelay: `${n * 45}ms` }}
                  className={`w-3.5 h-3.5 transition-all duration-300 ${
                    earned
                      ? 'text-[#F05A1A] fill-[#F05A1A] scale-110 drop-shadow-[0_2px_4px_rgba(240,90,26,0.45)]'
                      : 'text-[#D2D2D8] scale-95'
                  }`}
                  strokeWidth={1.85}
                />
              );
            })}
          </div>
        </div>

        {/* Title & Subtitle */}
        <div className="px-0.5">
          <h3 className="text-[clamp(14px,2dvw,17px)] font-bold text-[#111111] leading-snug tracking-[-0.01em]">
            {stage.title}
          </h3>
          <p className="text-[12px] text-[#7A7A80] mt-0.5 leading-snug">{stage.subtitle}</p>
        </div>

        {/* Interactive 3D Tilt Table Showcase Card */}
        <div
          onPointerMove={handleTablePointerMove}
          onPointerLeave={resetTableTilt}
          style={{
            transform: `perspective(700px) rotateX(${tableTilt.rx}deg) rotateY(${tableTilt.ry}deg) translateZ(0)`,
          }}
          className="group relative rounded-[16px] bg-gradient-to-br from-[#23252C] via-[#17181D] to-[#0E0F12] p-2.5 h-compact:p-2 flex items-center gap-2.5 border border-white/15 shadow-[0_10px_22px_-8px_rgba(17,17,17,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-transform duration-200 ease-out will-change-transform cursor-default"
        >
          {/* Ambient felt glow behind table preview */}
          <div
            className="absolute -left-2 top-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-[#F05A1A]/20 blur-xl pointer-events-none group-hover:bg-[#F05A1A]/30 transition-colors"
            aria-hidden="true"
          />

          <div
            style={{
              transform: tableTilt.active ? 'translateZ(14px) scale(1.04)' : 'translateZ(0)',
            }}
            className="relative z-10 w-[clamp(64px,10dvw,82px)] shrink-0 rounded-[11px] overflow-hidden ring-1 ring-white/20 shadow-[0_6px_14px_rgba(0,0,0,0.55)] transition-transform duration-200"
          >
            <TablePreviewCanvas table={worldTable} compact />
          </div>

          <div className="relative z-10 min-w-0 flex-1 space-y-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-white/12 text-[11px] font-semibold text-white/90 border border-white/15 backdrop-blur-xs">
              <Sparkles className="w-2.5 h-2.5 text-[#F05A1A]" />
              World table
            </span>
            <div className="text-[12px] font-bold text-white truncate drop-shadow-xs">
              {worldTable.name}
            </div>
            <div className="text-[11px] text-white/65 truncate capitalize">
              {worldTable.rarity} cloth · {worldTable.pocketType}
            </div>
          </div>
        </div>

        {/* Recessed Spec Sheet Container */}
        <div className="rounded-[16px] bg-[#F2F3F7] p-2.5 h-compact:p-2 space-y-1.5 text-[12px] border border-[#E4E5EC] shadow-[inset_0_2px_5px_rgba(17,17,17,0.05),0_1px_0_#ffffff]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7E7E85]">Objective</span>
            <span className="font-semibold text-[#111111] truncate">{objectiveText}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7E7E85] inline-flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-[#55555C]" strokeWidth={1.75} />
              Rules
            </span>
            <span className="font-semibold text-[#111111] truncate">{stage.ruleSet.levelName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7E7E85] inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#55555C]" strokeWidth={1.75} />
              Shot clock
            </span>
            <span className="font-bold font-num text-[#111111]">{stage.shotTimeSec}s</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7E7E85]">{detailMeta.label}</span>
            <span className="font-bold font-num text-[#111111]">{detailMeta.value}</span>
          </div>

          <div className="pt-1 mt-1 border-t border-[#E2E3EA] flex items-center justify-between gap-2">
            <span className="text-[#7E7E85] inline-flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              {firstClearClaimed ? 'Replay (3★)' : 'First-clear'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/25 font-bold font-num text-[#F05A1A] shadow-[0_1px_2px_rgba(240,90,26,0.12)]">
              {firstClearClaimed
                ? `+${replayReward} coins`
                : `+${firstReward}–${threeStarReward} coins`}
            </span>
          </div>
        </div>
      </div>

      {/* Tactile 3D Extruded Play CTA */}
      <button
        type="button"
        disabled={!unlocked}
        onClick={onPlay}
        className={`relative w-full min-h-[46px] shrink-0 rounded-[14px] px-4 font-bold text-[14px] flex items-center justify-center gap-2 transition-all duration-150 select-none ${
          unlocked
            ? 'cursor-pointer text-white bg-gradient-to-b from-[#FF6E2E] to-[#E64D0E] border border-[#FF854D]/60 shadow-[0_5px_0_#A83304,0_10px_20px_-4px_rgba(240,90,26,0.48),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_2px_0_#A83304,0_4px_10px_-2px_rgba(240,90,26,0.4)]'
            : 'cursor-not-allowed text-[#8A8A8E] bg-[#E8E8EC] border border-[#DCDCE2] shadow-[0_3px_0_#CFCFD6,inset_0_1px_0_rgba(255,255,255,0.7)]'
        }`}
      >
        {unlocked ? (
          <Play className="w-4 h-4 fill-white" strokeWidth={2} />
        ) : (
          <Lock className="w-4 h-4" strokeWidth={2} />
        )}
        <span className="truncate">
          {unlocked ? (record?.completed ? 'Replay stage' : 'Play stage') : lockCta}
        </span>
      </button>
    </aside>
  );
};