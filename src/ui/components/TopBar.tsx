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
      className={`z-20 w-full flex items-center justify-between gap-1.5 shrink-0 min-h-[36px] ${className}`}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        {leftMode !== 'none' && (
          <button
            type="button"
            onClick={onLeftClick}
            aria-label={leftMode === 'back' ? 'Go back' : 'Open menu'}
            className="press-feedback w-9 h-9 min-w-[36px] min-h-[36px] rounded-full bg-black/55 hover:bg-black/75 border border-white/18 flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
          >
            {leftMode === 'back' ? (
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
            ) : (
              <Menu className="w-3.5 h-3.5" strokeWidth={1.8} />
            )}
          </button>
        )}

        <h1 className="text-[clamp(13px,1.9dvw,17px)] font-semibold text-white tracking-tight truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
          {title}
        </h1>
      </div>

      {centerContent && (
        <div className="flex items-center justify-center gap-1.5 shrink-0 min-w-0">
          {centerContent}
        </div>
      )}

      {rightContent && (
        <div className="flex items-center justify-end gap-1.5 shrink-0 min-w-0">
          {rightContent}
        </div>
      )}
    </header>
  );
};
