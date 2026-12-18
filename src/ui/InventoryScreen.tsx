import React, { useMemo, useState } from 'react';
import {
  Check,
  Disc,
  Gift,
  ShoppingBag,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  BALL_SET_SKINS,
  CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS,
  CUE_SKINS,
  getCueSkin,
  TABLE_SKINS,
} from '../data/skins';
import { getTournamentById } from '../modes/tournaments';
import type { TrophyMotif } from '../modes/tournaments/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatNumber } from '../utils/format';
import { Button, Chip, CurrencyIcon, Modal, NavRail, PagedGrid, TopBar } from './components';
import { TournamentTrophySvg } from './components/TournamentTrophySvg';
import {
  BallSetPreviewCanvas,
  CueComparisonBars,
  CuePreviewCanvas,
  RarityChip,
  TablePreviewCanvas,
} from './shop';

type InventoryTab = 'items' | 'cues' | 'tables' | 'balls';
type ItemKind = 'boost_2x' | 'spin_token' | 'mystery_crate' | 'trophies';

type TrophyListItem =
  | {
      kind: 'tournament';
      id: string;
      name: string;
      sub: string;
      motif: TrophyMotif;
      primary: string;
      secondary: string;
    }
  | {
      kind: 'event';
      id: string;
      name: string;
    };

