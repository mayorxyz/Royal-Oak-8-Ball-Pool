import React from 'react';
import { Lock } from 'lucide-react';
import { Chip } from './Chip';

interface OptionCardProps {
  selected: boolean;
  disabled?: boolean;
  title: string;
  tag?: string;
  lockLabel?: string;
  rightValue: string;
  rightSubValue?: string;
  description?: string;
  chips?: string[];
  onClick: () => void;
}

export const OptionCard: React.FC<OptionCardProps> = ({
  selected,
  disabled = false,
  title,
  tag,
  lockLabel,
  rightValue,
  rightSubValue,
  description,
  chips = [],
  onClick,
}) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`press-feedback w-full text-left bg-white rounded-[20px] p-4 shadow-soft transition-colors ${
        disabled
          ? 'border border-[#ECECEE] opacity-60 cursor-not-allowed'
          : selected
          ? 'border-[1.5px] border-[#111111] cursor-pointer'
          : 'border border-[#ECECEE] cursor-pointer'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {/* Radio / Lock indicator */}
          {disabled ? (
            <div className="mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 bg-[#F4F4F6] text-[#8A8A8E]">
              <Lock className="w-3 h-3" strokeWidth={2} />
            </div>
          ) : (
            <div
              className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                selected ? 'border-[#111111]' : 'border-[#B5B5BA]'
              }`}
            >
              {selected && <div className="w-2.5 h-2.5 rounded-full bg-[#F05A1A]" />}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[15px] font-semibold text-[#111111]">{title}</span>
              {lockLabel ? (
                <Chip variant="neutral">{lockLabel}</Chip>
              ) : (
                tag && <Chip variant="accent">{tag}</Chip>
              )}
            </div>
            {description && (
              <p className="text-[13px] text-[#8A8A8E] mt-1 leading-snug">{description}</p>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[14px] font-semibold font-num text-[#111111] whitespace-nowrap">
            {rightValue}
          </div>
          {rightSubValue && (
            <div className="text-[11px] font-num text-[#8A8A8E] whitespace-nowrap mt-0.5">
              {rightSubValue}
            </div>
          )}
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mt-3 pl-8 flex items-center gap-1.5 flex-wrap">
          {chips.map((c) => (
            <Chip key={c} variant="neutral">
              {c}
            </Chip>
          ))}
        </div>
      )}
    </button>
  );
};
