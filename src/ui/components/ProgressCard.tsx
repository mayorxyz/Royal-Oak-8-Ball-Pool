import React from 'react';

interface ProgressCardProps {
  title: string;
  subtitle: string;
  progress: number; // 0..1
  ticks?: number;
}

export const ProgressCard: React.FC<ProgressCardProps> = ({
  title,
  subtitle,
  progress,
  ticks = 24,
}) => {
  const filledCount = Math.round(Math.max(0, Math.min(1, progress)) * ticks);

  return (
    <div className="bg-[#111111] text-white rounded-[20px] p-5 animate-card-enter">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[18px] font-semibold tracking-tight">{title}</h2>
        <span className="text-[14px] font-semibold font-num text-[#F05A1A]">
          {Math.round(progress * 100)}%
        </span>
      </div>
      <p className="text-[13px] text-[#9A9A9A] mt-1">{subtitle}</p>

      {/* Tick-mark progress bar in orange */}
      <div className="mt-5 flex items-center justify-between gap-1">
        {Array.from({ length: ticks }).map((_, idx) => (
          <div
            key={idx}
            className={`h-5 flex-1 rounded-[3px] transition-colors duration-150 ${
              idx < filledCount ? 'bg-[#F05A1A]' : 'bg-white/15'
            }`}
          />
        ))}
      </div>
    </div>
  );
};
