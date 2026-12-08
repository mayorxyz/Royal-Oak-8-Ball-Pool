import React from 'react';
import { Clock, Lock, Play, ShieldAlert, Star } from 'lucide-react';
import { getWorldTableSkin } from '../../data/worldTables';
import { stageReward } from '../../economy/formulas';
import { StageDef } from '../../modes/types';
import { StageRecord, WorldUnlockStatus } from '../../store/useProgressionStore';
import { Button, Chip } from '../components';
import { TablePreviewCanvas } from '../shop/ShopPreviewCanvas';

interface StageDetailsPanelProps {
  stage: StageDef;
  record?: StageRecord;
  unlocked: boolean;
  worldUnlockStatus: WorldUnlockStatus;
  firstClearClaimed: boolean;
  onPlay: () => void;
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
}) => {
  const worldTable = getWorldTableSkin(stage.tableSkinId);
  const objectiveText = formatObjectiveLabel(stage);
  const detailMeta = formatDetailMeta(stage);
  const firstReward = stageReward(stage.world, 1, true);
  const threeStarReward = stageReward(stage.world, 3, true);
  const replayReward = stageReward(stage.world, 3, false);

  const lockCta = !worldUnlockStatus.unlocked
    ? worldUnlockStatus.reason ?? 'Locked'
    : 'Clear previous stage';

  return (
    <aside className="w-[245px] sm:w-[285px] lg:w-[320px] shrink-0 h-full bg-white border border-[#ECECEE] rounded-[20px] p-3.5 h-compact:p-2.5 shadow-soft flex flex-col justify-between gap-2 animate-panel-right overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto custom-scroll space-y-2.5 h-compact:space-y-1.5 pr-0.5">
        <div className="flex items-center justify-between gap-2">
          <Chip variant={unlocked ? 'accent' : 'neutral'}>
            W{stage.world} · Stage {stage.stageNumber}
          </Chip>
          <div className="flex items-center gap-0.5">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-3.5 h-3.5 ${
                  n <= (record?.stars ?? 0)
                    ? 'text-[#F05A1A] fill-[#F05A1A]'
                    : 'text-[#D9D9DD]'
                }`}
                strokeWidth={1.75}
              />
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-[17px] h-compact:text-[15px] font-semibold text-[#111111] leading-snug">
            {stage.title}
          </h3>
          <p className="text-[12px] text-[#8A8A8E] mt-0.5 leading-snug">{stage.subtitle}</p>
        </div>

        <div className="rounded-[14px] bg-[#F4F4F6] p-2.5 h-compact:p-2 flex items-center gap-2.5">
          <div className="w-[82px] h-compact:w-[70px] shrink-0 rounded-[10px] overflow-hidden">
            <TablePreviewCanvas table={worldTable} compact />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <span className="inline-block px-2 py-0.5 rounded-[6px] bg-white text-[10px] font-semibold text-[#111111] border border-[#ECECEE]">
              World table
            </span>
            <div className="text-[12px] font-semibold text-[#111111] truncate">
              {worldTable.name}
            </div>
            <div className="text-[11px] text-[#8A8A8E] truncate">
              {worldTable.feltPattern} felt · {worldTable.pocketType}
            </div>
          </div>
        </div>

        <div className="rounded-[14px] bg-[#F4F4F6] p-2.5 h-compact:p-2 space-y-1.5 text-[12px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#8A8A8E]">Objective</span>
            <span className="font-medium text-[#111111] truncate">{objectiveText}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#8A8A8E] inline-flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" strokeWidth={1.75} />
              Rules
            </span>
            <span className="font-medium text-[#111111] truncate">{stage.ruleSet.levelName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#8A8A8E] inline-flex items-center gap-1">
              <Clock className="w-3 h-3" strokeWidth={1.75} />
              Shot clock
            </span>
            <span className="font-semibold font-num text-[#111111]">{stage.shotTimeSec}s</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#8A8A8E]">{detailMeta.label}</span>
            <span className="font-semibold font-num text-[#111111]">{detailMeta.value}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#8A8A8E]">
              {firstClearClaimed ? 'Replay (3★)' : 'First-clear'}
            </span>
            <span className="font-semibold font-num text-[#F05A1A]">
              {firstClearClaimed
                ? `+${replayReward} coins`
                : `+${firstReward}–${threeStarReward} coins`}
            </span>
          </div>
        </div>
      </div>

      <Button
        variant="primary"
        fullWidth
        disabled={!unlocked}
        icon={
          unlocked ? (
            <Play className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <Lock className="w-4 h-4" strokeWidth={1.75} />
          )
        }
        onClick={onPlay}
        className="min-h-[46px] h-compact:min-h-[42px] shrink-0"
      >
        {unlocked ? (record?.completed ? 'Replay stage' : 'Play stage') : lockCta}
      </Button>
    </aside>
  );
};
