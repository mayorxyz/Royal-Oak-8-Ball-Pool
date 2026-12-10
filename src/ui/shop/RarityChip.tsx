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
  common: 'bg-[#F4F4F6] text-[#555555]',
  rare: 'bg-[#EAF1FF] text-[#1E40AF]',
  epic: 'bg-[#F3EAFF] text-[#5B21B6]',
  legendary: 'bg-[#FFF1EA] text-[#B23F0C]',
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
