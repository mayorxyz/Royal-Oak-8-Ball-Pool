import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Backpack,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Filter,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  BALL_SET_SKINS,
  BallSetSkin,
  CUE_SKINS,
  CueSkin,
  Rarity,
  TABLE_SKINS,
  TableClothSkin,
  getCueSkin,
  getPrice,
} from '../data/skins';
import { prewarmCueSprite, prewarmTableSprite } from '../render/textures';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Chip, NavRail, useSwipeGuard } from './components';
import {
  BallSetPreviewCanvas,
  CueComparisonBars,
  CuePreviewCanvas,
  PurchaseSheet,
  RarityChip,
  ShopCategory,
  ShopSkinItem,
  TablePreviewCanvas,
} from './shop';

type FilterMode = 'all' | 'owned' | Rarity;
type SortMode = 'default' | 'price_asc' | 'price_desc';

const FILTER_CYCLE: FilterMode[] = ['all', 'owned', 'common', 'rare', 'epic', 'legendary'];

export const ShopScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const prog = useProgressionStore();
  const swipeGuard = useSwipeGuard();

  const [tab, setTab] = useState<ShopCategory>('cues');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [selectedIds, setSelectedIds] = useState<Record<ShopCategory, string>>({
    cues: prog.equippedCueId,
    tables: prog.equippedTableId,
    balls: prog.equippedBallSetId,
  });
  const [purchaseTarget, setPurchaseTarget] = useState<ShopSkinItem | null>(null);
  const [stageTilt, setStageTilt] = useState({ rx: 0, ry: 0, active: false });

  const shelfRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const equippedCue = getCueSkin(prog.equippedCueId);

  const cycleFilter = () => {
    soundEngine.playUiTap();
    const idx = FILTER_CYCLE.indexOf(filter);
    setFilter(FILTER_CYCLE[(idx + 1) % FILTER_CYCLE.length]);
  };

  const cycleSort = () => {
    soundEngine.playUiTap();
    setSortMode((prev) =>
      prev === 'default' ? 'price_asc' : prev === 'price_asc' ? 'price_desc' : 'default'
    );
  };

  const applyFilterAndSort = <T extends CueSkin | TableClothSkin | BallSetSkin>(
    list: T[],
    ownedIds: string[]
  ): T[] => {
    const filtered = list.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'owned') return ownedIds.includes(item.id);
      return (item.rarity ?? 'common') === filter;
    });

    if (sortMode === 'price_asc') {
      return [...filtered].sort((a, b) => getPrice(a) - getPrice(b));
    }
    if (sortMode === 'price_desc') {
      return [...filtered].sort((a, b) => getPrice(b) - getPrice(a));
    }
    return filtered;
  };

  const filteredCues = useMemo(
    () => applyFilterAndSort(CUE_SKINS, prog.ownedCueIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter, sortMode, prog.ownedCueIds]
  );

  const filteredTables = useMemo(
    () => applyFilterAndSort(TABLE_SKINS, prog.ownedTableIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter, sortMode, prog.ownedTableIds]
  );

  const filteredBalls = useMemo(
    () => applyFilterAndSort(BALL_SET_SKINS, prog.ownedBallSetIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter, sortMode, prog.ownedBallSetIds]
  );

  const activeList =
    tab === 'cues' ? filteredCues : tab === 'tables' ? filteredTables : filteredBalls;

  const activeCue = CUE_SKINS.find((c) => c.id === selectedIds.cues) ?? equippedCue;
  const activeTable = TABLE_SKINS.find((t) => t.id === selectedIds.tables) ?? TABLE_SKINS[0];
  const activeBalls = BALL_SET_SKINS.find((b) => b.id === selectedIds.balls) ?? BALL_SET_SKINS[0];

  useEffect(() => {
    prewarmCueSprite(activeCue);
  }, [activeCue]);

  useEffect(() => {
    prewarmTableSprite(activeTable);
  }, [activeTable]);

  const selectItem = (id: string) => {
    soundEngine.playUiTap();
    setSelectedIds((prev) => ({ ...prev, [tab]: id }));
    itemRefs.current[id]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  const stepItem = (dir: -1 | 1) => {
    if (activeList.length === 0) return;
    const currentId =
      tab === 'cues' ? activeCue.id : tab === 'tables' ? activeTable.id : activeBalls.id;
    const idx = activeList.findIndex((i) => i.id === currentId);
    const nextIdx = Math.max(0, Math.min(activeList.length - 1, (idx < 0 ? 0 : idx) + dir));
    selectItem(activeList[nextIdx].id);
  };

  const handleConfirmPurchase = () => {
    if (!purchaseTarget) return;
    const { category, item } = purchaseTarget;
    let success = false;
    if (category === 'cues') success = prog.buyCue(item.id);
    else if (category === 'tables') success = prog.buyTable(item.id);
    else success = prog.buyBallSet(item.id);

    if (success) {
      soundEngine.playWin();
      setSelectedIds((prev) => ({ ...prev, [category]: item.id }));
    }
    setPurchaseTarget(null);
  };

  const detail = useMemo(() => {
    if (tab === 'cues') {
      const item = activeCue;
      return {
        category: 'cues' as const,
        item,
        price: getPrice(item),
        owned: prog.ownedCueIds.includes(item.id),
        equipped: prog.equippedCueId === item.id,
      };
    }
    if (tab === 'tables') {
      const item = activeTable;
      return {
        category: 'tables' as const,
        item,
        price: getPrice(item),
        owned: prog.ownedTableIds.includes(item.id),
        equipped: prog.equippedTableId === item.id,
      };
    }
    const item = activeBalls;
    return {
      category: 'balls' as const,
      item,
      price: getPrice(item),
      owned: prog.ownedBallSetIds.includes(item.id),
      equipped: prog.equippedBallSetId === item.id,
    };
  }, [
    tab,
    activeCue,
    activeTable,
    activeBalls,
    prog.ownedCueIds,
    prog.equippedCueId,
    prog.ownedTableIds,
    prog.equippedTableId,
    prog.ownedBallSetIds,
    prog.equippedBallSetId,
  ]);

  const affordable = prog.coins >= detail.price;

  const handleStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setStageTilt({
      rx: -ny * 7,
      ry: nx * 9,
      active: true,
    });
  };

  const resetStageTilt = () => setStageTilt({ rx: 0, ry: 0, active: false });

  return (
    <div className="h-dvh w-dvw bg-gradient-to-b from-[#EAECEF] to-[#DDE0E7] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 overflow-hidden">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-2 px-0.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-11 h-11 rounded-full bg-white border border-[#E2E2E8] text-[#111111] flex items-center justify-center cursor-pointer shadow-[0_3px_8px_rgba(0,0,0,0.07),inset_0_1px_0_#fff] shrink-0"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(16px,2.2dvw,20px)] font-bold text-[#111111] tracking-tight leading-none truncate">
                Pro Shop
              </h1>
              <p className="hidden sm:block text-[12px] text-[#78787E] mt-1 leading-none truncate">
                Custom cues, championship felt &amp; ball sets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('inventory');
              }}
              className="press-feedback hit-expand min-h-[40px] px-2.5 sm:px-3 rounded-full bg-white border border-[#E2E2E8] text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
            >
              <Backpack className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span>Inventory</span>
            </button>
            <Chip
              variant="neutral"
              className="py-1.5 px-2.5 rounded-full bg-white border border-[#E2E2E8] shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        </header>

        {/* Two-Pane Workspace: Left 3D Stage & Depth Shelf + Right Spec Inspector */}
        <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2.5 custom-scroll">
          {/* Left Stage & Shelf (8 cols in landscape, full width in portrait) */}
          <div className="landscape:col-span-8 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col gap-2 landscape:overflow-hidden">
            {/* Category Switcher + Filter & Sort Controls */}
            <div className="shrink-0 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-white/90 border border-white rounded-[15px] p-1 shadow-[0_4px_12px_-4px_rgba(17,17,17,0.1)]">
                {(
                  [
                    { id: 'cues', label: 'Cues', count: CUE_SKINS.length },
                    { id: 'tables', label: 'Tables', count: TABLE_SKINS.length },
                    { id: 'balls', label: 'Balls', count: BALL_SET_SKINS.length },
                  ] as { id: ShopCategory; label: string; count: number }[]
                ).map((c) => {
                  const active = tab === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setTab(c.id);
                      }}
                      className={`hit-expand min-h-[38px] px-2.5 sm:px-3 rounded-[11px] inline-flex items-center gap-1.5 text-[12px] font-bold cursor-pointer transition-all ${
                        active
                          ? 'bg-[#111111] text-white shadow-xs'
                          : 'text-[#78787E] hover:bg-[#F4F4F7] hover:text-[#111111]'
                      }`}
                    >
                      <span>{c.label}</span>
                      <span className="font-num opacity-75">{c.count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={cycleFilter}
                  className="press-feedback hit-expand min-h-[38px] px-2.5 rounded-[12px] bg-white border border-[#E2E2E8] text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1.5 capitalize cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
                >
                  <Filter className="w-3.5 h-3.5 text-[#F05A1A] shrink-0" strokeWidth={1.85} />
                  <span>{filter}</span>
                </button>
                <button
                  type="button"
                  onClick={cycleSort}
                  className="press-feedback hit-expand min-h-[38px] px-2.5 rounded-[12px] bg-white border border-[#E2E2E8] text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                  <span>
                    {sortMode === 'price_asc' ? 'Low' : sortMode === 'price_desc' ? 'High' : 'Sort'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Previous item"
                  onClick={() => stepItem(-1)}
                  className="hidden sm:flex press-feedback w-11 h-11 rounded-full bg-white border border-[#E2E2E8] text-[#111111] items-center justify-center cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  aria-label="Next item"
                  onClick={() => stepItem(1)}
                  className="hidden sm:flex press-feedback w-11 h-11 rounded-full bg-white border border-[#E2E2E8] text-[#111111] items-center justify-center cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* 3D Tilt Live Preview Stage */}
            <div
              onPointerMove={handleStageMove}
              onPointerLeave={resetStageTilt}
              style={{
                transform: `perspective(1050px) rotateX(${stageTilt.rx}deg) rotateY(${stageTilt.ry}deg)`,
              }}
              className="landscape:flex-1 portrait:min-h-[155px] min-h-0 rounded-[22px] bg-gradient-to-br from-[#23252E] via-[#15161C] to-[#0D0E12] p-3 border border-white/15 shadow-[0_16px_32px_-12px_rgba(17,17,17,0.38),inset_0_1px_1px_rgba(255,255,255,0.2)] flex items-center justify-center overflow-hidden transition-transform duration-200 ease-out will-change-transform"
            >
              <div
                style={{
                  transform: stageTilt.active ? 'translateZ(14px) scale(1.02)' : 'translateZ(0)',
                }}
                className="w-full h-full flex items-center justify-center transition-transform duration-200"
              >
                {tab === 'cues' && <CuePreviewCanvas cue={activeCue} />}
                {tab === 'tables' && (
                  <div className="w-full max-w-[300px]">
                    <TablePreviewCanvas table={activeTable} compact />
                  </div>
                )}
                {tab === 'balls' && <BallSetPreviewCanvas ballSet={activeBalls} />}
              </div>
            </div>

            {/* Depth-Scaled Horizontal Item Shelf */}
            <div className="rounded-[18px] bg-white/95 border border-white p-1.5 sm:p-2 shadow-[0_10px_24px_-10px_rgba(17,17,17,0.14)] shrink-0">
              <div
                ref={shelfRef}
                {...swipeGuard}
                className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-1"
              >
                {activeList.length === 0 ? (
                  <div className="w-full py-3 text-center text-[12px] text-[#8A8A8E]">
                    No items match the current filter.
                  </div>
                ) : (
                  activeList.map((entry) => {
                    const price = getPrice(entry);
                    const owned =
                      tab === 'cues'
                        ? prog.ownedCueIds.includes(entry.id)
                        : tab === 'tables'
                        ? prog.ownedTableIds.includes(entry.id)
                        : prog.ownedBallSetIds.includes(entry.id);
                    const equipped =
                      tab === 'cues'
                        ? prog.equippedCueId === entry.id
                        : tab === 'tables'
                        ? prog.equippedTableId === entry.id
                        : prog.equippedBallSetId === entry.id;
                    const selected = detail.item.id === entry.id;

                    const swatch =
                      tab === 'cues' ? (
                        <span
                          className="w-6 h-2 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: (entry as CueSkin).buttColor }}
                        />
                      ) : tab === 'tables' ? (
                        <span
                          className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: (entry as TableClothSkin).feltPrimary }}
                        />
                      ) : (
                        <div className="flex items-center -space-x-1">
                          {[1, 2, 3].map((idx) => (
                            <span
                              key={idx}
                              className="w-3.5 h-3.5 rounded-full border border-white"
                              style={{
                                backgroundColor: (entry as BallSetSkin).colors[idx],
                              }}
                            />
                          ))}
                        </div>
                      );

                    return (
                      <button
                        key={entry.id}
                        ref={(el) => {
                          itemRefs.current[entry.id] = el;
                        }}
                        type="button"
                        onClick={() => selectItem(entry.id)}
                        className={`w-[144px] sm:w-[154px] min-h-[68px] shrink-0 rounded-[15px] p-2.5 text-left flex flex-col justify-between gap-1.5 cursor-pointer transition-all duration-200 will-change-transform border ${
                          selected
                            ? 'bg-[#111111] text-white border-[#F05A1A] ring-2 ring-[#F05A1A]/35 scale-100 opacity-100 shadow-md z-10'
                            : 'bg-[#F6F7F9] text-[#111111] border-[#E6E6EC] scale-[0.95] opacity-85 hover:opacity-100 hover:scale-[0.98]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          {swatch}
                          {equipped ? (
                            <Chip variant="accent">Eqp</Chip>
                          ) : owned ? (
                            <Chip variant="neutral">Owned</Chip>
                          ) : (
                            <span
                              className={`text-[12px] font-num font-bold ${
                                selected ? 'text-white' : 'text-[#111111]'
                              }`}
                            >
                              {price === 0 ? 'Free' : price}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 w-full">
                          <div className="text-[12px] font-bold truncate leading-tight">
                            {entry.name}
                          </div>
                          <div
                            className={`text-[12px] capitalize truncate ${
                              selected ? 'text-white/70' : 'text-[#78787E]'
                            }`}
                          >
                            {entry.rarity}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right Inspector Rail (4 cols in landscape, full width in portrait) */}
          <aside className="landscape:col-span-4 landscape:h-full portrait:shrink-0 min-h-0 rounded-[22px] bg-gradient-to-b from-white via-[#FAFAFC] to-[#F2F3F7] border border-white/90 p-3.5 shadow-[0_16px_32px_-12px_rgba(17,17,17,0.14),inset_0_1px_1px_#fff] flex flex-col justify-between gap-2.5 landscape:overflow-hidden">
            <div className="space-y-2.5 min-h-0 landscape:overflow-y-auto custom-scroll pr-0.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <RarityChip rarity={detail.item.rarity} />
                <span className="px-2.5 py-1 rounded-full bg-[#F2F3F7] border border-[#E3E4EC] text-[12px] font-bold font-num text-[#111111] inline-flex items-center gap-1">
                  {detail.price === 0 ? (
                    'Free'
                  ) : (
                    <>
                      <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
                      <span>{detail.price}</span>
                    </>
                  )}
                </span>
              </div>

              <div>
                <h2 className="text-[clamp(15px,2.1dvw,17px)] font-bold text-[#111111] leading-snug">
                  {detail.item.name}
                </h2>
                <p className="text-[12px] text-[#78787E] mt-1 leading-snug">
                  {detail.item.description}
                </p>
              </div>

              {detail.category === 'cues' && (
                <CueComparisonBars cue={detail.item} equippedCue={equippedCue} />
              )}

              {detail.category === 'tables' && (
                <div className="rounded-[15px] bg-[#F2F3F7] border border-[#E3E4EC] p-2.5 space-y-1.5 text-[12px] shadow-[inset_0_2px_4px_rgba(17,17,17,0.04)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#78787E]">Pockets</span>
                    <span className="font-bold text-[#111111] capitalize">
                      {detail.item.pocketType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#78787E]">Center mark</span>
                    <span className="font-bold text-[#111111] truncate max-w-[145px]">
                      {detail.item.centerLogo ?? 'Clean felt'}
                    </span>
                  </div>
                </div>
              )}

              {detail.category === 'balls' && (
                <div className="rounded-[15px] bg-[#F2F3F7] border border-[#E3E4EC] p-2.5 space-y-1.5 text-[12px] shadow-[inset_0_2px_4px_rgba(17,17,17,0.04)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#78787E]">Finish</span>
                    <span className="font-bold text-[#111111] capitalize">
                      {detail.item.finish}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#78787E]">Cue ball</span>
                    <span className="font-bold text-[#111111]">
                      {detail.item.cueBallMark === 'red-dot' ? 'Pro red dot' : 'Classic'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Tactile 3D Buy / Equip CTA */}
            <button
              type="button"
              disabled={detail.equipped || (!detail.owned && !affordable)}
              onClick={() => {
                soundEngine.playUiTap();
                if (detail.owned) {
                  if (detail.category === 'cues') prog.equipCue(detail.item.id);
                  else if (detail.category === 'tables') prog.equipTable(detail.item.id);
                  else prog.equipBallSet(detail.item.id);
                } else {
                  setPurchaseTarget({
                    category: detail.category,
                    item: detail.item,
                  } as ShopSkinItem);
                }
              }}
              className={`w-full min-h-[46px] shrink-0 rounded-[14px] px-4 text-[13px] font-bold flex items-center justify-center gap-2 transition-all duration-150 select-none ${
                detail.equipped
                  ? 'cursor-default bg-[#E9EAEE] text-[#6E6E76] border border-[#DCDCE2] shadow-[0_2px_0_#D0D0D8]'
                  : detail.owned
                  ? 'cursor-pointer bg-gradient-to-b from-[#2A2C35] to-[#111216] text-white border border-white/15 shadow-[0_5px_0_#07080A,0_8px_16px_-4px_rgba(17,17,17,0.35)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_2px_0_#07080A]'
                  : affordable
                  ? 'cursor-pointer bg-gradient-to-b from-[#FF6E2E] to-[#E64D0E] text-white border border-[#FF854D]/60 shadow-[0_5px_0_#A83304,0_10px_20px_-4px_rgba(240,90,26,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_2px_0_#A83304]'
                  : 'cursor-not-allowed bg-[#E8E8EC] text-[#8A8A8E] border border-[#DCDCE2] shadow-[0_3px_0_#CFCFD6]'
              }`}
            >
              {detail.equipped ? (
                <Check className="w-4 h-4" strokeWidth={2.2} />
              ) : !detail.owned ? (
                <Coins className="w-4 h-4" strokeWidth={2} />
              ) : null}
              <span className="truncate">
                {detail.equipped
                  ? 'Equipped'
                  : detail.owned
                  ? 'Equip Item'
                  : affordable
                  ? `Buy · ${detail.price}`
                  : `Need ${detail.price - prog.coins}`}
              </span>
            </button>
          </aside>
        </div>
      </div>

      <PurchaseSheet
        target={purchaseTarget}
        coins={prog.coins}
        onCancel={() => {
          soundEngine.playUiTap();
          setPurchaseTarget(null);
        }}
        onConfirm={handleConfirmPurchase}
      />
    </div>
  );
};