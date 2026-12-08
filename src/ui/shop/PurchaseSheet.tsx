import React from 'react';
import { Coins, X } from 'lucide-react';
import { BallSetSkin, CueSkin, TableClothSkin, getPrice } from '../../data/skins';
import { Button, Chip } from '../components';
import { RarityChip } from './RarityChip';
import {
  BallSetPreviewCanvas,
  CuePreviewCanvas,
  TablePreviewCanvas,
} from './ShopPreviewCanvas';

export type ShopCategory = 'cues' | 'tables' | 'balls';

export type ShopSkinItem =
  | { category: 'cues'; item: CueSkin }
  | { category: 'tables'; item: TableClothSkin }
  | { category: 'balls'; item: BallSetSkin };

interface PurchaseSheetProps {
  target: ShopSkinItem | null;
  coins: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export const PurchaseSheet: React.FC<PurchaseSheetProps> = ({
  target,
  coins,
  onCancel,
  onConfirm,
}) => {
  if (!target) return null;

  const { item, category } = target;
  const price = getPrice(item);
  const remaining = coins - price;
  const canAfford = remaining >= 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex justify-end"
      onClick={onCancel}
    >
      <div
        className="w-[360px] max-w-[calc(100vw-24px)] h-full bg-white border-l border-[#ECECEE] rounded-l-[24px] p-4 flex flex-col justify-between gap-3 animate-panel-right overflow-y-auto custom-scroll safe-area-inset"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[18px] font-semibold text-[#111111]">{item.name}</h2>
                <RarityChip rarity={item.rarity} />
              </div>
              <p className="text-[12px] text-[#8A8A8E] mt-1">{item.description}</p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close purchase confirmation"
              className="press-feedback w-11 h-11 rounded-full bg-[#F4F4F6] flex items-center justify-center text-[#111111] shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>

          {category === 'cues' && <CuePreviewCanvas cue={item} />}
          {category === 'tables' && <TablePreviewCanvas table={item} compact />}
          {category === 'balls' && <BallSetPreviewCanvas ballSet={item} />}

          <div className="rounded-[16px] bg-[#F4F4F6] p-3 space-y-1.5 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-[#8A8A8E]">Current balance</span>
              <span className="font-num font-semibold text-[#111111] inline-flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                {coins}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8A8A8E]">Item price</span>
              <span className="font-num font-semibold text-[#111111]">-{price}</span>
            </div>
            <div className="pt-1.5 border-t border-[#ECECEE] flex items-center justify-between">
              <span className="font-semibold text-[#111111]">Remaining coins</span>
              <Chip variant={canAfford ? 'accent' : 'neutral'}>
                <span className="font-num font-semibold">
                  {canAfford ? remaining : `Need ${Math.abs(remaining)} more`}
                </span>
              </Chip>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1 shrink-0">
          <Button variant="secondary" fullWidth onClick={onCancel} className="min-h-[46px]">
            Cancel
          </Button>
          <Button
            variant="primary"
            fullWidth
            disabled={!canAfford}
            icon={<Coins className="w-4 h-4" strokeWidth={1.75} />}
            onClick={onConfirm}
            className="min-h-[46px]"
          >
            Buy & equip
          </Button>
        </div>
      </div>
    </div>
  );
};
