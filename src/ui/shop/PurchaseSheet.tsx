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
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-40 bg-black/45 flex portrait:items-end portrait:justify-center landscape:justify-end"
      onClick={onCancel}
    >
      <div
        className="w-full portrait:max-h-[88dvh] portrait:rounded-t-[24px] portrait:border-t landscape:w-[min(360px,calc(100dvw-20px))] landscape:h-dvh landscape:border-l landscape:rounded-l-[24px] bg-white border-[#ECECEE] flex flex-col overflow-hidden animate-panel-right safe-area-inset"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 p-3.5 border-b border-[#ECECEE] flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[clamp(16px,2.2dvw,18px)] font-semibold text-[#111111] leading-tight">
                {item.name}
              </h2>
              <RarityChip rarity={item.rarity} />
            </div>
            <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">{item.description}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close purchase confirmation"
            className="press-feedback w-11 h-11 rounded-full bg-[#F4F4F6] hover:bg-[#ECECEE] flex items-center justify-center text-[#111111] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3.5 space-y-3">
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

        <div className="shrink-0 p-3.5 border-t border-[#ECECEE] bg-white grid grid-cols-2 gap-2.5">
          <Button variant="secondary" fullWidth onClick={onCancel} className="min-h-[44px]">
            Cancel
          </Button>
          <Button
            variant="primary"
            fullWidth
            disabled={!canAfford}
            icon={<Coins className="w-4 h-4" strokeWidth={1.75} />}
            onClick={onConfirm}
            className="min-h-[44px]"
          >
            Buy & equip
          </Button>
        </div>
      </div>
    </div>
  );
};
