import React from 'react';
import { Rarity } from '../../data/skins';

interface RarityChipProps {
  rarity?: Rarity;
  className?: string;
}

const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

const RARITY_CLASSES: Record<Rarity, string> = {
  common: 'bg-[#F4F4F6] dark:bg-white/10 text-[#555555] dark:text-[#D1D5DB]',
  rare: 'bg-[#EAF1FF] dark:bg-blue-500/20 text-[#1E40AF] dark:text-blue-300',
  epic: 'bg-[#F3EAFF] dark:bg-purple-500/20 text-[#5B21B6] dark:text-purple-300',
  legendary: 'bg-[#FFF1EA] dark:bg-[#F05A1A]/20 text-[#B23F0C] dark:text-[#FF9E6D]',
};

export const RarityChip: React.FC<RarityChipProps> = ({ rarity = 'common', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold leading-5 whitespace-nowrap ${RARITY_CLASSES[rarity]} ${className}`}
    >
      {RARITY_LABELS[rarity]}
    </span>
  );
};
