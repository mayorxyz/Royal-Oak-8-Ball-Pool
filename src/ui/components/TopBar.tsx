import React from 'react';
import { ArrowLeft, Menu } from 'lucide-react';

interface TopBarProps {
  title: string;
  leftMode?: 'back' | 'menu' | 'none';
  onLeftClick?: () => void;
  centerContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  className?: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  leftMode = 'back',
  onLeftClick,
  centerContent,
  rightContent,
  className = '',
}) => {
  return (
    <header
      className={`z-20 w-full flex items-center justify-between gap-1 sm:gap-1.5 shrink-0 min-h-[40px] ${className}`}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        {leftMode !== 'none' && (
          <button
            type="button"
            onClick={onLeftClick}
            aria-label={leftMode === 'back' ? 'Go back' : 'Open menu'}
            className="press-feedback hit-expand w-10 h-10 rounded-full bg-white border border-[#ECECEE] flex items-center justify-center text-[#111111] cursor-pointer shrink-0"
          >
            {leftMode === 'back' ? (
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        )}

        <h1 className="text-[clamp(14px,2.5dvw,18px)] font-semibold text-[#111111] tracking-tight truncate">
          {title}
        </h1>
      </div>

      {centerContent && (
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
          {centerContent}
        </div>
      )}

      {rightContent && (
        <div className="flex items-center justify-end gap-1 sm:gap-1.5 shrink-0 min-w-0">
          {rightContent}
        </div>
      )}
    </header>
  );
};
