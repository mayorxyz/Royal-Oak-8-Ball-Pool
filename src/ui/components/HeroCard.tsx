import React from 'react';
import { CircleDot } from 'lucide-react';
import { Button } from './Button';

interface HeroCardProps {
  kicker: string;
  leftTitle: string;
  leftMeta: string;
  rightTitle: string;
  rightMeta: string;
  primaryLabel: string;
  secondaryLabel: string;
  onPrimary: () => void;
  onSecondary: () => void;
  markerIcon?: React.ReactNode;
}

export const HeroCard: React.FC<HeroCardProps> = ({
  kicker,
  leftTitle,
  leftMeta,
  rightTitle,
  rightMeta,
  primaryLabel,
  secondaryLabel,
  onPrimary,
  onSecondary,
  markerIcon,
}) => {
  return (
    <div className="bg-[#111111] text-white rounded-[20px] p-4 h-compact:p-3.5 animate-card-enter flex flex-col justify-between">
      <div className="flex items-center justify-between text-[12px] text-[#9A9A9A]">
        <span className="truncate">{kicker}</span>
      </div>

      <div className="mt-3 h-compact:mt-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[26px] h-compact:text-[22px] lg:text-[32px] font-bold font-num leading-none tracking-[-0.02em] truncate">
            {leftTitle}
          </div>
          <div className="text-[12px] text-[#9A9A9A] mt-1 truncate">{leftMeta}</div>
        </div>

        {/* Dashed progress connector with centered orange marker */}
        <div className="flex-1 flex items-center justify-center min-w-[56px] px-1">
          <div className="w-full border-t border-dashed border-white/25 relative flex items-center justify-center">
            <div className="absolute w-8 h-8 rounded-full bg-[#F05A1A] text-white flex items-center justify-center">
              {markerIcon ?? <CircleDot className="w-4 h-4" strokeWidth={1.75} />}
            </div>
          </div>
        </div>

        <div className="min-w-0 text-right">
          <div className="text-[26px] h-compact:text-[22px] lg:text-[32px] font-bold font-num leading-none tracking-[-0.02em] truncate">
            {rightTitle}
          </div>
          <div className="text-[12px] text-[#9A9A9A] mt-1 truncate">{rightMeta}</div>
        </div>
      </div>

      <div className="mt-4 h-compact:mt-3 grid grid-cols-2 gap-2.5">
        <Button
          variant="hero-white"
          className="min-h-[44px] h-compact:min-h-[40px]"
          onClick={onPrimary}
        >
          {primaryLabel}
        </Button>
        <Button
          variant="hero-outline"
          className="min-h-[44px] h-compact:min-h-[40px]"
          onClick={onSecondary}
        >
          {secondaryLabel}
        </Button>
      </div>
    </div>
  );
};
