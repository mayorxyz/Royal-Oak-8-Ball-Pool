import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { BallSetSkin, CueSkin, TableClothSkin, getPrice } from '../../data/skins';
import { pushBackOverlay } from '../../utils/backStack';
import { formatDollar, formatNumber } from '../../utils/format';
import { Button, Chip, CurrencyIcon } from '../components';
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
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!target) return;
    return pushBackOverlay(() => onCancelRef.current());
  }, [target]);

  if (!target) return null;

  const { item, category } = target;
  const price = getPrice(item);
  const remaining = coins - price;
  const canAfford = remaining >= 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-2 sm:p-3 safe-area-inset"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[540px] max-w-[calc(var(--app-w,100dvw)-16px)] max-h-[calc(var(--app-h,100dvh)-16px)] rounded-[20px] bg-white dark:bg-[#141720] border border-[#ECECEE] dark:border-white/12 text-[#111111] dark:text-[#F3F4F6] shadow-soft dark:shadow-[0_24px_48px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden animate-card-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-3.5 py-2 border-b border-[#ECECEE] dark:border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-[clamp(15px,2.1dvw,18px)] font-semibold text-[#111111] dark:text-[#F3F4F6] leading-tight truncate">
                {item.name}
              </h2>
              <RarityChip rarity={item.rarity} />
            </div>
            <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-0.5 truncate">{item.description}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close purchase confirmation"
            className="press-feedback w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F4F4F6] dark:bg-white/10 hover:bg-[#ECECEE] dark:hover:bg-white/18 flex items-center justify-center text-[#111111] dark:text-white shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden p-3 h-xs:p-2 grid grid-cols-2 gap-3 items-center">
          <div className="min-w-0 h-full max-h-[150px] flex items-center justify-center overflow-hidden">
            {category === 'cues' && <CuePreviewCanvas cue={item} />}
            {category === 'tables' && (
              <div className="w-full max-w-[200px]">
                <TablePreviewCanvas table={item} compact />
              </div>
            )}
            {category === 'balls' && <BallSetPreviewCanvas ballSet={item} />}
          </div>

          <div className="rounded-[14px] bg-[#F4F4F6] dark:bg-[#1C202C] border border-transparent dark:border-white/8 p-2.5 space-y-1.5 text-[12px] sm:text-[13px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Balance</span>
              <span className="font-num font-semibold text-[#111111] dark:text-[#F3F4F6] inline-flex items-center gap-0.5">
                <CurrencyIcon className="w-3.5 h-3.5" strokeWidth={2.4} />
                {formatNumber(coins)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Price</span>
              <span className="font-num font-semibold text-[#111111] dark:text-[#F3F4F6]">-{formatDollar(price)}</span>
            </div>
            <div className="pt-1.5 border-t border-[#E4E4E8] dark:border-white/10 flex items-center justify-between gap-2">
              <span className="font-semibold text-[#111111] dark:text-[#F3F4F6]">After</span>
              <Chip variant={canAfford ? 'accent' : 'neutral'}>
                <span className="font-num font-semibold">
                  {canAfford ? formatDollar(remaining) : `Need ${formatDollar(Math.abs(remaining))}`}
                </span>
              </Chip>
            </div>
          </div>
        </div>

        <div className="shrink-0 px-3.5 py-2 border-t border-[#ECECEE] dark:border-white/10 bg-white dark:bg-[#141720] grid grid-cols-2 gap-2.5">
          <Button variant="secondary" fullWidth onClick={onCancel} className="min-h-[44px]">
            Cancel
          </Button>
          <Button
            variant="primary"
            fullWidth
            disabled={!canAfford}
            icon={<CurrencyIcon tone="bright" className="w-4 h-4" strokeWidth={2.5} />}
            onClick={onConfirm}
            className="min-h-[44px]"
          >
            Buy &amp; equip
          </Button>
        </div>
      </div>
    </div>
  );
};
