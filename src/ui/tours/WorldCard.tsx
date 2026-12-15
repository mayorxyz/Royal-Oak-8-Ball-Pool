import React from 'react';
import { ArrowRight, Lock, Star } from 'lucide-react';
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
  showcase?: boolean;
  cardStyle?: React.CSSProperties;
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
  showcase = false,
  cardStyle,
}) => {
  const unlocked = unlockStatus.unlocked;
  const lockText =
    unlockStatus.reason ??
    (unlockStatus.starsNeeded > 0
      ? `Need ${unlockStatus.starsNeeded} ★`
      : `Clear W${Math.max(1, world.world - 1)} boss`);

  const sizeClass = showcase
    ? 'snap-center rounded-[22px] p-4 sm:p-5 border-2'
    : `${
        fullWidth
          ? 'w-full h-[170px] h-short:h-[170px]'
          : 'w-[clamp(190px,24dvw,235px)] h-[146px]'
      } rounded-[20px] p-2.5 h-compact:p-2 h-short:p-2 border`;

  const stateClass = showcase
    ? selected
      ? 'border-[#F05A1A] ring-2 ring-[#F05A1A]/40 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55),0_8px_20px_-4px_rgba(240,90,26,0.34),inset_0_1px_1px_rgba(255,255,255,0.35)]'
      : unlocked
      ? 'border-white/20 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)]'
      : 'border-white/15 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.4)]'
    : selected
    ? 'border-[#F05A1A] ring-2 ring-[#F05A1A]/40 scale-100 opacity-100 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.5),0_5px_14px_-4px_rgba(240,90,26,0.28),inset_0_1px_1px_rgba(255,255,255,0.3)] z-10'
    : unlocked
    ? 'border-white/15 scale-[0.94] opacity-85 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.14)] hover:opacity-100 hover:scale-[0.97]'
    : 'border-white/10 scale-[0.92] opacity-70';

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onSelect}
      style={cardStyle}
      className={`press-feedback relative ${sizeClass} shrink-0 overflow-hidden bg-[#111111] text-white text-left transition-[box-shadow,border-color] duration-200 cursor-pointer flex flex-col justify-between will-change-transform ${stateClass}`}
    >
      {/* Full-Card Table Backdrop */}
      <div
        className={`absolute inset-0 pointer-events-none select-none transition-transform duration-300 ${
          selected ? 'scale-108' : 'scale-100'
        } ${!unlocked ? 'grayscale opacity-45' : ''}`}
        aria-hidden="true"
      >
        <TablePreviewCanvas table={world.worldTable} />
      </div>

      {/* Contrast Scrim */}
      <div
        className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/95 via-black/35 to-black/65"
        aria-hidden="true"
      />

      {showcase && (
        <div
          className="absolute inset-0 pointer-events-none rounded-[22px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),inset_0_-12px_24px_rgba(0,0,0,0.48)]"
          aria-hidden="true"
        />
      )}

      {/* Top Row: World Pill & Star Count */}
      <div className="relative z-10 flex items-center justify-between gap-2 w-full">
        <span
          className={`${
            showcase ? 'px-2.5 py-1 text-[12px] sm:text-[13px]' : 'px-2 py-0.5 text-[11px]'
          } rounded-full font-semibold tracking-wide text-white inline-flex items-center gap-1 shadow-sm`}
          style={{
            backgroundColor: unlocked ? '#F05A1A' : 'rgba(0,0,0,0.75)',
          }}
        >
          {!unlocked && <Lock className="w-3 h-3" strokeWidth={2.2} />}
          <span>WORLD {world.world}</span>
        </span>

        <span
          className={`${
            showcase ? 'text-[12px] sm:text-[13px]' : 'text-[11px]'
          } font-semibold font-num inline-flex items-center gap-1 shrink-0 text-white/95 drop-shadow`}
        >
          <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.85} />
          {stars}/30
        </span>
      </div>

      {/* Bottom Row: World Name + Stars / Lock Reason */}
      <div className="relative z-10 flex items-end justify-between gap-3 w-full">
        <div className="min-w-0 flex-1">
          {showcase && unlocked && (
            <div className="h-[3px] w-12 rounded-full mb-1.5 bg-gradient-to-r from-[#FF7A3D] via-[#F05A1A]/65 to-transparent" />
          )}
          <div
            className={`${
              showcase
                ? 'text-[clamp(22px,4dvw,30px)] h-short:text-[clamp(20px,5.2dvh,26px)]'
                : 'text-[clamp(15px,2.2dvw,19px)]'
            } font-bold text-white truncate leading-tight tracking-[-0.02em] drop-shadow`}
          >
            {world.name}
          </div>
          {!unlocked ? (
            <div
              className={`${
                showcase ? 'text-[clamp(12px,2.2dvw,14px)]' : 'text-[12px]'
              } font-semibold text-[#FDBA74] truncate leading-tight mt-0.5 drop-shadow`}
            >
              {lockText}
            </div>
          ) : (
            <div
              className={`${
                showcase ? 'text-[clamp(12px,2.2dvw,14px)]' : 'text-[12px]'
              } text-white/85 truncate leading-tight mt-0.5 drop-shadow`}
            >
              {clearedCount}/10 cleared · {world.worldTable.feltStyle} felt
            </div>
          )}
        </div>

        {showcase && (
          <span
            aria-hidden="true"
            className={`shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-opacity ${
              selected
                ? 'bg-white/18 border-white/35 text-white opacity-100 backdrop-blur-sm'
                : 'bg-black/25 border-white/15 text-white/60 opacity-65'
            }`}
          >
            {unlocked ? (
              <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
            ) : (
              <Lock className="w-4 h-4" strokeWidth={2} />
            )}
          </span>
        )}
      </div>
    </button>
  );
};