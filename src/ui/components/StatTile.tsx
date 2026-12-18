import React from 'react';

interface StatTileProps {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  accent?: boolean;
}

export const StatTile: React.FC<StatTileProps> = ({
  icon,
  value,
  label,
  accent = false,
}) => {
  return (
    <div className="bg-white dark:bg-[#141720] border border-[#ECECEE] dark:border-white/10 rounded-[20px] p-3.5 h-compact:p-2.5 shadow-soft animate-card-enter flex items-center gap-3 min-w-0">
      <div
        className={`w-10 h-10 h-compact:w-9 h-compact:h-9 rounded-full flex items-center justify-center shrink-0 ${
          accent
            ? 'bg-[#FFF1EA] dark:bg-[#F05A1A]/18 text-[#F05A1A]'
            : 'bg-[#F4F4F6] dark:bg-white/10 text-[#111111] dark:text-[#F3F4F6]'
        }`}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <div className="text-[26px] h-compact:text-[22px] lg:text-[30px] font-bold font-num leading-none text-[#111111] dark:text-[#F3F4F6] truncate">
          {value}
        </div>
        <div className="text-[12px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-1 truncate">{label}</div>
      </div>
    </div>
  );
};
