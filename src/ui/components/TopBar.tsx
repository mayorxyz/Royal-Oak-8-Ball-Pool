import React from 'react';
import { ArrowLeft, Menu } from 'lucide-react';

interface TopBarProps {
  title: string;
  leftMode?: 'back' | 'menu' | 'none';
  onLeftClick?: () => void;
  rightContent?: React.ReactNode;
  className?: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  leftMode = 'back',
  onLeftClick,
  rightContent,
  className = '',
}) => {
  return (
    <header
      className={`w-full flex items-center justify-between gap-3 shrink-0 min-h-[48px] h-compact:min-h-[44px] ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {leftMode !== 'none' && (
          <button
            type="button"
            onClick={onLeftClick}
            aria-label={leftMode === 'back' ? 'Go back' : 'Open menu'}
            className="press-feedback w-12 h-12 h-compact:w-11 h-compact:h-11 rounded-full bg-white border border-[#ECECEE] flex items-center justify-center text-[#111111] cursor-pointer shrink-0"
          >
            {leftMode === 'back' ? (
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            )}
          </button>
        )}

        <h1 className="text-[20px] h-compact:text-[18px] font-semibold text-[#111111] tracking-tight truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0">
        {rightContent}
      </div>
    </header>
  );
};
