import React from 'react';
import { Clock, Lock, Play, ShieldAlert, Sparkles, Star } from 'lucide-react';
import { getTableSkin } from '../../data/skins';
import { stageReward } from '../../economy/formulas';
import { StageDef } from '../../modes/types';
import { StageRecord, WorldUnlockStatus } from '../../store/useProgressionStore';
import { formatNumber } from '../../utils/format';
import { Chip, CurrencyIcon } from '../components';
import { TablePreviewCanvas } from '../shop/ShopPreviewCanvas';

interface StageDetailsPanelProps {
  stage: StageDef;
  record?: StageRecord;
  unlocked: boolean;
  worldUnlockStatus: WorldUnlockStatus;
  firstClearClaimed: boolean;
  onPlay: () => void;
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
      label: 'Opponent',
      value: wc.raceTo > 1 ? `${tier} · R${wc.raceTo}` : tier,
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
  fullWidth = false,
}) => {
  const worldTable = getTableSkin(stage.tableSkinId);
  const objectiveText = formatObjectiveLabel(stage);
  const detailMeta = formatDetailMeta(stage);
  const firstReward = stageReward(stage.world, 1, true);
  const threeStarReward = stageReward(stage.world, 3, true);
  const replayReward = stageReward(stage.world, 3, false);

  const lockCta = !worldUnlockStatus.unlocked
    ? worldUnlockStatus.reason ?? 'Locked'
    : 'Clear previous stage';

  const earnedStars = record?.stars ?? 0;

  if (fullWidth) {
    const playLabel = unlocked ? (record?.completed ? 'Replay' : 'Play') : lockCta;

    return (
      <aside
        key={stage.id}
        className="relative w-full h-full min-h-0 rounded-[20px] p-2.5 h-xs:p-2 flex flex-col gap-2 h-xs:gap-1.5 overflow-hidden bg-gradient-to-b from-white via-[#FAFAFC] to-[#F1F2F6] dark:from-[#161923] dark:via-[#141720] dark:to-[#10131B] border border-white/90 dark:border-white/10 shadow-[0_12px_24px_-10px_rgba(17,17,17,0.14),inset_0_1px_1px_#ffffff] dark:shadow-[0_14px_28px_-10px_rgba(0,0,0,0.65)]"
      >
        {/* Header: badge + title + stars + play */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Chip variant={unlocked ? 'accent' : 'neutral'} className="shrink-0 leading-none">
              W{stage.world} · S{stage.stageNumber}
            </Chip>
            <h3 className="text-[14px] font-bold text-[#111111] dark:text-[#F3F4F6] truncate leading-tight">
              {stage.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#F4F4F7] dark:bg-[#1C202C] border border-[#E6E6EB] dark:border-white/10">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-3.5 h-3.5 ${
                    n <= earnedStars ? 'text-[#F05A1A] fill-[#F05A1A]' : 'text-[#D2D2D8] dark:text-white/20'
                  }`}
                  strokeWidth={1.85}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={!unlocked}
              onClick={onPlay}
              className={`min-h-[44px] min-w-[84px] px-4 rounded-[12px] font-bold text-[12px] flex items-center justify-center gap-1.5 transition-all select-none ${
                unlocked
                  ? 'cursor-pointer text-white bg-gradient-to-b from-[#FF6E2E] to-[#E64D0E] border border-[#FF854D]/60 shadow-[0_3px_0_#A83304] active:translate-y-[2px]'
                  : 'cursor-not-allowed text-[#8A8A8E] dark:text-white/40 bg-[#E8E8EC] dark:bg-white/8 border border-[#DCDCE2] dark:border-white/10'
              }`}
            >
              {unlocked ? (
                <Play className="w-3.5 h-3.5 fill-white shrink-0" strokeWidth={2} />
              ) : (
                <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              )}
              <span className="truncate max-w-[130px]">{playLabel}</span>
            </button>
          </div>
        </div>

        {/* Body: Left table showcase, Right spec sheet (Zero Scroll) */}
        <div className="flex-1 min-h-0 flex flex-row gap-2 overflow-hidden">
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5 overflow-hidden">
            <p className="text-[11px] sm:text-[12px] text-[#7A7A80] dark:text-[#9CA3AF] leading-snug line-clamp-2">
              {stage.subtitle}
            </p>
            <div className="flex-1 min-h-0 relative rounded-[14px] bg-[#141519] p-2.5 sm:p-3 flex items-end border border-white/15 overflow-hidden">
              <div className="absolute inset-0 z-0">
                <TablePreviewCanvas table={worldTable} fill />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10"
                />
              </div>
              <div className="relative z-10 min-w-0 flex-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-black/68 text-[10px] font-semibold text-white/95 border border-white/20">
                  <Sparkles className="w-2.5 h-2.5 text-[#F05A1A]" />
                  World table
                </span>
                <div className="text-[13px] sm:text-[14px] font-bold text-white truncate mt-0.5">
                  {worldTable.name}
                </div>
                <div className="text-[10px] sm:text-[11px] text-white/80 truncate capitalize">
                  {worldTable.rarity} cloth · {worldTable.pocketType}
                </div>
              </div>
            </div>
          </div>

          <div className="w-[38%] max-w-[245px] shrink-0 rounded-[14px] bg-[#F2F3F7] dark:bg-[#1B1F2B] p-2 sm:p-2.5 border border-[#E4E5EC] dark:border-white/10 flex flex-col justify-between gap-1.5 overflow-hidden">
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
              <div className="min-w-0">
                <div className="text-[9px] uppercase tracking-wide text-[#9A9AA0] dark:text-[#8E96A8] leading-none">
                  Objective
                </div>
                <div className="text-[11px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate mt-0.5">
                  {objectiveText}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[9px] uppercase tracking-wide text-[#9A9AA0] dark:text-[#8E96A8] leading-none">
                  Rules
                </div>
                <div className="text-[11px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate mt-0.5">
                  {stage.ruleSet.levelName}
                </div>
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[9px] uppercase tracking-wide text-[#9A9AA0] dark:text-[#8E96A8] leading-none">
                  <Clock className="w-3 h-3 text-[#55555C] dark:text-[#9CA3AF]" strokeWidth={1.75} />
                  Shot clock
                </div>
                <div className="text-[11px] font-bold font-num text-[#111111] dark:text-[#F3F4F6] mt-0.5">
                  {stage.shotTimeSec}s
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[9px] uppercase tracking-wide text-[#9A9AA0] dark:text-[#8E96A8] leading-none">
                  {detailMeta.label}
                </div>
                <div className="text-[11px] font-bold font-num text-[#111111] dark:text-[#F3F4F6] truncate mt-0.5">
                  {detailMeta.value}
                </div>
              </div>
            </div>

            <div className="pt-1.5 border-t border-[#E2E3EA] dark:border-white/10 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#7E7E85] dark:text-[#9CA3AF] inline-flex items-center gap-1 min-w-0">
                <CurrencyIcon className="w-3 h-3 shrink-0" strokeWidth={2.2} />
                <span className="truncate">
                  {firstClearClaimed ? 'Replay (3★)' : 'First-clear'}
                </span>
              </span>
              <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#ECFDF3] dark:bg-emerald-500/15 border border-[#16A34A]/25 dark:border-emerald-400/25 font-bold font-num text-[11px] text-[#15803D] dark:text-emerald-300">
                {firstClearClaimed
                  ? `+$${formatNumber(replayReward)}`
                  : `+$${formatNumber(firstReward)}–$${formatNumber(threeStarReward)}`}
              </span>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  /* Tablet Side Panel (Zero Scroll) */
  return (
    <aside
      key={stage.id}
      className="relative w-[clamp(240px,30dvw,310px)] h-full shrink-0 rounded-[20px] p-3 flex flex-col justify-between gap-2 overflow-hidden bg-gradient-to-b from-white via-[#FAFAFC] to-[#F1F2F6] dark:from-[#161923] dark:via-[#141720] dark:to-[#10131B] border border-white/90 dark:border-white/10 shadow-[0_14px_28px_-12px_rgba(17,17,17,0.14),inset_0_1px_1px_#ffffff] dark:shadow-[0_14px_28px_-10px_rgba(0,0,0,0.65)]"
    >
      <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <Chip variant={unlocked ? 'accent' : 'neutral'}>
            W{stage.world} · Stage {stage.stageNumber}
          </Chip>

          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#F4F4F7] dark:bg-[#1C202C] border border-[#E6E6EB] dark:border-white/10">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-3.5 h-3.5 ${
                  n <= earnedStars ? 'text-[#F05A1A] fill-[#F05A1A]' : 'text-[#D2D2D8] dark:text-white/20'
                }`}
                strokeWidth={1.85}
              />
            ))}
          </div>
        </div>

        <div className="px-0.5 shrink-0">
          <h3 className="text-[16px] font-bold text-[#111111] dark:text-[#F3F4F6] leading-snug truncate">
            {stage.title}
          </h3>
          <p className="text-[12px] text-[#7A7A80] dark:text-[#9CA3AF] mt-0.5 leading-snug line-clamp-2">
            {stage.subtitle}
          </p>
        </div>

        <div className="relative rounded-[14px] bg-gradient-to-br from-[#23252C] via-[#17181D] to-[#0E0F12] p-2.5 flex items-center gap-2.5 border border-white/15 shrink-0">
          <div className="w-[74px] shrink-0 rounded-[10px] overflow-hidden ring-1 ring-white/20">
            <TablePreviewCanvas table={worldTable} compact />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-white/12 text-[10px] font-semibold text-white/90">
              <Sparkles className="w-2.5 h-2.5 text-[#F05A1A]" />
              World table
            </span>
            <div className="text-[12px] font-bold text-white truncate">{worldTable.name}</div>
            <div className="text-[11px] text-white/65 truncate capitalize">
              {worldTable.rarity} cloth · {worldTable.pocketType}
            </div>
          </div>
        </div>

        <div className="rounded-[14px] bg-[#F2F3F7] dark:bg-[#1B1F2B] p-2.5 space-y-1.5 text-[12px] border border-[#E4E5EC] dark:border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7E7E85] dark:text-[#9CA3AF]">Objective</span>
            <span className="font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">{objectiveText}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7E7E85] dark:text-[#9CA3AF] inline-flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-[#55555C] dark:text-[#9CA3AF]" strokeWidth={1.75} />
              Rules
            </span>
            <span className="font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">{stage.ruleSet.levelName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7E7E85] dark:text-[#9CA3AF] inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#55555C] dark:text-[#9CA3AF]" strokeWidth={1.75} />
              Shot clock
            </span>
            <span className="font-bold font-num text-[#111111] dark:text-[#F3F4F6]">{stage.shotTimeSec}s</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7E7E85] dark:text-[#9CA3AF]">{detailMeta.label}</span>
            <span className="font-bold font-num text-[#111111] dark:text-[#F3F4F6]">{detailMeta.value}</span>
          </div>
          <div className="pt-1.5 border-t border-[#E2E3EA] dark:border-white/10 flex items-center justify-between gap-2">
            <span className="text-[#7E7E85] dark:text-[#9CA3AF] inline-flex items-center gap-1">
              <CurrencyIcon className="w-3.5 h-3.5" strokeWidth={2.2} />
              {firstClearClaimed ? 'Replay (3★)' : 'First-clear'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#ECFDF3] dark:bg-emerald-500/15 border border-[#16A34A]/25 dark:border-emerald-400/25 font-bold font-num text-[#15803D] dark:text-emerald-300">
              {firstClearClaimed
                ? `+$${formatNumber(replayReward)}`
                : `+$${formatNumber(firstReward)}–$${formatNumber(threeStarReward)}`}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={!unlocked}
        onClick={onPlay}
        className={`relative w-full min-h-[46px] shrink-0 rounded-[14px] px-4 font-bold text-[14px] flex items-center justify-center gap-2 transition-all select-none ${
          unlocked
            ? 'cursor-pointer text-white bg-gradient-to-b from-[#FF6E2E] to-[#E64D0E] border border-[#FF854D]/60 shadow-[0_4px_0_#A83304] active:translate-y-[2px]'
            : 'cursor-not-allowed text-[#8A8A8E] dark:text-white/40 bg-[#E8E8EC] dark:bg-white/8 border border-[#DCDCE2] dark:border-white/10'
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