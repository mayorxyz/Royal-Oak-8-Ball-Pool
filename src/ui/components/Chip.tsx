import React from 'react';

interface ChipProps {
  children: React.ReactNode;
  variant?: 'neutral' | 'accent' | 'dark';
  className?: string;
}

export const Chip: React.FC<ChipProps> = ({
  children,
  variant = 'neutral',
  className = '',
}) => {
  const styles =
    variant === 'accent'
      ? 'bg-[#FFF1EA] dark:bg-[#F05A1A]/18 text-[#F05A1A] dark:text-[#FF8547]'
      : variant === 'dark'
      ? 'bg-[#222224] dark:bg-[#222736] text-white'
      : 'bg-[#F4F4F6] dark:bg-[#1C202C] text-[#111111] dark:text-[#F3F4F6]';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[12px] font-medium leading-none whitespace-nowrap ${styles} ${className}`}
    >
      {children}
    </span>
  );
};
