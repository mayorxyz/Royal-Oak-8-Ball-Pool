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
      ? 'bg-[#FFF1EA] text-[#F05A1A]'
      : variant === 'dark'
      ? 'bg-[#222224] text-white'
      : 'bg-[#F4F4F6] text-[#111111]';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[12px] font-medium leading-none whitespace-nowrap ${styles} ${className}`}
    >
      {children}
    </span>
  );
};
