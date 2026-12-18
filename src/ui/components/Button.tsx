import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'dark' | 'hero-white' | 'hero-outline';
  fullWidth?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  fullWidth = false,
  icon,
  className = '',
  ...rest
}) => {
  const base =
    'press-feedback inline-flex items-center justify-center gap-2 rounded-full font-semibold text-[clamp(13px,1.7dvw,14px)] whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed';

  const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'min-h-[44px] h-[clamp(44px,11dvh,50px)] px-5 bg-[#F05A1A] hover:bg-[#DF4E10] text-white',
    secondary:
      'min-h-[44px] h-[clamp(44px,10dvh,48px)] px-4 bg-white dark:bg-[#1E2330] hover:bg-[#F9F9FB] dark:hover:bg-[#272D3D] text-[#111111] dark:text-[#F3F4F6] border border-[#ECECEE] dark:border-white/12',
    dark: 'min-h-[44px] h-[clamp(44px,10dvh,48px)] px-4 bg-[#111111] dark:bg-[#242938] hover:bg-[#222224] dark:hover:bg-[#2F364A] text-white border border-transparent dark:border-white/12',
    'hero-white': 'min-h-[44px] px-4 bg-white dark:bg-[#242938] hover:bg-[#F4F4F6] dark:hover:bg-[#2F364A] text-[#111111] dark:text-white border border-transparent dark:border-white/12',
    'hero-outline':
      'min-h-[44px] px-4 bg-transparent hover:bg-white/10 text-white border border-white/25',
  };

  return (
    <button
      className={`${base} ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      <span className="truncate">{children}</span>
    </button>
  );
};
