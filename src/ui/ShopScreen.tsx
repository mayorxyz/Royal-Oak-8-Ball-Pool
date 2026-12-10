import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Backpack, Check, Coins, Filter } from 'lucide-react';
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
import { Button, Chip, NavRail, TopBar } from './components';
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

  const [tab, setTab] = useState<ShopCategory>('cues');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [selectedIds, setSelectedIds] = useState<Record<ShopCategory, string>>({
    cues: prog.equippedCueId,
    tables: prog.equippedTableId,
    balls: prog.equippedBallSetId,
  });
  const [purchaseTarget, setPurchaseTarget] = useState<ShopSkinItem | null>(null);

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

  const activeCue = CUE_SKINS.find((c) => c.id === selectedIds.cues) ?? equippedCue;
  const activeTable = TABLE_SKINS.find((t) => t.id === selectedIds.tables) ?? TABLE_SKINS[0];
  const activeBalls = BALL_SET_SKINS.find((b) => b.id === selectedIds.balls) ?? BALL_SET_SKINS[0];

  // Pre-render selected skins offscreen so the first match frame doesn't build them.
  useEffect(() => {
    prewarmCueSprite(activeCue);
  }, [activeCue]);

  useEffect(() => {
    prewarmTableSprite(activeTable);
  }, [activeTable]);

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

  // Active detail target based on current tab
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

  return (
    <div className="h-dvh w-screen bg-[#F2F2F4] flex safe-area-landscape gap-3 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 h-full flex flex-col gap-2.5 h-compact:gap-2 overflow-hidden">
        <TopBar
          title="Pro shop"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate('inventory');
                }}
                className="press-feedback min-h-[38px] px-3 rounded-full bg-white border border-[#ECECEE] text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Backpack className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                Inventory
              </button>
              <Chip variant="neutral" className="py-2 px-3 rounded-full bg-white border border-[#ECECEE]">
                <Coins className="w-4 h-4 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[13px]">{prog.coins}</span>
              </Chip>
            </div>
          }
        />

        {/* Shop 3-pane Landscape Layout: Vertical Category Tabs | Preview + Grid | Details Right Panel */}
        <div className="flex-1 min-h-0 flex gap-2.5 overflow-hidden">
          {/* Left Vertical Category Tabs + Filter/Sort */}
          <div className="w-[86px] sm:w-[98px] shrink-0 h-full flex flex-col justify-between gap-2">
            <div className="bg-white border border-[#ECECEE] rounded-[18px] p-1.5 flex flex-col gap-1 shadow-soft">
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
                    className={`press-feedback min-h-[48px] h-compact:min-h-[44px] px-2 rounded-[14px] flex flex-col items-center justify-center cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#111111] text-white'
                        : 'text-[#8A8A8E] hover:bg-[#F4F4F6] hover:text-[#111111]'
                    }`}
                  >
                    <span className="text-[12px] font-semibold leading-none">{c.label}</span>
                    <span className="text-[10px] font-num opacity-75 mt-1 leading-none">
                      {c.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={cycleFilter}
                className="press-feedback min-h-[44px] px-2 rounded-[14px] bg-white border border-[#ECECEE] text-[11px] font-medium text-[#111111] flex items-center justify-center gap-1 capitalize cursor-pointer shadow-soft"
              >
                <Filter className="w-3.5 h-3.5 text-[#F05A1A] shrink-0" strokeWidth={1.75} />
                <span className="truncate">{filter}</span>
              </button>
              <button
                type="button"
                onClick={cycleSort}
                className="press-feedback min-h-[44px] px-2 rounded-[14px] bg-white border border-[#ECECEE] text-[11px] font-medium text-[#111111] flex items-center justify-center gap-1 cursor-pointer shadow-soft"
              >
                <ArrowUpDown className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span className="truncate">
                  {sortMode === 'price_asc' ? 'Low' : sortMode === 'price_desc' ? 'High' : 'Sort'}
                </span>
              </button>
            </div>
          </div>

          {/* Center: Live Preview Panel Top + Scrollable Item Grid Below */}
          <div className="flex-1 min-w-0 h-full flex flex-col gap-2 overflow-hidden">
            {/* Live Preview Strip */}
            <div className="bg-white border border-[#ECECEE] rounded-[18px] p-2.5 shrink-0 shadow-soft">
              {tab === 'cues' && <CuePreviewCanvas cue={activeCue} />}
              {tab === 'tables' && (
                <div className="max-w-[340px] mx-auto">
                  <TablePreviewCanvas table={activeTable} />
                </div>
              )}
              {tab === 'balls' && <BallSetPreviewCanvas ballSet={activeBalls} />}
            </div>

            {/* 2–4 Column Item Grid scrolling inside its own panel */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scroll pr-0.5">
              {tab === 'cues' && (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                  {filteredCues.map((cue) => {
                    const price = getPrice(cue);
                    const owned = prog.ownedCueIds.includes(cue.id);
                    const equipped = prog.equippedCueId === cue.id;
                    const selected = activeCue.id === cue.id;
                    return (
                      <button
                        key={cue.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap();
                          setSelectedIds((prev) => ({ ...prev, cues: cue.id }));
                        }}
                        className={`press-feedback text-left bg-white rounded-[16px] p-2.5 shadow-soft flex flex-col justify-between gap-2 cursor-pointer min-h-[82px] ${
                          selected
                            ? 'border-[1.5px] border-[#111111]'
                            : 'border border-[#ECECEE]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span
                            className="w-6 h-2 rounded-full border border-black/10 shrink-0"
                            style={{ backgroundColor: cue.buttColor }}
                          />
                          {equipped ? (
                            <Chip variant="accent">Eqp</Chip>
                          ) : owned ? (
                            <Chip variant="neutral">Owned</Chip>
                          ) : (
                            <span className="text-[11px] font-num font-semibold text-[#111111]">
                              {price === 0 ? 'Free' : price}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 w-full">
                          <div className="text-[12px] font-semibold text-[#111111] truncate">
                            {cue.name}
                          </div>
                          <div className="text-[10px] text-[#8A8A8E] capitalize truncate">
                            {cue.rarity}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'tables' && (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                  {filteredTables.map((tbl) => {
                    const price = getPrice(tbl);
                    const owned = prog.ownedTableIds.includes(tbl.id);
                    const equipped = prog.equippedTableId === tbl.id;
                    const selected = activeTable.id === tbl.id;
                    return (
                      <button
                        key={tbl.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap();
                          setSelectedIds((prev) => ({ ...prev, tables: tbl.id }));
                        }}
                        className={`press-feedback text-left bg-white rounded-[16px] p-2.5 shadow-soft flex flex-col justify-between gap-2 cursor-pointer min-h-[82px] ${
                          selected
                            ? 'border-[1.5px] border-[#111111]'
                            : 'border border-[#ECECEE]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span
                            className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: tbl.feltPrimary }}
                          />
                          {equipped ? (
                            <Chip variant="accent">Eqp</Chip>
                          ) : owned ? (
                            <Chip variant="neutral">Owned</Chip>
                          ) : (
                            <span className="text-[11px] font-num font-semibold text-[#111111]">
                              {price === 0 ? 'Free' : price}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 w-full">
                          <div className="text-[12px] font-semibold text-[#111111] truncate">
                            {tbl.name}
                          </div>
                          <div className="text-[10px] text-[#8A8A8E] capitalize truncate">
                            {tbl.rarity}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'balls' && (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                  {filteredBalls.map((bs) => {
                    const price = getPrice(bs);
                    const owned = prog.ownedBallSetIds.includes(bs.id);
                    const equipped = prog.equippedBallSetId === bs.id;
                    const selected = activeBalls.id === bs.id;
                    return (
                      <button
                        key={bs.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap();
                          setSelectedIds((prev) => ({ ...prev, balls: bs.id }));
                        }}
                        className={`press-feedback text-left bg-white rounded-[16px] p-2.5 shadow-soft flex flex-col justify-between gap-2 cursor-pointer min-h-[82px] ${
                          selected
                            ? 'border-[1.5px] border-[#111111]'
                            : 'border border-[#ECECEE]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <div className="flex items-center -space-x-1">
                            {[1, 2, 3].map((idx) => (
                              <span
                                key={idx}
                                className="w-3.5 h-3.5 rounded-full border border-white"
                                style={{ backgroundColor: bs.colors[idx] }}
                              />
                            ))}
                          </div>
                          {equipped ? (
                            <Chip variant="accent">Eqp</Chip>
                          ) : owned ? (
                            <Chip variant="neutral">Owned</Chip>
                          ) : (
                            <span className="text-[11px] font-num font-semibold text-[#111111]">
                              {price === 0 ? 'Free' : price}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 w-full">
                          <div className="text-[12px] font-semibold text-[#111111] truncate">
                            {bs.name}
                          </div>
                          <div className="text-[10px] text-[#8A8A8E] capitalize truncate">
                            {bs.rarity}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Selected Item Details + Buy / Equip CTA */}
          <aside className="w-[215px] sm:w-[250px] lg:w-[290px] shrink-0 h-full bg-white border border-[#ECECEE] rounded-[20px] p-3.5 shadow-soft flex flex-col justify-between gap-2.5 overflow-hidden">
            <div className="space-y-2.5 min-h-0 overflow-y-auto custom-scroll pr-0.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <RarityChip rarity={detail.item.rarity} />
                <Chip variant="neutral">
                  {detail.price === 0 ? (
                    'Free'
                  ) : (
                    <>
                      <Coins className="w-3 h-3 text-[#F05A1A]" strokeWidth={1.75} />
                      <span className="font-num">{detail.price}</span>
                    </>
                  )}
                </Chip>
              </div>

              <div>
                <h2 className="text-[16px] font-semibold text-[#111111] leading-snug">
                  {detail.item.name}
                </h2>
                <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">
                  {detail.item.description}
                </p>
              </div>

              {detail.category === 'cues' && (
                <CueComparisonBars cue={detail.item} equippedCue={equippedCue} />
              )}

              {detail.category === 'tables' && (
                <div className="rounded-[12px] bg-[#F4F4F6] p-2.5 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8A8A8E]">Pockets</span>
                    <span className="font-medium text-[#111111] capitalize">
                      {detail.item.pocketType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#8A8A8E]">Center mark</span>
                    <span className="font-medium text-[#111111] truncate max-w-[120px]">
                      {detail.item.centerLogo ?? 'Clean felt'}
                    </span>
                  </div>
                </div>
              )}

              {detail.category === 'balls' && (
                <div className="rounded-[12px] bg-[#F4F4F6] p-2.5 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8A8A8E]">Finish</span>
                    <span className="font-medium text-[#111111] capitalize">
                      {detail.item.finish}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#8A8A8E]">Cue ball</span>
                    <span className="font-medium text-[#111111]">
                      {detail.item.cueBallMark === 'red-dot' ? 'Pro red dot' : 'Classic'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <Button
              fullWidth
              variant={detail.equipped ? 'secondary' : detail.owned ? 'dark' : 'primary'}
              disabled={detail.equipped || (!detail.owned && !affordable)}
              className="min-h-[46px] h-compact:min-h-[44px] shrink-0"
              icon={
                detail.equipped ? (
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                ) : !detail.owned ? (
                  <Coins className="w-4 h-4" strokeWidth={1.75} />
                ) : undefined
              }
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
            >
              {detail.equipped
                ? 'Equipped'
                : detail.owned
                ? 'Equip'
                : affordable
                ? `Buy · ${detail.price}`
                : `Need ${detail.price - prog.coins}`}
            </Button>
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
