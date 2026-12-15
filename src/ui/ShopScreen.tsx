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
  CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS,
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

  const shopTables = useMemo(
    () => TABLE_SKINS.filter((t) => !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(t.id)),
    []
  );

  const filteredTables = useMemo(
    () => applyFilterAndSort(shopTables, prog.ownedTableIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shopTables, filter, sortMode, prog.ownedTableIds]
  );

  const filteredBalls = useMemo(
    () => applyFilterAndSort(BALL_SET_SKINS, prog.ownedBallSetIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter, sortMode, prog.ownedBallSetIds]
  );

  const activeList =
    tab === 'cues' ? filteredCues : tab === 'tables' ? filteredTables : filteredBalls;

  const activeCue = useMemo(() => {
    const match = CUE_SKINS.find((c) => c.id === selectedIds.cues);
    if (match && filteredCues.some((c) => c.id === match.id)) return match;
    return filteredCues[0] ?? match ?? equippedCue;
  }, [selectedIds.cues, filteredCues, equippedCue]);

  const activeTable = useMemo(() => {
    const match = shopTables.find((t) => t.id === selectedIds.tables);
    if (match && filteredTables.some((t) => t.id === match.id)) return match;
    return filteredTables[0] ?? match ?? shopTables[0];
  }, [shopTables, selectedIds.tables, filteredTables]);

  const activeBalls = useMemo(() => {
    const match = BALL_SET_SKINS.find((b) => b.id === selectedIds.balls);
    if (match && filteredBalls.some((b) => b.id === match.id)) return match;
    return filteredBalls[0] ?? match ?? BALL_SET_SKINS[0];
  }, [selectedIds.balls, filteredBalls]);

  useEffect(() => {
    prewarmCueSprite(activeCue);
  }, [activeCue]);

  useEffect(() => {
    prewarmTableSprite(activeTable);
  }, [activeTable]);

  const centerItem = (id: string, behavior: ScrollBehavior = 'smooth') => {
    const shelf = shelfRef.current;
    const el = itemRefs.current[id];
    if (!shelf || !el) return;
    shelf.scrollTo({
      left: el.offsetLeft + el.offsetWidth / 2 - shelf.clientWidth / 2,
      top: el.offsetTop + el.offsetHeight / 2 - shelf.clientHeight / 2,
      behavior,
    });
  };

  const selectItem = (id: string) => {
    soundEngine.playUiTap();
    setSelectedIds((prev) => ({ ...prev, [tab]: id }));
    centerItem(id);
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
  const activeIdx = activeList.findIndex((i) => i.id === detail.item.id);

  // Keep the selected card in view after switching tab, filter or sort.
  useEffect(() => {
    centerItem(detail.item.id, 'auto');
  }, [tab, filter, sortMode]);

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-2 px-1 pt-0.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(15px,2.1dvw,19px)] font-black tracking-tight uppercase text-[#111111] leading-none truncate">
                Pro Shop
              </h1>
              <p className="hidden md:block text-[11px] text-[#6E6E74] mt-0.5 leading-none truncate">
                Tournament cues, slate tables &amp; phenolic ball sets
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
              className="press-feedback hit-expand min-h-[34px] px-2.5 sm:px-3 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[11px] sm:text-[12px] font-bold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Backpack className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
              <span>Bag</span>
            </button>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2.1} />
              <span className="font-num font-bold text-[11px] sm:text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        </header>

        {/* Split Layout: Top Realistic Gear Cards -> Transparent Preview Stage -> Bottom Spec & Action */}
        <div className="flex-1 min-h-0 flex portrait:flex-col landscape:flex-row gap-1.5 sm:gap-2 overflow-hidden">
          <div className="shrink-0 landscape:shrink landscape:flex-[1.15] min-w-0 min-h-0 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1.5 flex-wrap px-0.5">
              <div className="flex items-center gap-1 bg-white border border-[#E2E2E7] rounded-full p-0.5">
                {(
                  [
                    { id: 'cues', label: 'Cues', count: CUE_SKINS.length },
                    { id: 'tables', label: 'Tables', count: shopTables.length },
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
                      className={`hit-expand min-h-[32px] px-2.5 sm:px-3 rounded-full inline-flex items-center gap-1 text-[11px] sm:text-[12px] font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#111111] text-white'
                          : 'text-[#6E6E74] hover:text-[#111111]'
                      }`}
                    >
                      <span>{c.label}</span>
                      <span className="font-num opacity-70">{c.count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={cycleFilter}
                  className="press-feedback hit-expand min-h-[32px] px-2.5 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[11px] font-bold text-[#111111] inline-flex items-center gap-1 capitalize cursor-pointer"
                >
                  <Filter className="w-3 h-3 text-[#F05A1A] shrink-0" strokeWidth={2.1} />
                  <span>{filter}</span>
                </button>
                <button
                  type="button"
                  onClick={cycleSort}
                  className="press-feedback hit-expand min-h-[32px] px-2.5 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[11px] font-bold text-[#111111] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpDown className="w-3 h-3 shrink-0" strokeWidth={2.1} />
                  <span>
                    {sortMode === 'price_asc' ? 'Low' : sortMode === 'price_desc' ? 'High' : 'Sort'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Previous item"
                  onClick={() => stepItem(-1)}
                  disabled={activeIdx <= 0}
                  className="disabled:opacity-35 disabled:cursor-default press-feedback w-8 h-8 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  aria-label="Next item"
                  onClick={() => stepItem(1)}
                  disabled={activeIdx < 0 || activeIdx >= activeList.length - 1}
                  className="disabled:opacity-35 disabled:cursor-default press-feedback w-8 h-8 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={2.2} />
                </button>
              </div>
            </div>

            {/* Realistic Gear Cards Strip */}
            <div
              ref={shelfRef}
              {...swipeGuard}
              className="relative no-scrollbar p-1 gap-2 portrait:flex portrait:items-stretch portrait:overflow-x-auto landscape:flex-1 landscape:min-h-0 landscape:overflow-y-auto landscape:grid landscape:grid-cols-[repeat(auto-fill,minmax(136px,1fr))] landscape:auto-rows-max landscape:content-start"
            >
              {activeList.length === 0 ? (
                <div className="w-full col-span-full py-2.5 rounded-[14px] bg-white border border-[#E2E2E7] text-center text-[12px] text-[#78787E]">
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

                  const cueItem = entry as CueSkin;
                  const tableItem = entry as TableClothSkin;
                  const ballItem = entry as BallSetSkin;

                  const avgPower =
                    tab === 'cues'
                      ? Math.round(
                          ((cueItem.power + cueItem.aimLength + cueItem.spin) / 3) * 100
                        )
                      : 0;

                  return (
                    <button
                      key={entry.id}
                      ref={(el) => {
                        itemRefs.current[entry.id] = el;
                      }}
                      type="button"
                      onClick={() => selectItem(entry.id)}
                      className={`portrait:w-[166px] portrait:sm:w-[180px] portrait:shrink-0 min-w-0 rounded-[16px] p-2.5 text-left flex flex-col justify-between gap-2 cursor-pointer transition-all border ${
                        selected
                          ? 'bg-white text-[#111111] border-[#F05A1A] ring-2 ring-[#F05A1A]/25 shadow-[0_6px_16px_-6px_rgba(17,17,17,0.16)]'
                          : 'bg-white/90 hover:bg-white text-[#111111] border-[#E2E2E7]'
                      }`}
                    >
                      {/* Top Status & Price */}
                      <div className="flex items-center justify-between gap-1 w-full">
                        {equipped ? (
                          <Chip variant="accent">Equipped</Chip>
                        ) : owned ? (
                          <Chip variant="neutral">Owned</Chip>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#F4F4F7] text-[10px] font-num font-extrabold text-[#111111]">
                            {price === 0 ? 'FREE' : `${price} coins`}
                          </span>
                        )}
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#78787E]">
                          {entry.rarity}
                        </span>
                      </div>

                      {/* Realistic Cue Stick Artwork */}
                      {tab === 'cues' && (
                        <div className="h-7 w-full rounded-[10px] bg-gradient-to-b from-[#F5F5F7] to-[#EAEAEF] border border-[#E2E2E8] px-2 flex items-center">
                          <div className="w-full h-[7px] flex items-center shadow-[0_1.5px_2px_rgba(0,0,0,0.28)]">
                            {/* Leather Tip */}
                            <span
                              className="w-[4px] h-[5px] rounded-l-full shrink-0"
                              style={{ backgroundColor: cueItem.tipColor }}
                            />
                            {/* Ferrule */}
                            <span
                              className="w-[5px] h-[5.5px] shrink-0"
                              style={{ backgroundColor: cueItem.ferruleColor }}
                            />
                            {/* Tapered Shaft */}
                            <span
                              className="flex-1 h-[6px] rounded-r-[1px]"
                              style={{
                                background: `linear-gradient(180deg, rgba(255,255,255,0.45) 0%, ${cueItem.shaftColor} 45%, rgba(0,0,0,0.25) 100%)`,
                              }}
                            />
                            {/* Brass / Steel Joint */}
                            <span
                              className="w-[4px] h-[6.5px] shrink-0"
                              style={{ backgroundColor: cueItem.ringColor ?? cueItem.accentColor }}
                            />
                            {/* Butt & Grip */}
                            <span
                              className="w-[38px] h-[7px] rounded-r-full shrink-0"
                              style={{
                                background: `linear-gradient(180deg, rgba(255,255,255,0.28) 0%, ${cueItem.buttColor} 45%, rgba(0,0,0,0.38) 100%)`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Realistic Miniature Billiards Table */}
                      {tab === 'tables' && (
                        <div className="relative h-13 w-full rounded-[10px] bg-gradient-to-b from-[#8A4F26] to-[#4A2710] p-[3px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_2px_4px_rgba(0,0,0,0.22)] flex items-center">
                          <div
                            className="relative w-full h-full rounded-[7px] border border-black/30 overflow-hidden flex items-center justify-center"
                            style={{
                              backgroundColor: tableItem.feltPrimary,
                              backgroundImage:
                                'radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0.18), rgba(0,0,0,0.28))',
                            }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-white/45" />
                            {['top-0 left-0', 'top-0 left-1/2 -translate-x-1/2', 'top-0 right-0', 'bottom-0 left-0', 'bottom-0 left-1/2 -translate-x-1/2', 'bottom-0 right-0'].map((pos) => (
                              <span key={pos} className={`absolute ${pos} w-1.5 h-1.5 rounded-full bg-[#0B0D0C] border border-amber-300/60`} />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Realistic Glossy Phenolic Balls */}
                      {tab === 'balls' && (
                        <div className="h-7 w-full rounded-[10px] bg-gradient-to-b from-[#F5F5F7] to-[#EAEAEF] border border-[#E2E2E8] px-2 flex items-center justify-between">
                          {[0, 1, 2, 3, 4, 8].map((bIdx) => {
                            const baseCol = ballItem.colors[bIdx] ?? '#FFFFFF';
                            return (
                              <span
                                key={bIdx}
                                className="w-4 h-4 rounded-full border border-black/25 shrink-0 shadow-[0_1.5px_2.5px_rgba(0,0,0,0.32)]"
                                style={{
                                  background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.82), transparent 36%), radial-gradient(circle at 70% 75%, rgba(0,0,0,0.38), transparent 55%), ${baseCol}`,
                                }}
                              />
                            );
                          })}
                        </div>
                      )}

                      {/* Title & Detail */}
                      <div className="min-w-0 w-full">
                        <div className="text-[12px] font-extrabold truncate leading-tight">
                          {entry.name}
                        </div>
                        <div className="mt-0.5 text-[10px] font-semibold text-[#6E6E74] truncate">
                          {tab === 'cues'
                            ? `Power · Aim · Spin (${avgPower})`
                            : tab === 'tables'
                            ? `${tableItem.rarity} · ${tableItem.pocketType}`
                            : `${ballItem.finish} phenolic`}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
          {/* Transparent Stage: Only the Cue, Table, or Ball Set */}
          <div className="relative flex-1 min-h-[64px] w-full flex items-center justify-center overflow-hidden pointer-events-none select-none">
            <div className="relative w-full h-full max-w-[460px] flex items-center justify-center">
              <div className="w-full h-full flex items-center justify-center drop-shadow-[0_14px_20px_rgba(17,17,17,0.2)]">
                {tab === 'cues' && <CuePreviewCanvas cue={activeCue} />}
                {tab === 'tables' && (
                  <div className="w-full max-w-[280px]">
                    <TablePreviewCanvas table={activeTable} compact />
                  </div>
                )}
                {tab === 'balls' && <BallSetPreviewCanvas ballSet={activeBalls} />}
              </div>
            </div>
          </div>

          {/* Bottom Spec Strip & Buy / Equip Action */}
          <div className="min-h-0 rounded-[18px] bg-white border border-[#E2E2E7] p-2.5 h-short:p-2 flex flex-col gap-2 h-short:gap-1.5">
            <div className="min-h-0 overflow-y-auto custom-scroll flex flex-col gap-2 h-short:gap-1">
              <div className="min-w-0 shrink-0">
                <div className="flex items-center gap-1.5">
                  <RarityChip rarity={detail.item.rarity} />
                  <span className="text-[11px] font-num font-extrabold text-[#111111] inline-flex items-center gap-0.5">
                    {detail.price === 0 ? (
                      'Free'
                    ) : (
                      <>
                        <Coins className="w-3 h-3 text-[#F05A1A]" strokeWidth={2.1} />
                        <span>{detail.price}</span>
                      </>
                    )}
                  </span>
                </div>
                <h2 className="mt-1 text-[14px] sm:text-[15px] font-extrabold text-[#111111] truncate leading-tight">
                  {detail.item.name}
                </h2>
                <p className="text-[11px] text-[#6E6E74] truncate leading-snug h-short:hidden">
                  {detail.item.description}
                </p>
              </div>

              <div className="min-w-0 shrink-0">
                {detail.category === 'cues' && (
                  <CueComparisonBars cue={detail.item} equippedCue={equippedCue} />
                )}

                {detail.category === 'tables' && (
                  <div className="rounded-[12px] bg-[#F5F5F7] border border-[#E6E6EB] px-3 py-2 flex items-center justify-between gap-3 text-[11px]">
                    <div>
                      <span className="text-[#6E6E74]">Pockets: </span>
                      <span className="font-bold text-[#111111] capitalize">
                        {detail.item.pocketType}
                      </span>
                    </div>
                    <div className="truncate">
                      <span className="text-[#6E6E74]">Center: </span>
                      <span className="font-bold text-[#111111]">
                        {detail.item.centerLogo ?? 'Clean felt'}
                      </span>
                    </div>
                  </div>
                )}

                {detail.category === 'balls' && (
                  <div className="rounded-[12px] bg-[#F5F5F7] border border-[#E6E6EB] px-3 py-2 flex items-center justify-between gap-3 text-[11px]">
                    <div>
                      <span className="text-[#6E6E74]">Finish: </span>
                      <span className="font-bold text-[#111111] capitalize">
                        {detail.item.finish}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6E6E74]">Cue ball: </span>
                      <span className="font-bold text-[#111111]">
                        {detail.item.cueBallMark === 'red-dot' ? 'Pro red dot' : 'Classic'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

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
              className={`w-full min-h-[44px] h-short:min-h-[40px] shrink-0 rounded-[12px] px-4 text-[12px] sm:text-[13px] font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all select-none ${
                detail.equipped
                  ? 'cursor-default bg-[#ECECEF] text-[#78787E] border border-[#E0E0E6]'
                  : detail.owned
                  ? 'cursor-pointer bg-[#111111] hover:bg-[#222226] text-white'
                  : affordable
                  ? 'cursor-pointer bg-[#F05A1A] hover:bg-[#DF4E12] text-white'
                  : 'cursor-not-allowed bg-[#ECECEF] text-[#8E8E96] border border-[#E0E0E6]'
              }`}
            >
              {detail.equipped ? (
                <Check className="w-4 h-4" strokeWidth={2.4} />
              ) : !detail.owned ? (
                <Coins className="w-3.5 h-3.5" strokeWidth={2.2} />
              ) : null}
              <span className="truncate">
                {detail.equipped
                  ? 'Equipped'
                  : detail.owned
                  ? 'Equip'
                  : affordable
                  ? detail.price === 0
                    ? 'Get free'
                    : `Buy · ${detail.price}`
                  : `Need ${detail.price - prog.coins}`}
              </span>
            </button>
          </div>
          </div>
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