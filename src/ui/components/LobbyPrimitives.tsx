import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface LobbyProgressBarProps {
  current: number;
  total: number;
  label?: string;
  fillColor?: string;
  className?: string;
  heightClass?: string;
}

export const LobbyProgressBar: React.FC<LobbyProgressBarProps> = ({
  current,
  total,
  label,
  fillColor = 'linear-gradient(180deg, #4FE634 0%, #26A611 100%)',
  className = '',
  heightClass = 'h-5',
}) => {
  const safeTotal = Math.max(1, total);
  const clamped = Math.max(0, Math.min(safeTotal, current));
  const pct = Math.round((clamped / safeTotal) * 100);
  const text = label ?? `${clamped}/${safeTotal}`;

  return (
    <div
      className={`relative w-full ${heightClass} rounded-full bg-[#0B1220]/95 border border-white/20 overflow-hidden shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)] ${className}`}
    >
      <div
        className="h-full rounded-full transition-[width] duration-200"
        style={{
          width: `${pct}%`,
          background: fillColor,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
        }}
      />
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold font-num text-white lobby-text-shadow leading-none pointer-events-none">
        {text}
      </span>
    </div>
  );
};

interface LobbyBadgeProps {
  count?: number | string;
  className?: string;
}

export const LobbyBadge: React.FC<LobbyBadgeProps> = ({ count = '!', className = '' }) => (
  <span
    className={`pointer-events-none inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#E52421] border-[1.5px] border-white text-white text-[10px] font-black leading-none shadow-[0_2px_5px_rgba(0,0,0,0.5)] ${className}`}
  >
    {count}
  </span>
);

interface LobbyBackButtonProps {
  onClick: () => void;
  ariaLabel?: string;
  className?: string;
}

export const LobbyBackButton: React.FC<LobbyBackButtonProps> = ({
  onClick,
  ariaLabel = 'Go back',
  className = '',
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={ariaLabel}
    className={`lobby-press w-11 h-11 rounded-[12px] border-2 border-[#FF7870] bg-gradient-to-b from-[#E9352E] to-[#A61712] shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] flex items-center justify-center text-white cursor-pointer shrink-0 ${className}`}
  >
    <ChevronLeft className="w-6 h-6 stroke-[3]" />
  </button>
);
