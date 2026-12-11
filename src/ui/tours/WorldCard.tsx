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
          ? 'w-full h-[170px] h-short:h-[170px]'
          : 'w-[clamp(190px,30dvw,240px)] portrait:w-[clamp(190px,56dvw,260px)] h-[170px] h-compact:h-[170px] h-short:h-[170px] portrait:h-[170px]'
      } shrink-0 rounded-[20px] overflow-hidden border bg-[#111111] text-white text-left transition-all duration-200 cursor-pointer flex flex-col justify-between p-2.5 h-compact:p-2 h-short:p-2 will-change-transform ${
        selected
          ? 'border-[#F05A1A] ring-2 ring-[#F05A1A]/40 scale-100 opacity-100 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.5),0_5px_14px_-4px_rgba(240,90,26,0.28),inset_0_1px_1px_rgba(255,255,255,0.3)] z-10'
          : unlocked
          ? 'border-white/15 scale-[0.94] opacity-85 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.14)] hover:opacity-100 hover:scale-[0.97]'
          : 'border-white/10 scale-[0.92] opacity-70'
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
          'bg-gradient-to-t from-black/95 via-black/35 to-black/65'
        }`}
        aria-hidden="true"
      />

      {/* Top Row: World Pill & Stage Count */}
      <div className="relative z-10 flex items-center justify-between gap-1.5 w-full">
        <span
          className="px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide text-white inline-flex items-center gap-1 shadow-sm"
          style={{
            backgroundColor: unlocked ? '#F05A1A' : 'rgba(0,0,0,0.72)',
          }}
        >
          {!unlocked && <Lock className="w-2.5 h-2.5" strokeWidth={2.2} />}
          <span>WORLD {world.world}</span>
        </span>

        <span className="text-[11px] font-semibold font-num inline-flex items-center gap-1 shrink-0 text-white/90 drop-shadow">
          <Star className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
          {stars}/30
        </span>
      </div>

      {/* Bottom Row: World Name + Stars / Lock Reason */}
      <div className="relative z-10 flex items-end justify-between gap-2 w-full">
        <div className="min-w-0">
          <div className="text-[clamp(15px,2.4dvw,21px)] font-bold text-white truncate leading-tight tracking-[-0.02em] drop-shadow">
            {world.name}
          </div>
          {!unlocked ? (
            <div className="text-[12px] font-semibold text-[#FDBA74] truncate leading-tight mt-0.5 drop-shadow">
              {lockText}
            </div>
          ) : (
            <div className="text-[12px] text-white/80 truncate leading-tight mt-0.5 drop-shadow">
              {clearedCount}/10 cleared · {world.worldTable.feltStyle} felt
            </div>
          )}
        </div>
      </div>
    </button>
  );
};