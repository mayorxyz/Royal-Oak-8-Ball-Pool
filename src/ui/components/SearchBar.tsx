import React from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  onFilterClick?: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search stages or modes',
  onFilterClick,
}) => {
  return (
    <div className="bg-white border border-[#ECECEE] rounded-full min-h-[46px] px-3.5 flex items-center gap-2.5 shadow-soft">
      <Search className="w-5 h-5 text-[#8A8A8E] shrink-0" strokeWidth={1.75} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 min-w-0 bg-transparent text-[14px] text-[#111111] placeholder:text-[#8A8A8E] focus:outline-none"
      />
      {onFilterClick && (
        <button
          type="button"
          onClick={onFilterClick}
          aria-label="Filter options"
          className="press-feedback w-10 h-10 -mr-1.5 rounded-full hover:bg-[#F4F4F6] flex items-center justify-center text-[#111111] shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-5 h-5" strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
};
