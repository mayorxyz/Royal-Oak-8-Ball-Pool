import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Backpack,
  Check,
  ChevronLeft,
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
import { formatDollar, formatNumber } from '../utils/format';
import { Chip, CurrencyIcon, NavRail, PagedGrid } from './components';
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

  const activeList: Array<CueSkin | TableClothSkin | BallSetSkin> =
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

  const selectItem = (id: string) => {
    soundEngine.playUiTap();
    setSelectedIds((prev) => ({ ...prev, [tab]: id }));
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

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] dark:text-[#F3F4F6] flex flex-row safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-1.5 shrink-0 min-h-[36px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-9 h-9 min-w-[36px] min-h-[36px] rounded-full bg-black/55 hover:bg-black/75 border border-white/18 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(13px,1.9dvw,17px)] font-black tracking-tight uppercase text-white leading-none truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                Pro Shop
              </h1>
              <p className="hidden lg:block text-[10px] text-white/75 mt-0.5 leading-none truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                Tournament cues, slate tables &amp; phenolic ball sets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('inventory');
              }}
              className="press-feedback min-h-[34px] min-w-[34px] px-2.5 rounded-full bg-white dark:bg-[#141720]/90 hover:bg-[#F7F7F9] dark:hover:bg-[#1C202C] border border-[#E2E2E7] dark:border-white/14 text-[11px] font-bold text-[#111111] dark:text-[#F3F4F6] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <Backpack className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
              <span>Bag</span>
            </button>
            <Chip
              variant="neutral"
              className="min-h-[32px] py-1 px-2 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6]"
            >
              <CurrencyIcon className="w-3 h-3" strokeWidth={2.4} />
              <span className="font-num font-bold text-[11px]">{formatNumber(prog.coins)}</span>
            </Chip>
          </div>
        </header>

        {/* Split Layout: Paged Gear Grid (Left) + Preview & Spec Action (Right) */}
        <div className="flex-1 min-h-0 flex flex-row gap-2 overflow-hidden">
          <div className="flex-[1.2] min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
            {/* Category Tabs + Filter/Sort */}
            <div className="shrink-0 flex items-center justify-between gap-1.5 min-h-[36px]">
              <div className="flex items-center gap-0.5 bg-white dark:bg-[#141720]/95 border border-[#E2E2E7] dark:border-white/12 rounded-full p-0.5 shrink-0">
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
                      className={`press-feedback min-h-[34px] px-2 sm:px-2.5 rounded-full inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#111111] dark:bg-[#F05A1A] text-white'
                          : 'text-[#6E6E74] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-white'
                      }`}
                    >
                      <span>{c.label}</span>
                      <span className="font-num opacity-70 hidden min-[680px]:inline">{c.count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={cycleFilter}
                  aria-label={`Filter: ${filter}`}
                  className="press-feedback min-h-[34px] min-w-[34px] px-2 rounded-full bg-white dark:bg-[#141720]/95 hover:bg-[#F7F7F9] dark:hover:bg-[#1C202C] border border-[#E2E2E7] dark:border-white/12 text-[10px] sm:text-[11px] font-bold text-[#111111] dark:text-[#F3F4F6] inline-flex items-center justify-center gap-1 capitalize cursor-pointer"
                >
                  <Filter className="w-3 h-3 text-[#F05A1A] shrink-0" strokeWidth={2.1} />
                  <span className="hidden min-[620px]:inline">{filter}</span>
                </button>
                <button
                  type="button"
                  onClick={cycleSort}
                  aria-label={`Sort: ${sortMode}`}
                  className="press-feedback min-h-[34px] min-w-[34px] px-2 rounded-full bg-white dark:bg-[#141720]/95 hover:bg-[#F7F7F9] dark:hover:bg-[#1C202C] border border-[#E2E2E7] dark:border-white/12 text-[10px] sm:text-[11px] font-bold text-[#111111] dark:text-[#F3F4F6] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowUpDown className="w-3 h-3 shrink-0" strokeWidth={2.1} />
                  <span className="hidden min-[680px]:inline">
                    {sortMode === 'price_asc' ? 'Low' : sortMode === 'price_desc' ? 'High' : 'Sort'}
                  </span>
                </button>
              </div>
            </div>

            {/* Paged Gear Cards Grid */}
            <PagedGrid
              items={activeList}
              getKey={(entry) => entry.id}
              resetKey={`${tab}-${filter}-${sortMode}`}
              minItemWidth={128}
              minItemHeight={78}
              minCols={2}
              maxCols={3}
              minRows={1}
              maxRows={3}
              gap={6}
              pageLabel={`${activeList.length} ${tab}`}
              emptyState={
                <div className="w-full py-4 rounded-[14px] bg-white dark:bg-[#141720] border border-[#E2E2E7] dark:border-white/12 text-center text-[12px] text-[#78787E] dark:text-[#9CA3AF]">
                  No items match the current filter.
                </div>
              }
              renderItem={(entry) => {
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

                return (
                  <button
                    type="button"
                    onClick={() => selectItem(entry.id)}
                    className={`press-feedback w-full h-full min-w-0 min-h-0 rounded-[14px] p-2 text-left flex flex-col justify-between gap-1 cursor-pointer transition-all border overflow-hidden ${
                      selected
                        ? 'bg-white dark:bg-[#1A1F2E] text-[#111111] dark:text-[#F3F4F6] border-[#F05A1A] ring-2 ring-[#F05A1A]/25 shadow-sm'
                        : 'bg-white/95 dark:bg-[#141720]/95 hover:bg-white dark:hover:bg-[#1B202E] text-[#111111] dark:text-[#F3F4F6] border-[#E2E2E7] dark:border-white/12'
                    }`}
                  >
                    {/* Top Status & Price */}
                    <div className="flex items-center justify-between gap-1 w-full shrink-0">
                      {equipped ? (
                        <Chip variant="accent" className="!px-1.5 !py-0.5 text-[10px]">Eqp</Chip>
                      ) : owned ? (
                        <Chip variant="neutral" className="!px-1.5 !py-0.5 text-[10px]">Owned</Chip>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-md bg-[#F0FDF4] dark:bg-emerald-500/15 border border-[#16A34A]/20 dark:border-emerald-400/25 text-[10px] font-num font-extrabold text-[#15803D] dark:text-emerald-300 inline-flex items-center gap-0.5 truncate">
                          {price === 0 ? (
                            'FREE'
                          ) : (
                            <>
                              <CurrencyIcon className="w-2.5 h-2.5" strokeWidth={2.6} />
                              {formatNumber(price)}
                            </>
                          )}
                        </span>
                      )}
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#78787E] dark:text-[#9CA3AF] truncate">
                        {entry.rarity}
                      </span>
                    </div>

                    {/* Visual Swatch */}
                    {tab === 'cues' && (
                      <div className="h-5 sm:h-6 w-full rounded-[8px] bg-gradient-to-b from-[#F5F5F7] to-[#EAEAEF] dark:from-[#1D2230] dark:to-[#161A25] border border-[#E2E2E8] dark:border-white/10 px-1.5 flex items-center shrink-0">
                        <div className="w-full h-[6px] flex items-center shadow-[0_1px_2px_rgba(0,0,0,0.28)]">
                          <span className="w-[3px] h-[4px] rounded-l-full shrink-0" style={{ backgroundColor: cueItem.tipColor }} />
                          <span className="w-[4px] h-[4.5px] shrink-0" style={{ backgroundColor: cueItem.ferruleColor }} />
                          <span
                            className="flex-1 h-[5px] rounded-r-[1px]"
                            style={{
                              background: `linear-gradient(180deg, rgba(255,255,255,0.45) 0%, ${cueItem.shaftColor} 45%, rgba(0,0,0,0.25) 100%)`,
                            }}
                          />
                          <span className="w-[3px] h-[5.5px] shrink-0" style={{ backgroundColor: cueItem.ringColor ?? cueItem.accentColor }} />
                          <span
                            className="w-[30%] h-[6px] rounded-r-full shrink-0"
                            style={{
                              background: `linear-gradient(180deg, rgba(255,255,255,0.28) 0%, ${cueItem.buttColor} 45%, rgba(0,0,0,0.38) 100%)`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {tab === 'tables' && (
                      <div className="relative flex-1 min-h-[24px] max-h-[44px] w-full rounded-[8px] bg-gradient-to-b from-[#8A4F26] to-[#4A2710] p-[2px] flex items-center">
                        <div
                          className="relative w-full h-full rounded-[6px] border border-black/30 overflow-hidden flex items-center justify-center"
                          style={{
                            backgroundColor: tableItem.feltPrimary,
                            backgroundImage: 'radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0.18), rgba(0,0,0,0.28))',
                          }}
                        >
                          <span className="w-1 h-1 rounded-full bg-white/45" />
                        </div>
                      </div>
                    )}

                    {tab === 'balls' && (
                      <div className="h-5 sm:h-6 w-full rounded-[8px] bg-gradient-to-b from-[#F5F5F7] to-[#EAEAEF] dark:from-[#1D2230] dark:to-[#161A25] border border-[#E2E2E8] dark:border-white/10 px-1.5 flex items-center justify-between shrink-0">
                        {[0, 1, 2, 3, 4, 8].map((bIdx) => {
                          const baseCol = ballItem.colors[bIdx] ?? '#FFFFFF';
                          return (
                            <span
                              key={bIdx}
                              className="w-3.5 h-3.5 rounded-full border border-black/25 shrink-0"
                              style={{
                                background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.82), transparent 36%), ${baseCol}`,
                              }}
                            />
                          );
                        })}
                      </div>
                    )}

                    {/* Title */}
                    <div className="min-w-0 w-full shrink-0">
                      <div className="text-[11px] sm:text-[12px] font-extrabold truncate leading-tight">
                        {entry.name}
                      </div>
                    </div>
                  </button>
                );
              }}
            />
          </div>

          {/* Right Preview & Spec Column */}
          <div className="flex-[0.75] min-w-[180px] max-w-[300px] min-h-0 flex flex-col gap-1 overflow-hidden">
            {/* Live Preview Canvas */}
            <div className="relative flex-1 min-h-[56px] w-full flex items-center justify-center overflow-hidden pointer-events-none select-none">
              <div className="w-full h-full flex items-center justify-center drop-shadow-[0_10px_16px_rgba(17,17,17,0.18)]">
                {tab === 'cues' && <CuePreviewCanvas cue={activeCue} />}
                {tab === 'tables' && (
                  <div className="w-full max-w-[240px]">
                    <TablePreviewCanvas table={activeTable} compact />
                  </div>
                )}
                {tab === 'balls' && <BallSetPreviewCanvas ballSet={activeBalls} />}
              </div>
            </div>

            {/* Bottom Spec Card & Buy/Equip Action (Zero Scroll) */}
            <div className="shrink-0 rounded-[14px] bg-white dark:bg-[#141720]/95 border border-[#E2E2E7] dark:border-white/12 p-2 h-xs:p-1.5 flex flex-col gap-1 overflow-hidden">
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <RarityChip rarity={detail.item.rarity} />
                  <span className="text-[10px] sm:text-[11px] font-num font-extrabold text-[#111111] dark:text-[#F3F4F6] inline-flex items-center gap-0.5 shrink-0">
                    {detail.price === 0 ? (
                      'Free'
                    ) : (
                      <>
                        <CurrencyIcon className="w-3 h-3" strokeWidth={2.5} />
                        <span>{formatNumber(detail.price)}</span>
                      </>
                    )}
                  </span>
                </div>
                <h2 className="mt-0.5 text-[12px] sm:text-[13px] font-extrabold text-[#111111] dark:text-[#F3F4F6] truncate leading-tight">
                  {detail.item.name}
                </h2>
                <p className="text-[10px] text-[#6E6E74] dark:text-[#9CA3AF] truncate leading-snug h-short:hidden">
                  {detail.item.description}
                </p>
              </div>

              <div className="min-w-0">
                {detail.category === 'cues' && (
                  <CueComparisonBars cue={detail.item} equippedCue={equippedCue} compact />
                )}

                {detail.category === 'tables' && (
                  <div className="rounded-[10px] bg-[#F5F5F7] dark:bg-[#1C202C] border border-[#E6E6EB] dark:border-white/10 px-2 py-1 flex items-center justify-between gap-2 text-[10px]">
                    <span className="truncate">
                      <span className="text-[#6E6E74] dark:text-[#9CA3AF]">Pockets: </span>
                      <span className="font-bold text-[#111111] dark:text-[#F3F4F6] capitalize">{detail.item.pocketType}</span>
                    </span>
                    <span className="truncate">
                      <span className="font-bold text-[#111111] dark:text-[#F3F4F6]">{detail.item.centerLogo ?? 'Clean felt'}</span>
                    </span>
                  </div>
                )}

                {detail.category === 'balls' && (
                  <div className="rounded-[10px] bg-[#F5F5F7] dark:bg-[#1C202C] border border-[#E6E6EB] dark:border-white/10 px-2 py-1 flex items-center justify-between gap-2 text-[10px]">
                    <span className="truncate">
                      <span className="text-[#6E6E74] dark:text-[#9CA3AF]">Finish: </span>
                      <span className="font-bold text-[#111111] dark:text-[#F3F4F6] capitalize">{detail.item.finish}</span>
                    </span>
                    <span className="truncate">
                      <span className="font-bold text-[#111111] dark:text-[#F3F4F6]">
                        {detail.item.cueBallMark === 'red-dot' ? 'Pro red dot' : 'Classic'}
                      </span>
                    </span>
                  </div>
                )}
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
                className={`press-feedback w-full min-h-[38px] shrink-0 rounded-[10px] px-2.5 text-[11px] sm:text-[12px] font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all select-none ${
                  detail.equipped
                    ? 'cursor-default bg-[#ECECEF] dark:bg-[#1E2230] text-[#78787E] dark:text-[#9CA3AF] border border-[#E0E0E6] dark:border-white/10'
                    : detail.owned
                    ? 'cursor-pointer bg-[#111111] dark:bg-[#252B3B] hover:bg-[#222226] dark:hover:bg-[#31394F] text-white'
                    : affordable
                    ? 'cursor-pointer bg-[#F05A1A] hover:bg-[#DF4E12] text-white'
                    : 'cursor-not-allowed bg-[#ECECEF] dark:bg-[#1E2230] text-[#8E8E96] dark:text-[#6B7280] border border-[#E0E0E6] dark:border-white/10'
                }`}
              >
                {detail.equipped ? (
                  <Check className="w-4 h-4" strokeWidth={2.4} />
                ) : !detail.owned ? (
                  <CurrencyIcon
                    tone={affordable ? 'bright' : 'default'}
                    className="w-3.5 h-3.5"
                    strokeWidth={2.5}
                  />
                ) : null}
                <span className="truncate">
                  {detail.equipped
                    ? 'Equipped'
                    : detail.owned
                    ? 'Equip'
                    : affordable
                    ? detail.price === 0
                      ? 'Get free'
                      : `Buy · ${formatDollar(detail.price)}`
                    : `Need ${formatDollar(detail.price - prog.coins)}`}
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