export const InventoryScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const prog = useProgressionStore();

  const [tab, setTab] = useState<InventoryTab>('items');
  const [selectedItemKind, setSelectedItemKind] = useState<ItemKind>('boost_2x');
  const [selectedSkinIds, setSelectedSkinIds] = useState<{
    cues: string;
    tables: string;
    balls: string;
  }>({
    cues: prog.equippedCueId,
    tables: prog.equippedTableId,
    balls: prog.equippedBallSetId,
  });

  const [crateModal, setCrateModal] = useState<{ title: string; detail: string } | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const nonExclusiveTables = useMemo(
    () => TABLE_SKINS.filter((t) => !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(t.id)),
    []
  );
  const ownedCues = useMemo(
    () => CUE_SKINS.filter((c) => prog.ownedCueIds.includes(c.id)),
    [prog.ownedCueIds]
  );
  const ownedTables = useMemo(
    () => nonExclusiveTables.filter((t) => prog.ownedTableIds.includes(t.id)),
    [nonExclusiveTables, prog.ownedTableIds]
  );
  const ownedBalls = useMemo(
    () => BALL_SET_SKINS.filter((b) => prog.ownedBallSetIds.includes(b.id)),
    [prog.ownedBallSetIds]
  );

  const trophyEntries: TrophyListItem[] = useMemo(() => {
    const tournItems: TrophyListItem[] = prog.tournaments.trophies.map((tr) => {
      const tourn = getTournamentById(tr.tournamentId);
      return {
        kind: 'tournament',
        id: `t-${tr.id}`,
        name: tr.trophyName,
        sub: `${tr.tournamentName} · ×${tr.winsCount}`,
        motif: tr.motif,
        primary: tourn?.theme.trophyPalette.primary ?? '#F59E0B',
        secondary: tourn?.theme.trophyPalette.secondary ?? '#F05A1A',
      };
    });
    const eventItems: TrophyListItem[] = prog.inventory.eventTrophies.map((t) => ({
      kind: 'event',
      id: `e-${t}`,
      name: t,
    }));
    return [...tournItems, ...eventItems];
  }, [prog.tournaments.trophies, prog.inventory.eventTrophies]);

  const equippedCue = getCueSkin(prog.equippedCueId);
  const activeCue =
    ownedCues.find((c) => c.id === selectedSkinIds.cues) ?? ownedCues[0] ?? equippedCue;
  const activeTable =
    ownedTables.find((t) => t.id === selectedSkinIds.tables) ??
    ownedTables[0] ??
    nonExclusiveTables[0];
  const activeBalls =
    ownedBalls.find((b) => b.id === selectedSkinIds.balls) ?? ownedBalls[0] ?? BALL_SET_SKINS[0];

  const totalConsumables =
    prog.inventory.coinBoostPacks +
    prog.inventory.spinTokens +
    prog.inventory.mysteryCrates +
    prog.inventory.eventTrophies.length +
    prog.tournaments.trophies.length;

  const flashNotice = (msg: string) => {
    setActionNotice(msg);
    window.setTimeout(() => setActionNotice(null), 2400);
  };

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
        <TopBar
          title="Inventory"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate('shop');
                }}
                className="press-feedback min-h-[44px] px-3 rounded-full bg-white dark:bg-[#141720]/90 border border-[#ECECEE] dark:border-white/14 text-[12px] font-semibold text-[#111111] dark:text-[#F3F4F6] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span>Shop</span>
              </button>
              <Chip variant="neutral" className="min-h-[36px] py-1.5 px-2.5 rounded-full bg-white dark:bg-[#141720]/90 border border-[#ECECEE] dark:border-white/14">
                <CurrencyIcon className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span className="font-num font-semibold text-[12px]">{formatNumber(prog.coins)}</span>
              </Chip>
            </div>
          }
        />

        <div className="flex-1 min-h-0 flex flex-row overflow-hidden gap-2">
          {/* Left Content Pane */}
          <div className="flex-1 min-w-0 h-full flex flex-col gap-1.5 overflow-hidden">
            {/* Category Tabs + Collection Count */}
            <div className="shrink-0 flex items-center justify-between gap-1.5 min-h-[44px]">
              <div className="flex items-center gap-0.5 bg-white dark:bg-[#141720]/95 border border-[#ECECEE] dark:border-white/12 rounded-[14px] p-0.5 shadow-soft">
                {(
                  [
                    { id: 'items', label: 'Items', count: totalConsumables },
                    { id: 'cues', label: 'Cues', count: ownedCues.length },
                    { id: 'tables', label: 'Tables', count: ownedTables.length },
                    { id: 'balls', label: 'Balls', count: ownedBalls.length },
                  ] as { id: InventoryTab; label: string; count: number }[]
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
                      className={`press-feedback min-h-[44px] px-2.5 rounded-[10px] inline-flex items-center gap-1 text-[11px] sm:text-[12px] font-semibold cursor-pointer transition-colors shrink-0 ${
                        active
                          ? 'bg-[#111111] dark:bg-[#F05A1A] text-white'
                          : 'text-[#8A8A8E] dark:text-[#9CA3AF] hover:bg-[#F4F4F6] dark:hover:bg-white/8 hover:text-[#111111] dark:hover:text-white'
                      }`}
                    >
                      <span>{c.label}</span>
                      <span className="font-num opacity-75 hidden min-[660px]:inline">{c.count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {actionNotice && (
                  <Chip variant="accent" className="py-1 px-2 text-[11px]">
                    {actionNotice}
                  </Chip>
                )}
                <div className="hidden min-[720px]:block bg-white dark:bg-[#141720]/95 border border-[#ECECEE] dark:border-white/12 rounded-[10px] px-2.5 py-1.5 text-[11px] font-num font-semibold text-[#111111] dark:text-[#F3F4F6]">
                  {ownedCues.length + ownedTables.length + ownedBalls.length}/
                  {CUE_SKINS.length + nonExclusiveTables.length + BALL_SET_SKINS.length} skins
                </div>
              </div>
            </div>

            {tab === 'items' ? (
              <>
                <div className="rounded-[14px] bg-[#111111] text-white px-3 py-2 flex items-center justify-between gap-2 shrink-0">
                  <div className="min-w-0">
                    <div className="text-[10px] text-white/65 h-xs:hidden">Active match modifier</div>
                    <div className="text-[12px] sm:text-[14px] font-bold truncate">
                      {prog.inventory.coinBoostWinsRemaining > 0
                        ? `2x Cash Boost · ${formatNumber(prog.inventory.coinBoostWinsRemaining)} wins left`
                        : 'No active cash boost'}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F05A1A] text-white text-[11px] font-semibold font-num shrink-0">
                    {prog.inventory.coinBoostWinsRemaining > 0 ? '2x ON' : '1x'}
                  </span>
                </div>

                <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-1.5 overflow-hidden">
                  {(
                    [
                      {
                        kind: 'boost_2x' as ItemKind,
                        name: '2x Cash Boost',
                        qty: formatNumber(prog.inventory.coinBoostPacks),
                        subtitle: '2x $ payouts on next 3 wins',
                        Icon: Zap,
                        highlight: prog.inventory.coinBoostPacks > 0,
                      },
                      {
                        kind: 'spin_token' as ItemKind,
                        name: 'Spin Token',
                        qty: `${prog.inventory.spinTokens}`,
                        subtitle: 'Extra Daily Lucky Spin',
                        Icon: Disc,
                        highlight: prog.inventory.spinTokens > 0,
                      },
                      {
                        kind: 'mystery_crate' as ItemKind,
                        name: 'Mystery Crate',
                        qty: `${prog.inventory.mysteryCrates}`,
                        subtitle: 'Random unowned skin',
                        Icon: Gift,
                        highlight: prog.inventory.mysteryCrates > 0,
                      },
                      {
                        kind: 'trophies' as ItemKind,
                        name: 'Trophies',
                        qty: `${
                          prog.tournaments.trophies.length + prog.inventory.eventTrophies.length
                        }`,
                        subtitle: 'Tournament & Event cups',
                        Icon: Trophy,
                        highlight:
                          prog.tournaments.trophies.length + prog.inventory.eventTrophies.length > 0,
                      },
                    ] as const
                  ).map((item) => {
                    const selected = selectedItemKind === item.kind;
                    const Icon = item.Icon;
                    return (
                      <button
                        key={item.kind}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap();
                          setSelectedItemKind(item.kind);
                        }}
                        className={`press-feedback text-left rounded-[14px] bg-white dark:bg-[#141720]/95 p-2.5 h-xs:p-2 shadow-soft flex flex-col justify-between gap-1 cursor-pointer min-h-0 overflow-hidden ${
                          selected
                            ? 'border-[1.5px] border-[#111111] dark:border-[#F05A1A] dark:bg-[#1A1F2E]'
                            : 'border border-[#ECECEE] dark:border-white/12'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 shrink-0">
                          <div
                            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 ${
                              item.highlight
                                ? 'bg-[#FFF1EA] dark:bg-[#F05A1A]/18 text-[#F05A1A] dark:text-[#FF8547]'
                                : 'bg-[#F4F4F6] dark:bg-white/8 text-[#8A8A8E] dark:text-[#9CA3AF]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.75} />
                          </div>
                          <Chip variant={item.highlight ? 'accent' : 'neutral'} className="!px-2 !py-0.5 text-[11px]">
                            {item.qty}
                          </Chip>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12px] sm:text-[13px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] sm:text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="bg-white dark:bg-[#141720]/95 border border-[#ECECEE] dark:border-white/12 rounded-[14px] p-1.5 shrink-0 shadow-soft h-[clamp(52px,20dvh,98px)] flex items-center justify-center overflow-hidden">
                  {tab === 'cues' && <CuePreviewCanvas cue={activeCue} />}
                  {tab === 'tables' && (
                    <div className="w-full max-w-[200px]">
                      <TablePreviewCanvas table={activeTable} compact />
                    </div>
                  )}
                  {tab === 'balls' && <BallSetPreviewCanvas ballSet={activeBalls} />}
                </div>

                {tab === 'cues' && (
                  <PagedGrid
                    items={ownedCues}
                    getKey={(cue) => cue.id}
                    resetKey="owned-cues"
                    minItemWidth={112}
                    minItemHeight={58}
                    minCols={2}
                    maxCols={4}
                    minRows={1}
                    maxRows={3}
                    gap={6}
                    renderItem={(cue) => {
                      const equipped = prog.equippedCueId === cue.id;
                      const selected = activeCue.id === cue.id;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiTap();
                            setSelectedSkinIds((p) => ({ ...p, cues: cue.id }));
                          }}
                          className={`press-feedback w-full h-full text-left bg-white dark:bg-[#141720]/95 rounded-[13px] p-2 shadow-soft flex flex-col justify-between gap-1 cursor-pointer overflow-hidden ${
                            selected ? 'border-[1.5px] border-[#111111] dark:border-[#F05A1A] dark:bg-[#1A1F2E]' : 'border border-[#ECECEE] dark:border-white/12'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="w-5 h-2 rounded-full border border-black/10 dark:border-white/20"
                              style={{ backgroundColor: cue.buttColor }}
                            />
                            <Chip variant={equipped ? 'accent' : 'neutral'} className="!px-1.5 !py-0.5 text-[10px]">
                              {equipped ? 'Eqp' : 'Owned'}
                            </Chip>
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] sm:text-[12px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                              {cue.name}
                            </div>
                          </div>
                        </button>
                      );
                    }}
                  />
                )}

                {tab === 'tables' && (
                  <PagedGrid
                    items={ownedTables}
                    getKey={(tbl) => tbl.id}
                    resetKey="owned-tables"
                    minItemWidth={112}
                    minItemHeight={58}
                    minCols={2}
                    maxCols={4}
                    minRows={1}
                    maxRows={3}
                    gap={6}
                    renderItem={(tbl) => {
                      const equipped = prog.equippedTableId === tbl.id;
                      const selected = activeTable.id === tbl.id;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiTap();
                            setSelectedSkinIds((p) => ({ ...p, tables: tbl.id }));
                          }}
                          className={`press-feedback w-full h-full text-left bg-white dark:bg-[#141720]/95 rounded-[13px] p-2 shadow-soft flex flex-col justify-between gap-1 cursor-pointer overflow-hidden ${
                            selected ? 'border-[1.5px] border-[#111111] dark:border-[#F05A1A] dark:bg-[#1A1F2E]' : 'border border-[#ECECEE] dark:border-white/12'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20"
                              style={{ backgroundColor: tbl.feltPrimary }}
                            />
                            <Chip variant={equipped ? 'accent' : 'neutral'} className="!px-1.5 !py-0.5 text-[10px]">
                              {equipped ? 'Eqp' : 'Owned'}
                            </Chip>
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] sm:text-[12px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                              {tbl.name}
                            </div>
                          </div>
                        </button>
                      );
                    }}
                  />
                )}

                {tab === 'balls' && (
                  <PagedGrid
                    items={ownedBalls}
                    getKey={(bs) => bs.id}
                    resetKey="owned-balls"
                    minItemWidth={112}
                    minItemHeight={58}
                    minCols={2}
                    maxCols={4}
                    minRows={1}
                    maxRows={3}
                    gap={6}
                    renderItem={(bs) => {
                      const equipped = prog.equippedBallSetId === bs.id;
                      const selected = activeBalls.id === bs.id;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiTap();
                            setSelectedSkinIds((p) => ({ ...p, balls: bs.id }));
                          }}
                          className={`press-feedback w-full h-full text-left bg-white dark:bg-[#141720]/95 rounded-[13px] p-2 shadow-soft flex flex-col justify-between gap-1 cursor-pointer overflow-hidden ${
                            selected ? 'border-[1.5px] border-[#111111] dark:border-[#F05A1A] dark:bg-[#1A1F2E]' : 'border border-[#ECECEE] dark:border-white/12'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center -space-x-1">
                              {[1, 2, 3].map((idx) => (
                                <span
                                  key={idx}
                                  className="w-3.5 h-3.5 rounded-full border border-white dark:border-[#141720]"
                                  style={{ backgroundColor: bs.colors[idx] }}
                                />
                              ))}
                            </div>
                            <Chip variant={equipped ? 'accent' : 'neutral'} className="!px-1.5 !py-0.5 text-[10px]">
                              {equipped ? 'Eqp' : 'Owned'}
                            </Chip>
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] sm:text-[12px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                              {bs.name}
                            </div>
                          </div>
                        </button>
                      );
                    }}
                  />
                )}
              </>
            )}
          </div>

          {/* Right Inspector Panel (Zero Scroll) */}
          <aside className="w-[clamp(190px,35dvw,285px)] shrink-0 h-full bg-white dark:bg-[#141720]/95 border border-[#ECECEE] dark:border-white/12 rounded-[18px] p-2.5 h-xs:p-2 shadow-soft flex flex-col justify-between gap-1.5 overflow-hidden">
            {tab === 'items' ? (
              <>
                <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
                  <div className="shrink-0">
                    <Chip variant="accent" className="!px-2 !py-0.5 text-[10px]">Inventory item</Chip>
                  </div>

                  {selectedItemKind === 'boost_2x' && (
                    <>
                      <div>
                        <h2 className="text-[14px] sm:text-[16px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                          2x Cash Boost Pack
                        </h2>
                        <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-0.5 leading-snug line-clamp-2">
                          Doubles cash payouts on your next 3 wins across all modes.
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-[#F4F4F6] dark:bg-[#1C202C] p-2 text-[11px] sm:text-[12px] space-y-1">
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Owned packs</span>
                          <span className="font-num font-semibold text-[#111111] dark:text-[#F3F4F6]">
                            {formatNumber(prog.inventory.coinBoostPacks)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Active wins left</span>
                          <span className="font-num font-semibold text-[#F05A1A]">
                            {formatNumber(prog.inventory.coinBoostWinsRemaining)}
                          </span>
                        </div>
                      </div>
                    </>
                  )}

                  {selectedItemKind === 'spin_token' && (
                    <>
                      <div>
                        <h2 className="text-[14px] sm:text-[16px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                          Lucky Spin Token
                        </h2>
                        <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-0.5 leading-snug line-clamp-2">
                          Extra spins on the Daily Lucky Wheel after your free daily spin.
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-[#F4F4F6] dark:bg-[#1C202C] p-2 text-[11px] sm:text-[12px] flex justify-between">
                        <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Tokens ready</span>
                        <span className="font-num font-semibold text-[#111111] dark:text-[#F3F4F6]">
                          {formatNumber(prog.inventory.spinTokens)}
                        </span>
                      </div>
                    </>
                  )}

                  {selectedItemKind === 'mystery_crate' && (
                    <>
                      <div>
                        <h2 className="text-[14px] sm:text-[16px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                          Mystery Skin Crate
                        </h2>
                        <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-0.5 leading-snug line-clamp-2">
                          Drops a guaranteed unowned Pro Shop skin, or $350 if maxed.
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-[#F4F4F6] dark:bg-[#1C202C] p-2 text-[11px] sm:text-[12px] flex justify-between">
                        <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Unopened crates</span>
                        <span className="font-num font-semibold text-[#111111] dark:text-[#F3F4F6]">
                          {formatNumber(prog.inventory.mysteryCrates)}
                        </span>
                      </div>
                    </>
                  )}

                  {selectedItemKind === 'trophies' && (
                    <div className="flex-1 min-h-0 flex flex-col gap-1 overflow-hidden">
                      <h2 className="text-[14px] sm:text-[15px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate shrink-0">
                        Trophies &amp; Cups
                      </h2>
                      <PagedGrid
                        items={trophyEntries}
                        getKey={(tr) => tr.id}
                        resetKey="inv-trophies"
                        minCols={1}
                        maxCols={1}
                        minRows={1}
                        maxRows={3}
                        minItemHeight={40}
                        gap={5}
                        emptyState={
                          <div className="rounded-[10px] bg-[#F4F4F6] dark:bg-[#1C202C] p-2 text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] text-center">
                            Win a Tournament Cup or Live Event to earn trophies.
                          </div>
                        }
                        renderItem={(tr) =>
                          tr.kind === 'tournament' ? (
                            <div className="w-full h-full rounded-[10px] bg-[#111111] dark:bg-[#1E2333] border border-transparent dark:border-white/10 text-white px-2 py-1 flex items-center gap-2 overflow-hidden">
                              <TournamentTrophySvg
                                motif={tr.motif}
                                primary={tr.primary}
                                secondary={tr.secondary}
                                size={26}
                                className="shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-[11px] font-semibold truncate">{tr.name}</div>
                                <div className="text-[10px] text-white/70 truncate">{tr.sub}</div>
                              </div>
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-[10px] bg-[#FFF1EA] dark:bg-[#F05A1A]/18 px-2 py-1 text-[11px] font-semibold text-[#F05A1A] dark:text-[#FF8547] flex items-center gap-1.5 overflow-hidden">
                              <Trophy className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                              <span className="truncate">{tr.name}</span>
                            </div>
                          )
                        }
                      />
                    </div>
                  )}
                </div>

                {selectedItemKind === 'boost_2x' && (
                  <Button
                    fullWidth
                    variant={prog.inventory.coinBoostPacks > 0 ? 'primary' : 'secondary'}
                    disabled={prog.inventory.coinBoostPacks <= 0}
                    className="min-h-[44px] shrink-0"
                    onClick={() => {
                      soundEngine.playUiTap();
                      if (prog.activateCoinBoost()) {
                        soundEngine.playWin();
                        flashNotice('2x Cash Boost activated');
                      }
                    }}
                  >
                    {prog.inventory.coinBoostPacks > 0 ? 'Activate 2x' : 'No packs'}
                  </Button>
                )}

                {selectedItemKind === 'spin_token' && (
                  <Button
                    fullWidth
                    variant="primary"
                    className="min-h-[44px] shrink-0"
                    onClick={() => {
                      soundEngine.playUiTap();
                      navigate('lucky_spin');
                    }}
                  >
                    Open Lucky Spin
                  </Button>
                )}

                {selectedItemKind === 'mystery_crate' && (
                  <Button
                    fullWidth
                    variant={prog.inventory.mysteryCrates > 0 ? 'primary' : 'secondary'}
                    disabled={prog.inventory.mysteryCrates <= 0}
                    className="min-h-[44px] shrink-0"
                    onClick={() => {
                      soundEngine.playUiTap();
                      const res = prog.openMysteryCrate();
                      if (res.ok) {
                        soundEngine.playWin();
                        setCrateModal({ title: res.title, detail: res.detail });
                      }
                    }}
                  >
                    {prog.inventory.mysteryCrates > 0 ? 'Open Crate' : 'No crates'}
                  </Button>
                )}

                {selectedItemKind === 'trophies' && (
                  <div className="grid grid-cols-2 gap-1.5 shrink-0">
                    <Button
                      fullWidth
                      variant="secondary"
                      onClick={() => {
                        soundEngine.playUiTap();
                        navigate('events');
                      }}
                      className="min-h-[44px] !px-2"
                    >
                      Events
                    </Button>
                    <Button
                      fullWidth
                      variant="primary"
                      onClick={() => {
                        soundEngine.playUiTap();
                        navigate('tournaments');
                      }}
                      className="min-h-[44px] !px-2"
                    >
                      Cups
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
                  {tab === 'cues' && (
                    <>
                      <div className="shrink-0">
                        <RarityChip rarity={activeCue.rarity} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-[14px] sm:text-[16px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                          {activeCue.name}
                        </h2>
                        <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-0.5 truncate h-short:hidden">
                          {activeCue.description}
                        </p>
                      </div>
                      <CueComparisonBars cue={activeCue} equippedCue={equippedCue} />
                    </>
                  )}
                  {tab === 'tables' && (
                    <>
                      <div className="shrink-0">
                        <RarityChip rarity={activeTable.rarity} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-[14px] sm:text-[16px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                          {activeTable.name}
                        </h2>
                        <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-0.5 line-clamp-2 h-xs:hidden">
                          {activeTable.description}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-[#F4F4F6] dark:bg-[#1C202C] p-2 space-y-1 text-[11px] sm:text-[12px]">
                        <div className="flex justify-between gap-2">
                          <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Pockets</span>
                          <span className="font-medium text-[#111111] dark:text-[#F3F4F6] capitalize">
                            {activeTable.pocketType}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Center</span>
                          <span className="font-medium text-[#111111] dark:text-[#F3F4F6] truncate">
                            {activeTable.centerLogo ?? 'Clean felt'}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                  {tab === 'balls' && (
                    <>
                      <div className="shrink-0">
                        <RarityChip rarity={activeBalls.rarity} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-[14px] sm:text-[16px] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                          {activeBalls.name}
                        </h2>
                        <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-0.5 line-clamp-2 h-xs:hidden">
                          {activeBalls.description}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-[#F4F4F6] dark:bg-[#1C202C] p-2 space-y-1 text-[11px] sm:text-[12px]">
                        <div className="flex justify-between gap-2">
                          <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Finish</span>
                          <span className="font-medium text-[#111111] dark:text-[#F3F4F6] capitalize">
                            {activeBalls.finish}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[#8A8A8E] dark:text-[#9CA3AF]">Cue ball</span>
                          <span className="font-medium text-[#111111] dark:text-[#F3F4F6]">
                            {activeBalls.cueBallMark === 'red-dot' ? 'Pro red dot' : 'Classic'}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {(() => {
                  const isEquipped =
                    tab === 'cues'
                      ? prog.equippedCueId === activeCue.id
                      : tab === 'tables'
                      ? prog.equippedTableId === activeTable.id
                      : prog.equippedBallSetId === activeBalls.id;
                  return (
                    <Button
                      fullWidth
                      variant={isEquipped ? 'secondary' : 'dark'}
                      disabled={isEquipped}
                      className="min-h-[44px] shrink-0"
                      icon={isEquipped ? <Check className="w-4 h-4" strokeWidth={1.75} /> : undefined}
                      onClick={() => {
                        soundEngine.playUiTap();
                        if (tab === 'cues') prog.equipCue(activeCue.id);
                        else if (tab === 'tables') prog.equipTable(activeTable.id);
                        else prog.equipBallSet(activeBalls.id);
                      }}
                    >
                      {isEquipped ? 'Equipped' : 'Equip'}
                    </Button>
                  );
                })()}
              </>
            )}
          </aside>
        </div>
      </div>

      {/* Mystery Crate Opening Modal */}
      <Modal
        open={Boolean(crateModal)}
        onClose={() => {
          soundEngine.playUiTap();
          setCrateModal(null);
        }}
        title={crateModal?.title ?? 'Mystery crate'}
        subtitle="Mystery crate unlocked"
        maxWidthClass="max-w-sm"
        footer={
          <Button
            fullWidth
            variant="primary"
            onClick={() => {
              soundEngine.playUiTap();
              setCrateModal(null);
            }}
          >
            Awesome
          </Button>
        }
      >
        <div className="text-center space-y-2 py-1">
          <div className="w-11 h-11 rounded-full bg-[#FFF1EA] dark:bg-[#F05A1A]/18 text-[#F05A1A] dark:text-[#FF8547] flex items-center justify-center mx-auto">
            <Sparkles className="w-5 h-5" strokeWidth={1.75} />
          </div>
          {crateModal && (
            <p className="text-[12px] sm:text-[13px] text-[#8A8A8E] dark:text-[#9CA3AF] leading-snug">{crateModal.detail}</p>
          )}
        </div>
      </Modal>
    </div>
  );
};
