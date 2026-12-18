import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  padding?: 'sm' | 'md' | 'none';
}

export const Card: React.FC<CardProps> = ({
  children,
  padding = 'md',
  className = '',
  ...rest
}) => {
  const padClass = padding === 'none' ? '' : padding === 'sm' ? 'p-3' : 'p-4';
  return (
    <div
      className={`bg-white dark:bg-[#141720] border border-[#ECECEE] dark:border-white/10 text-[#111111] dark:text-[#F3F4F6] rounded-[20px] shadow-soft animate-card-enter ${padClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};
