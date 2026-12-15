import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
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
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Chip, Modal, NavRail, TopBar } from './components';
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
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 overflow-hidden">
        <TopBar
          title="Inventory"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate('shop');
                }}
                className="press-feedback hit-expand min-h-[40px] px-2.5 sm:px-3 rounded-full bg-white border border-[#ECECEE] text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span>Shop</span>
                <span className="hidden sm:inline">pro</span>
              </button>
              <Chip variant="neutral" className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]">
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
              </Chip>
            </div>
          }
        />

        <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:flex-row landscape:overflow-hidden gap-2 custom-scroll">
          {/* Center Pane */}
          <div className="landscape:flex-1 min-w-0 landscape:h-full portrait:shrink-0 flex flex-col gap-2 landscape:overflow-hidden">
            {/* Horizontal Category Strip + Collection Count */}
            <div className="shrink-0 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-white border border-[#ECECEE] rounded-[14px] p-1 shadow-soft overflow-x-auto no-scrollbar max-w-full">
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
                      className={`press-feedback hit-expand min-h-[38px] px-2.5 rounded-[10px] inline-flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer transition-colors shrink-0 ${
                        active
                          ? 'bg-[#111111] text-white'
                          : 'text-[#8A8A8E] hover:bg-[#F4F4F6] hover:text-[#111111]'
                      }`}
                    >
                      <span>{c.label}</span>
                      <span className="font-num opacity-75">{c.count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {actionNotice && (
                  <Chip variant="accent" className="py-1.5 px-2.5">
                    {actionNotice}
                  </Chip>
                )}
                <div className="bg-white border border-[#ECECEE] rounded-[12px] px-2.5 py-1.5 text-[12px] font-num font-semibold text-[#111111] shadow-soft">
                  {ownedCues.length + ownedTables.length + ownedBalls.length}/
                  {CUE_SKINS.length + nonExclusiveTables.length + BALL_SET_SKINS.length} skins
                </div>
              </div>
            </div>

            {tab === 'items' ? (
              <>
                <div className="rounded-[18px] bg-[#111111] text-white p-3 h-compact:p-2.5 flex items-center justify-between gap-3 shrink-0">
                  <div>
                    <div className="text-[12px] text-white/70">Active match modifier</div>
                    <div className="text-[clamp(14px,2dvw,16px)] font-bold mt-0.5">
                      {prog.inventory.coinBoostWinsRemaining > 0
                        ? `2x Coin Boost active · ${prog.inventory.coinBoostWinsRemaining} wins left`
                        : 'No active coin boost'}
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F05A1A] text-white text-[12px] font-semibold font-num shrink-0">
                    {prog.inventory.coinBoostWinsRemaining > 0 ? '2x ON' : '1x'}
                  </span>
                </div>

                <div className="landscape:flex-1 min-h-0 grid grid-cols-2 gap-2 landscape:overflow-y-auto custom-scroll pr-0.5">
                  {(
                    [
                      {
                        kind: 'boost_2x' as ItemKind,
                        name: '2x Coin Boost Pack',
                        qty: `${prog.inventory.coinBoostPacks} packs`,
                        subtitle: 'Doubles coin payout on next 3 wins',
                        Icon: Zap,
                        highlight: prog.inventory.coinBoostPacks > 0,
                      },
                      {
                        kind: 'spin_token' as ItemKind,
                        name: 'Lucky Spin Token',
                        qty: `${prog.inventory.spinTokens} tokens`,
                        subtitle: 'Extra spin on the Daily Lucky Wheel',
                        Icon: Disc,
                        highlight: prog.inventory.spinTokens > 0,
                      },
                      {
                        kind: 'mystery_crate' as ItemKind,
                        name: 'Mystery Skin Crate',
                        qty: `${prog.inventory.mysteryCrates} crates`,
                        subtitle: 'Drops a random unowned cue, table, or ball set',
                        Icon: Gift,
                        highlight: prog.inventory.mysteryCrates > 0,
                      },
                      {
                        kind: 'trophies' as ItemKind,
                        name: 'Trophies & Cups',
                        qty: `${
                          prog.tournaments.trophies.length + prog.inventory.eventTrophies.length
                        } earned`,
                        subtitle: 'Championship cups & live event medallions',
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
                        className={`press-feedback text-left rounded-[18px] bg-white p-3.5 h-compact:p-2.5 shadow-soft flex flex-col justify-between gap-2 cursor-pointer ${
                          selected
                            ? 'border-[1.5px] border-[#111111]'
                            : 'border border-[#ECECEE]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                              item.highlight
                                ? 'bg-[#FFF1EA] text-[#F05A1A]'
                                : 'bg-[#F4F4F6] text-[#8A8A8E]'
                            }`}
                          >
                            <Icon className="w-4 h-4" strokeWidth={1.75} />
                          </div>
                          <Chip variant={item.highlight ? 'accent' : 'neutral'}>{item.qty}</Chip>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-[#111111]">
                            {item.name}
                          </div>
                          <div className="text-[12px] text-[#8A8A8E] mt-0.5 leading-snug">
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
                <div className="bg-white border border-[#ECECEE] rounded-[18px] p-2 shrink-0 shadow-soft">
                  {tab === 'cues' && <CuePreviewCanvas cue={activeCue} />}
                  {tab === 'tables' && (
                    <div className="max-w-[300px] mx-auto">
                      <TablePreviewCanvas table={activeTable} compact />
                    </div>
                  )}
                  {tab === 'balls' && <BallSetPreviewCanvas ballSet={activeBalls} />}
                </div>

                <div className="landscape:flex-1 min-h-0 landscape:overflow-y-auto custom-scroll pr-0.5">
                  {tab === 'cues' && (
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                      {ownedCues.map((cue) => {
                        const equipped = prog.equippedCueId === cue.id;
                        const selected = activeCue.id === cue.id;
                        return (
                          <button
                            key={cue.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playUiTap();
                              setSelectedSkinIds((p) => ({ ...p, cues: cue.id }));
                            }}
                            className={`press-feedback text-left bg-white rounded-[16px] p-2.5 shadow-soft flex flex-col justify-between gap-2 cursor-pointer min-h-[78px] ${
                              selected ? 'border-[1.5px] border-[#111111]' : 'border border-[#ECECEE]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className="w-6 h-2 rounded-full border border-black/10"
                                style={{ backgroundColor: cue.buttColor }}
                              />
                              <Chip variant={equipped ? 'accent' : 'neutral'}>
                                {equipped ? 'Eqp' : 'Owned'}
                              </Chip>
                            </div>
                            <div>
                              <div className="text-[12px] font-semibold text-[#111111] truncate">
                                {cue.name}
                              </div>
                              <div className="text-[12px] text-[#8A8A8E] capitalize">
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
                      {ownedTables.map((tbl) => {
                        const equipped = prog.equippedTableId === tbl.id;
                        const selected = activeTable.id === tbl.id;
                        return (
                          <button
                            key={tbl.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playUiTap();
                              setSelectedSkinIds((p) => ({ ...p, tables: tbl.id }));
                            }}
                            className={`press-feedback text-left bg-white rounded-[16px] p-2.5 shadow-soft flex flex-col justify-between gap-2 cursor-pointer min-h-[78px] ${
                              selected ? 'border-[1.5px] border-[#111111]' : 'border border-[#ECECEE]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className="w-5 h-5 rounded-full border border-black/15"
                                style={{ backgroundColor: tbl.feltPrimary }}
                              />
                              <Chip variant={equipped ? 'accent' : 'neutral'}>
                                {equipped ? 'Eqp' : 'Owned'}
                              </Chip>
                            </div>
                            <div>
                              <div className="text-[12px] font-semibold text-[#111111] truncate">
                                {tbl.name}
                              </div>
                              <div className="text-[12px] text-[#8A8A8E] capitalize">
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
                      {ownedBalls.map((bs) => {
                        const equipped = prog.equippedBallSetId === bs.id;
                        const selected = activeBalls.id === bs.id;
                        return (
                          <button
                            key={bs.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playUiTap();
                              setSelectedSkinIds((p) => ({ ...p, balls: bs.id }));
                            }}
                            className={`press-feedback text-left bg-white rounded-[16px] p-2.5 shadow-soft flex flex-col justify-between gap-2 cursor-pointer min-h-[78px] ${
                              selected ? 'border-[1.5px] border-[#111111]' : 'border border-[#ECECEE]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center -space-x-1">
                                {[1, 2, 3].map((idx) => (
                                  <span
                                    key={idx}
                                    className="w-3.5 h-3.5 rounded-full border border-white"
                                    style={{ backgroundColor: bs.colors[idx] }}
                                  />
                                ))}
                              </div>
                              <Chip variant={equipped ? 'accent' : 'neutral'}>
                                {equipped ? 'Eqp' : 'Owned'}
                              </Chip>
                            </div>
                            <div>
                              <div className="text-[12px] font-semibold text-[#111111] truncate">
                                {bs.name}
                              </div>
                              <div className="text-[12px] text-[#8A8A8E] capitalize">
                                {bs.rarity}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right Inspector Panel */}
          <aside className="w-full landscape:w-[clamp(195px,33dvw,285px)] shrink-0 landscape:h-full bg-white border border-[#ECECEE] rounded-[20px] p-3 h-compact:p-2.5 shadow-soft flex flex-col justify-between gap-2 landscape:overflow-hidden">
            {tab === 'items' ? (
              <>
                <div className="space-y-2.5 min-h-0 landscape:overflow-y-auto custom-scroll pr-0.5">
                  <Chip variant="accent">Inventory item</Chip>
                  {selectedItemKind === 'boost_2x' && (
                    <>
                      <div>
                        <h2 className="text-[16px] font-semibold text-[#111111]">
                          2x Coin Boost Pack
                        </h2>
                        <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">
                          Activating a pack adds 3 boosted wins. Works across Quick Play, Tours,
                          Championships, Challenges, Events, and Clubs.
                        </p>
                      </div>
                      <div className="rounded-[12px] bg-[#F4F4F6] p-2.5 text-[12px] space-y-1">
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8E]">Owned packs</span>
                          <span className="font-num font-semibold text-[#111111]">
                            {prog.inventory.coinBoostPacks}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8E]">Active wins left</span>
                          <span className="font-num font-semibold text-[#F05A1A]">
                            {prog.inventory.coinBoostWinsRemaining}
                          </span>
                        </div>
                      </div>
                    </>
                  )}

                  {selectedItemKind === 'spin_token' && (
                    <>
                      <div>
                        <h2 className="text-[16px] font-semibold text-[#111111]">
                          Lucky Spin Token
                        </h2>
                        <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">
                          Spin the Daily Lucky Wheel again after claiming your daily free spin.
                          Save tokens for high-roller Fridays or Sunday Showcase wheels!
                        </p>
                      </div>
                      <div className="rounded-[12px] bg-[#F4F4F6] p-2.5 text-[12px] flex justify-between">
                        <span className="text-[#8A8A8E]">Tokens ready</span>
                        <span className="font-num font-semibold text-[#111111]">
                          {prog.inventory.spinTokens}
                        </span>
                      </div>
                    </>
                  )}

                  {selectedItemKind === 'mystery_crate' && (
                    <>
                      <div>
                        <h2 className="text-[16px] font-semibold text-[#111111]">
                          Mystery Skin Crate
                        </h2>
                        <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">
                          Unlocks a guaranteed unowned Cue, Table, or Ball Set from the Pro Shop.
                          Pays 350 coins if every collection item is already owned.
                        </p>
                      </div>
                      <div className="rounded-[12px] bg-[#F4F4F6] p-2.5 text-[12px] flex justify-between">
                        <span className="text-[#8A8A8E]">Unopened crates</span>
                        <span className="font-num font-semibold text-[#111111]">
                          {prog.inventory.mysteryCrates}
                        </span>
                      </div>
                    </>
                  )}

                  {selectedItemKind === 'trophies' && (
                    <>
                      <div>
                        <h2 className="text-[16px] font-semibold text-[#111111]">
                          Tournament & Event Trophies
                        </h2>
                        <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">
                          Cups won in single-elimination Tournaments and Live Events.
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        {prog.tournaments.trophies.map((tr) => {
                          const tourn = getTournamentById(tr.tournamentId);
                          return (
                            <div
                              key={tr.id}
                              className="rounded-[12px] bg-[#111111] text-white px-2.5 py-2 flex items-center gap-2"
                            >
                              <TournamentTrophySvg
                                motif={tr.motif}
                                primary={tourn?.theme.trophyPalette.primary ?? '#F59E0B'}
                                secondary={tourn?.theme.trophyPalette.secondary ?? '#F05A1A'}
                                size={32}
                                className="shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-[12px] font-semibold truncate">
                                  {tr.trophyName}
                                </div>
                                <div className="text-[12px] text-white/70 truncate">
                                  {tr.tournamentName} · Won ×{tr.winsCount}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {prog.inventory.eventTrophies.map((t) => (
                          <div
                            key={t}
                            className="rounded-[10px] bg-[#FFF1EA] px-2.5 py-1.5 text-[12px] font-semibold text-[#F05A1A] flex items-center gap-1.5"
                          >
                            <Trophy className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                            <span className="truncate">{t}</span>
                          </div>
                        ))}

                        {prog.tournaments.trophies.length === 0 &&
                          prog.inventory.eventTrophies.length === 0 && (
                            <div className="rounded-[12px] bg-[#F4F4F6] p-2.5 text-[12px] text-[#8A8A8E]">
                              No trophies yet. Win a Tournament Cup or Live Event to earn your first!
                            </div>
                          )}
                      </div>
                    </>
                  )}
                </div>

                {selectedItemKind === 'boost_2x' && (
                  <Button
                    fullWidth
                    variant={prog.inventory.coinBoostPacks > 0 ? 'primary' : 'secondary'}
                    disabled={prog.inventory.coinBoostPacks <= 0}
                    className="min-h-[44px]"
                    onClick={() => {
                      soundEngine.playUiTap();
                      if (prog.activateCoinBoost()) {
                        soundEngine.playWin();
                        flashNotice('2x Coin Boost activated (+3 wins)');
                      }
                    }}
                  >
                    {prog.inventory.coinBoostPacks > 0
                      ? 'Activate 2x Boost'
                      : 'No packs owned'}
                  </Button>
                )}

                {selectedItemKind === 'spin_token' && (
                  <Button
                    fullWidth
                    variant="primary"
                    className="min-h-[44px]"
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
                    className="min-h-[44px]"
                    onClick={() => {
                      soundEngine.playUiTap();
                      const res = prog.openMysteryCrate();
                      if (res.ok) {
                        soundEngine.playWin();
                        setCrateModal({ title: res.title, detail: res.detail });
                      }
                    }}
                  >
                    {prog.inventory.mysteryCrates > 0 ? 'Open Mystery Crate' : 'No crates owned'}
                  </Button>
                )}

                {selectedItemKind === 'trophies' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      fullWidth
                      variant="secondary"
                      onClick={() => {
                        soundEngine.playUiTap();
                        navigate('events');
                      }}
                      className="min-h-[44px]"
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
                      className="min-h-[44px]"
                    >
                      Tournaments
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="space-y-2.5 min-h-0 landscape:overflow-y-auto custom-scroll pr-0.5">
                  {tab === 'cues' && (
                    <>
                      <RarityChip rarity={activeCue.rarity} />
                      <div>
                        <h2 className="text-[16px] font-semibold text-[#111111]">
                          {activeCue.name}
                        </h2>
                        <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">
                          {activeCue.description}
                        </p>
                      </div>
                      <CueComparisonBars cue={activeCue} equippedCue={equippedCue} />
                    </>
                  )}
                  {tab === 'tables' && (
                    <>
                      <RarityChip rarity={activeTable.rarity} />
                      <div>
                        <h2 className="text-[16px] font-semibold text-[#111111]">
                          {activeTable.name}
                        </h2>
                        <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">
                          {activeTable.description}
                        </p>
                      </div>
                      <div className="rounded-[12px] bg-[#F4F4F6] p-2.5 space-y-1.5 text-[12px]">
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8E]">Pockets</span>
                          <span className="font-medium text-[#111111] capitalize">
                            {activeTable.pocketType}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8E]">Center mark</span>
                          <span className="font-medium text-[#111111] truncate max-w-[120px]">
                            {activeTable.centerLogo ?? 'Clean felt'}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                  {tab === 'balls' && (
                    <>
                      <RarityChip rarity={activeBalls.rarity} />
                      <div>
                        <h2 className="text-[16px] font-semibold text-[#111111]">
                          {activeBalls.name}
                        </h2>
                        <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug">
                          {activeBalls.description}
                        </p>
                      </div>
                      <div className="rounded-[12px] bg-[#F4F4F6] p-2.5 space-y-1.5 text-[12px]">
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8E]">Finish</span>
                          <span className="font-medium text-[#111111] capitalize">
                            {activeBalls.finish}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8E]">Cue ball</span>
                          <span className="font-medium text-[#111111]">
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
                      className="min-h-[44px]"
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
        <div className="text-center space-y-3 py-1">
          <div className="w-12 h-12 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" strokeWidth={1.75} />
          </div>
          {crateModal && (
            <p className="text-[13px] text-[#8A8A8E] leading-snug">{crateModal.detail}</p>
          )}
        </div>
      </Modal>
    </div>
  );
};
