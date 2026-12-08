import React from 'react';
import { BallSetSkin } from '../data/skins';
import { PlayerGroup, PoolVariant } from '../modes/types';

interface BallTrayProps {
  group: PlayerGroup;
  pocketedIds: number[];
  ballSkin: BallSetSkin;
  poolVariant?: PoolVariant;
  isActivePlayer?: boolean;
}

export const BallTray: React.FC<BallTrayProps> = ({
  group,
  pocketedIds,
  ballSkin,
  poolVariant = 'eightBall',
  isActivePlayer = false,
}) => {
  if (poolVariant === 'nineBall') {
    const remaining = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((id) => !pocketedIds.includes(id));
    const lowestId = remaining[0] ?? 9;
    if (!isActivePlayer) {
      return <span className="text-[10px] text-[#8A8A8E] leading-none">9-Ball</span>;
    }
    const color = ballSkin.colors[lowestId === 9 ? 1 : lowestId] ?? '#eab308';
    const isNine = lowestId === 9;
    return (
      <div className="flex items-center gap-1">
        <span className="text-[10px] text-[#8A8A8E] leading-none">Hit</span>
        <div
          className="w-4 h-4 rounded-full border border-[#F05A1A] flex items-center justify-center text-[7px] font-bold leading-none overflow-hidden relative"
          style={{
            backgroundColor: isNine ? ballSkin.numberBadgeBg : color,
            color: '#111111',
          }}
        >
          {isNine && (
            <div className="absolute inset-x-0 h-1.5" style={{ backgroundColor: color }} />
          )}
          <span className="relative z-10 bg-white rounded-full w-2.5 h-2.5 flex items-center justify-center text-[7px]">
            {lowestId}
          </span>
        </div>
      </div>
    );
  }

  if (!group) {
    return <span className="text-[10px] text-[#8A8A8E] leading-none">Open</span>;
  }

  const ids = group === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15];
  const remaining = ids.filter((id) => !pocketedIds.includes(id));
  const displayIds = remaining.length > 0 ? remaining : [8];

  return (
    <div className="flex items-center gap-0.5">
      {displayIds.map((id) => {
        const cIdx = id > 8 ? id - 8 : id;
        const color = ballSkin.colors[cIdx] ?? '#18181b';
        const isStripe = id >= 9;
        return (
          <div
            key={id}
            className="w-3.5 h-3.5 rounded-full border border-black/20 flex items-center justify-center text-[7px] font-bold leading-none overflow-hidden relative"
            style={{
              backgroundColor: isStripe ? ballSkin.numberBadgeBg : color,
              color: '#111111',
            }}
          >
            {isStripe && (
              <div className="absolute inset-x-0 h-1.5" style={{ backgroundColor: color }} />
            )}
            <span className="relative z-10 bg-white rounded-full w-2 h-2 flex items-center justify-center text-[6px]">
              {id}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const PocketedTray: React.FC<{
  pocketedIds: number[];
  ballSkin: BallSetSkin;
}> = ({ pocketedIds, ballSkin }) => {
  if (pocketedIds.length === 0) return null;

  return (
    <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 border border-[#ECECEE] shadow-soft max-w-[115px] sm:max-w-[180px] md:max-w-[250px] overflow-x-auto no-scrollbar shrink">
      {pocketedIds.map((id) => {
        const cIdx = id > 8 ? id - 8 : id;
        const color = ballSkin.colors[cIdx] ?? '#18181b';
        const isStripe = id >= 9;
        return (
          <div
            key={id}
            className="w-3.5 h-3.5 rounded-full border border-black/20 flex items-center justify-center text-[7px] font-bold leading-none overflow-hidden relative shrink-0"
            style={{
              backgroundColor: isStripe ? ballSkin.numberBadgeBg : color,
              color: '#111111',
            }}
          >
            {isStripe && (
              <div className="absolute inset-x-0 h-1.5" style={{ backgroundColor: color }} />
            )}
            <span className="relative z-10 bg-white rounded-full w-2 h-2 flex items-center justify-center text-[6px]">
              {id}
            </span>
          </div>
        );
      })}
    </div>
  );
};
