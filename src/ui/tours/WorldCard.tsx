import React from 'react';
import { Lock, Star } from 'lucide-react';
import { WorldDef } from '../../modes/types';
import { WorldUnlockStatus } from '../../store/useProgressionStore';
import { TablePreviewCanvas } from '../shop/ShopPreviewCanvas';

interface WorldCardProps {
  world: WorldDef;
  stars: number;
  clearedCount: number;
  unlockStatus: WorldUnlockStatus;
  selected: boolean;
  onSelect: () => void;
  cardRef?: (el: HTMLButtonElement | null) => void;
}

export const WorldCard: React.FC<WorldCardProps> = ({
  world,
  stars,
  clearedCount,
  unlockStatus,
  selected,
  onSelect,
  cardRef,
}) => {
  const unlocked = unlockStatus.unlocked;
  const lockText =
    unlockStatus.reason ??
    (unlockStatus.starsNeeded > 0
      ? `Need ${unlockStatus.starsNeeded} stars`
      : `Clear W${Math.max(1, world.world - 1)} boss`);

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onSelect}
      className={`press-feedback relative w-[196px] sm:w-[216px] shrink-0 rounded-[20px] overflow-hidden border text-left transition-all cursor-pointer flex flex-col justify-between ${
        selected
          ? 'bg-[#111111] text-white border-[#111111] ring-2 ring-[#F05A1A]'
          : unlocked
          ? 'bg-white text-[#111111] border-[#ECECEE] hover:border-[#111111]/40 shadow-soft'
          : 'bg-white/80 text-[#8A8A8E] border-[#ECECEE]'
      }`}
    >
      <div className="h-[3px] w-full shrink-0" style={{ backgroundColor: world.accentColor }} />

      <div className="p-2.5 h-compact:p-2 flex items-center gap-2.5">
        <div className="w-[62px] h-compact:w-[54px] shrink-0 relative rounded-[10px] overflow-hidden">
          <TablePreviewCanvas table={world.worldTable} compact />
          {!unlocked && (
            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
              <Lock className="w-3.5 h-3.5 text-white" strokeWidth={2} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span
              className={`text-[11px] font-medium leading-none ${
                selected ? 'text-[#9A9A9A]' : 'text-[#8A8A8E]'
              }`}
            >
              World {world.world}
            </span>
            <span
              className={`text-[11px] font-semibold font-num leading-none ${
                clearedCount === 10
                  ? 'text-[#F05A1A]'
                  : selected
                  ? 'text-white/80'
                  : 'text-[#8A8A8E]'
              }`}
            >
              {clearedCount}/10
            </span>
          </div>

          <div
            className={`text-[13px] h-compact:text-[12px] font-semibold truncate leading-tight ${
              selected ? 'text-white' : unlocked ? 'text-[#111111]' : 'text-[#8A8A8E]'
            }`}
          >
            {world.name}
          </div>

          {unlocked ? (
            <div className="flex items-center gap-1 text-[11px] font-num">
              <Star
                className="w-3 h-3 text-[#F05A1A] fill-[#F05A1A] shrink-0"
                strokeWidth={1.75}
              />
              <span className={selected ? 'text-white font-semibold' : 'text-[#111111] font-semibold'}>
                {stars}/30
              </span>
            </div>
          ) : (
            <div className="text-[10px] font-medium text-[#F05A1A] truncate leading-tight">
              {lockText}
            </div>
          )}
        </div>
      </div>
    </button>
  );
};
