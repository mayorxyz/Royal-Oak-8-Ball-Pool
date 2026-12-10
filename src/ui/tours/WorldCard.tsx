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
  fullWidth?: boolean;
}

export const WorldCard: React.FC<WorldCardProps> = ({
  world,
  stars,
  clearedCount,
  unlockStatus,
  selected,
  onSelect,
  cardRef,
  fullWidth = false,
}) => {
  const unlocked = unlockStatus.unlocked;
  const lockText =
    unlockStatus.reason ??
    (unlockStatus.starsNeeded > 0
      ? `Need ${unlockStatus.starsNeeded} ★`
      : `Clear W${Math.max(1, world.world - 1)} boss`);

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onSelect}
      className={`press-feedback relative ${
        fullWidth
          ? 'w-full h-[96px] h-short:h-[88px]'
          : 'w-[clamp(190px,30dvw,240px)] portrait:w-[clamp(190px,56dvw,260px)] h-[96px] h-compact:h-[88px] h-short:h-[92px] portrait:h-[104px]'
      } shrink-0 rounded-[18px] overflow-hidden border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between p-2.5 h-compact:p-2 h-short:p-2 will-change-transform ${
        selected
          ? 'border-[#F05A1A] ring-2 ring-[#F05A1A]/35 scale-100 opacity-100 shadow-md z-10'
          : unlocked
          ? 'border-black/15 scale-[0.94] opacity-85 hover:opacity-100 hover:scale-[0.97]'
          : 'border-black/10 scale-[0.92] opacity-70'
      }`}
    >
      {/* Full-Card Table Backdrop */}
      <div
        className={`absolute inset-0 pointer-events-none select-none transition-transform duration-300 ${
          selected ? 'scale-110' : 'scale-100'
        } ${!unlocked ? 'grayscale opacity-50' : ''}`}
        aria-hidden="true"
      >
        <TablePreviewCanvas table={world.worldTable} />
      </div>

      {/* Contrast Scrim */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity ${
          selected
            ? 'bg-gradient-to-t from-black/95 via-black/60 to-black/55'
            : 'bg-gradient-to-t from-black/90 via-black/70 to-black/65'
        }`}
        aria-hidden="true"
      />

      {/* Top Row: World Pill & Stage Count */}
      <div className="relative z-10 flex items-center justify-between gap-1.5 w-full">
        <span
          className="px-2 py-0.5 rounded-full text-[11px] font-bold tracking-wide text-white inline-flex items-center gap-1"
          style={{
            backgroundColor: unlocked ? world.accentColor : 'rgba(255,255,255,0.16)',
          }}
        >
          {!unlocked && <Lock className="w-2.5 h-2.5" strokeWidth={2.2} />}
          <span>WORLD {world.world}</span>
        </span>

        <span
          className={`px-1.5 py-0.5 rounded-[6px] text-[12px] font-bold font-num bg-black/55 border border-white/10 ${
            clearedCount === 10 ? 'text-[#F05A1A]' : 'text-white/90'
          }`}
        >
          {clearedCount}/10
        </span>
      </div>

      {/* Bottom Row: World Name + Stars / Lock Reason */}
      <div className="relative z-10 flex items-end justify-between gap-2 w-full">
        <div className="min-w-0">
          <div className="text-[13px] font-bold text-white truncate leading-tight">
            {world.name}
          </div>
          {!unlocked ? (
            <div className="text-[12px] font-semibold text-[#FDBA74] truncate leading-tight mt-0.5">
              {lockText}
            </div>
          ) : (
            <div className="text-[12px] text-white/70 truncate leading-tight mt-0.5">
              {world.worldTable.feltStyle} felt
            </div>
          )}
        </div>

        {unlocked && (
          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 border border-white/15 text-[12px] font-bold font-num text-white">
            <Star
              className="w-3 h-3 text-[#F05A1A] fill-[#F05A1A] shrink-0"
              strokeWidth={1.75}
            />
            {stars}/30
          </span>
        )}
      </div>
    </button>
  );
};