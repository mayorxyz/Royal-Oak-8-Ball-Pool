import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Crown, Lock, Play, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  TOURNAMENTS,
  getTournamentById,
  getUserCurrentMatch,
  getUserCurrentOpponent,
  type BotStyle,
  type BracketMatch,
  type TournamentBracketState,
  type TournamentDef,
} from '../modes/tournaments';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatDollar, formatNumber } from '../utils/format';
import {
  Chip,
  CoverflowCarousel,
  CurrencyIcon,
  FullTableCardCanvas,
  Modal,
  PagedGrid,
  ResponsiveFullTableFrame,
  TABLE_ASPECT,
  TopBar,
  getTableCardGeometry,
  type CoverflowCardSize,
  type CoverflowCarouselHandle,
} from './components';
import { TournamentTrophySvg } from './components/TournamentTrophySvg';

type TournamentTab = 'circuit' | 'bracket' | 'cabinet';

const STYLE_LABELS: Record<BotStyle, string> = {
  attacker: 'Attacker',
  defender: 'Safety player',
  position: 'Position player',
} as Record<BotStyle, string>;

const styleLabel = (style: BotStyle) => STYLE_LABELS[style] ?? 'Position player';
const gameLabel = (v: 'eightBall' | 'nineBall') => (v === 'nineBall' ? '9-Ball' : '8-Ball');
const formatLabel = (f: TournamentDef['gameFormat']) =>
  f === 'eightBall' ? '8-Ball' : f === 'nineBall' ? '9-Ball' : '8 & 9-Ball';

const BALL_COLORS = ['#F7C600', '#1F5FD6', '#E0342B', '#6B2FA0', '#F26B1D', '#12894A', '#8E1F2F', '#111111'];

const Ball: React.FC<{ n: number; size?: number }> = ({ n, size = 24 }) => (
  <span
    className="shrink-0 rounded-full flex items-center justify-center shadow-[0_3px_5px_rgba(0,0,0,0.45)]"
    style={{
      width: size,
      height: size,
      background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.75), transparent 32%), ${
        BALL_COLORS[(n - 1) % BALL_COLORS.length]
      }`,
    }}
  >
    <span
      className="rounded-full bg-white text-[#111111] font-num font-black flex items-center justify-center leading-none"
      style={{ width: size * 0.55, height: size * 0.55, fontSize: Math.max(9, Math.round(size * 0.38)) }}
    >
      {n}
    </span>
  </span>
);

const ArcadeButton: React.FC<{
  tone?: 'go' | 'gold' | 'plain';
  onClick: (e?: React.MouseEvent) => void;
  className?: string;
  children: React.ReactNode;
}> = ({ tone = 'go', onClick, className = '', children }) => {
  const tones = {
    go: 'bg-[#F05A1A] hover:bg-[#DF4E12] text-white shadow-[0_3px_0_#9C2E06]',
    gold: 'bg-[#111111] hover:bg-[#222226] text-white shadow-[0_3px_0_#000000]',
    plain: 'bg-white hover:bg-[#F7F7F9] text-[#111111] border border-[#E2E2E7] shadow-[0_2px_0_#D8D8DF]',
  };
  return (
    <button
      type="button"
      onClick={(e) => {
        soundEngine.playUiTap();
        onClick(e);
      }}
      className={`min-h-[44px] min-w-[44px] px-3.5 rounded-[12px] flex items-center justify-center gap-1.5 text-[11px] sm:text-[12px] font-black uppercase cursor-pointer transition-transform active:translate-y-[2px] active:shadow-none ${tones[tone]} ${className}`}
      style={{ textShadow: 'none' }}
    >
      {children}
    </button>
  );
};

export const TournamentsScreen: React.FC = () => {
  const { navigate, startTournamentMatch, startPractice, openTour } = useGameStore();
  const prog = useProgressionStore();
  const bracket = prog.tournaments.activeBracket;
  const activeTourn = bracket ? getTournamentById(bracket.tournamentId) ?? null : null;

  const [tab, setTab] = useState<TournamentTab>(() => (bracket ? 'bracket' : 'circuit'));
  const [confirmTourn, setConfirmTourn] = useState<TournamentDef | null>(null);
  const [confirmAbandonOpen, setConfirmAbandonOpen] = useState(false);

  const carouselRef = useRef<CoverflowCarouselHandle>(null);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const userMatch = useMemo(() => (bracket ? getUserCurrentMatch(bracket) : null), [bracket]);
  const opponent = useMemo(() => (bracket ? getUserCurrentOpponent(bracket) : null), [bracket]);

  const short = confirmTourn ? Math.max(0, confirmTourn.entryFee - prog.coins) : 0;

  const enterTournament = () => {
    if (!confirmTourn) return;
    if (!prog.enterTournament(confirmTourn.id).ok) return;
    setConfirmTourn(null);
    setTab('bracket');
  };

  const tabs: Array<{ id: TournamentTab; label: string }> = [
    { id: 'circuit', label: 'Tables' },
    { id: 'bracket', label: bracket ? 'My draw' : 'Bracket' },
    { id: 'cabinet', label: `Trophies (${prog.tournaments.trophies.length})` },
  ];

  const measureTournamentCard = useCallback(
    (rect: { width: number; height: number }): CoverflowCardSize => {
      const maxH = Math.min(rect.height * 0.94, 380);
      const maxW = Math.min(rect.width - 36, 680);
      let width = Math.min(maxW, Math.round(maxH * TABLE_ASPECT));
      let height = Math.round(width / TABLE_ASPECT);
      if (height > maxH) {
        height = Math.round(maxH);
        width = Math.round(height * TABLE_ASPECT);
      }

      return {
        width: Math.max(220, Math.round(width)),
        height: Math.max(140, Math.round(height)),
        vertical: false,
      };
    },
    []
  );

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex flex-col safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        <TopBar
          title="Tournaments"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          centerContent={
            <div className="flex items-center justify-center gap-1 sm:gap-1.5">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    setTab(item.id);
                  }}
                  className={`min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 rounded-full text-[11px] sm:text-[12px] font-bold uppercase whitespace-nowrap cursor-pointer transition-colors ${
                    tab === item.id
                      ? 'bg-[#111111] text-white'
                      : 'bg-white text-[#6E6E74] border border-[#E2E2E7] hover:text-[#111111]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          }
          rightContent={
            <Chip
              variant="neutral"
              className="py-1 sm:py-1.5 px-2.5 sm:px-3 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <CurrencyIcon className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span className="font-num font-bold text-[12px]">{formatNumber(prog.coins)}</span>
            </Chip>
          }
        />

        {/* TABLES — Real Pool Table Skin Cards */}
        {tab === 'circuit' && (
          <div className="relative flex-1 min-h-0 w-full flex items-center overflow-hidden">
            <CoverflowCarousel
              ref={carouselRef}
              items={TOURNAMENTS}
              getKey={(tourn) => tourn.id}
              initialIndex={selectedIdx}
              measureCard={measureTournamentCard}
              onIndexChange={setSelectedIdx}
              onStepInteraction={() => soundEngine.playUiTap()}
              disableKeyboard={Boolean(confirmTourn) || confirmAbandonOpen}
              ariaLabel="Tournament tables carousel"
              renderItem={(tourn, _idx, { isSelected, cardBox, centerCard }) => {
                const unlocked = prog.isTournamentUnlocked(tourn.id);
                const wins = prog.tournaments.winsByTournamentId[tourn.id] ?? 0;
                const live = bracket?.status === 'active';
                const isLiveHere = live && bracket?.tournamentId === tourn.id;
                const prev = TOURNAMENTS.find((t) => t.index === tourn.index - 1);
                const { cornerRadius, feltPadX, feltPadY } = getTableCardGeometry(
                  cardBox.width,
                  cardBox.height,
                  false
                );

                const handleCardClick = () => {
                  soundEngine.playUiTap();
                  if (!isSelected) {
                    centerCard();
                    return;
                  }
                  if (!unlocked) return;
                  if (live) {
                    setTab('bracket');
                  } else {
                    setConfirmTourn(tourn);
                  }
                };

                return (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={handleCardClick}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCardClick();
                      }
                    }}
                    style={{
                      borderRadius: `${cornerRadius}px`,
                      boxShadow: isSelected
                        ? '0 0 0 2.5px #F05A1A, 0 20px 38px -10px rgba(0, 0, 0, 0.48)'
                        : '0 12px 24px -8px rgba(0, 0, 0, 0.34)',
                    }}
                    className={`group relative w-full h-full transition-shadow duration-200 select-none ${
                      unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                    }`}
                  >
                    <FullTableCardCanvas
                      skin={tourn.theme.tableSkin}
                      width={cardBox.width}
                      height={cardBox.height}
                      vertical={false}
                      dimmed={!unlocked}
                    />

                    <div
                      style={{
                        top: `${feltPadY}px`,
                        bottom: `${feltPadY}px`,
                        left: `${feltPadX}px`,
                        right: `${feltPadX}px`,
                      }}
                      className="absolute flex flex-col justify-between p-2 h-xs:p-1.5 sm:p-3 text-white rounded-[8px] overflow-hidden"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/52 via-black/20 to-black/62"
                      />

                      {/* Header row */}
                      <div className="relative z-10 flex items-center gap-2">
                        <Ball n={tourn.index} size={22} />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[clamp(13px,2.2dvw,18px)] font-black italic uppercase leading-tight drop-shadow truncate">
                            {tourn.name}
                          </h3>
                          <div className="text-[10px] sm:text-[11px] font-bold text-[#FFD23F] leading-tight truncate">
                            {tourn.theme.city} · {tourn.playerCount}P · {formatLabel(tourn.gameFormat)}
                          </div>
                        </div>
                        <TournamentTrophySvg
                          motif={tourn.theme.trophyPalette.motif}
                          primary={tourn.theme.trophyPalette.primary}
                          secondary={tourn.theme.trophyPalette.secondary}
                          size={32}
                          className="shrink-0"
                          locked={!unlocked && wins === 0}
                        />
                      </div>

                      {/* Center prize */}
                      <div className="relative z-10 my-auto text-center px-1">
                        <div className="font-num font-black text-[clamp(20px,3.8dvw,32px)] leading-none text-[#4ADE80] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                          {formatDollar(tourn.winnerPrize)}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-white/90 truncate drop-shadow mt-0.5">
                          {tourn.twist.summaryLabel}
                          {wins > 0 ? ` · Won ${formatNumber(wins)}x` : ''}
                        </div>
                      </div>

                      {/* Bottom action */}
                      <div className="relative z-10">
                        {!unlocked ? (
                          <div className="min-h-[44px] rounded-[12px] bg-black/65 border border-white/15 px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-center">
                            <Lock className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                            <span className="truncate">
                              Win {prev ? prev.name : 'previous cup'} to unlock
                            </span>
                          </div>
                        ) : isLiveHere ? (
                          <ArcadeButton
                            tone="gold"
                            className="w-full"
                            onClick={(e) => {
                              e?.stopPropagation();
                              setTab('bracket');
                            }}
                          >
                            <Play className="w-4 h-4" fill="currentColor" /> Resume
                          </ArcadeButton>
                        ) : live ? (
                          <ArcadeButton
                            tone="plain"
                            className="w-full"
                            onClick={(e) => {
                              e?.stopPropagation();
                              setTab('bracket');
                            }}
                          >
                            Finish current draw
                          </ArcadeButton>
                        ) : (
                          <ArcadeButton
                            tone={prog.coins >= tourn.entryFee ? 'go' : 'plain'}
                            className="w-full"
                            onClick={(e) => {
                              e?.stopPropagation();
                              setConfirmTourn(tourn);
                            }}
                          >
                            {prog.coins >= tourn.entryFee ? 'Enter for' : 'Need'}{' '}
                            {formatDollar(tourn.entryFee)}
                          </ArcadeButton>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }}
            />
          </div>
        )}

        {/* BRACKET — Zero-Scroll Round Navigator + Paged Matches */}
        {tab === 'bracket' &&
          (!bracket || !activeTourn ? (
            <div className="flex-1 min-h-0 flex items-center justify-center p-2 overflow-hidden">
              <div className="w-full max-w-md max-h-full">
                <ResponsiveFullTableFrame skin={TOURNAMENTS[0].theme.tableSkin}>
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-center p-2">
                    <div className="flex gap-1.5">
                      {[1, 2, 3].map((n) => (
                        <Ball key={n} n={n} size={22} />
                      ))}
                    </div>
                    <h2 className="text-[15px] sm:text-[17px] font-black italic uppercase drop-shadow">
                      No tournament active
                    </h2>
                    <ArcadeButton onClick={() => setTab('circuit')}>Pick a table</ArcadeButton>
                  </div>
                </ResponsiveFullTableFrame>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col gap-1 overflow-hidden">
              {/* Ultra-Compact Match Status Bar */}
              <div className="shrink-0 rounded-[12px] bg-white border border-[#E2E2E7] px-2 py-1 text-[#111111] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <TournamentTrophySvg
                    motif={activeTourn.theme.trophyPalette.motif}
                    primary={activeTourn.theme.trophyPalette.primary}
                    secondary={activeTourn.theme.trophyPalette.secondary}
                    size={26}
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] sm:text-[13px] font-black italic uppercase truncate leading-none">
                      {bracket.status === 'active' && userMatch
                        ? opponent
                          ? `You vs ${opponent.name}`
                          : 'Match ready'
                        : bracket.lastSummaryMessage ??
                          (bracket.status === 'champion' ? 'Champion!' : 'Knocked out')}
                    </span>
                    <span className="text-[10px] font-bold text-[#15803D] truncate leading-none hidden min-[560px]:inline">
                      {activeTourn.name} · {formatDollar(activeTourn.winnerPrize)}
                    </span>
                    {userMatch && (
                      <span className="text-[9.5px] text-[#6E6E74] truncate leading-none hidden md:inline">
                        {gameLabel(userMatch.gameType)}
                        {userMatch.raceTo > 1 ? ` · Bo${userMatch.raceTo * 2 - 1}` : ''}
                        {opponent ? ` · ${styleLabel(opponent.style)} (${formatNumber(opponent.rating)})` : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {bracket.status === 'active' ? (
                    <>
                      <ArcadeButton
                        tone="plain"
                        className="!min-h-[34px] !h-[34px] !px-2.5 !text-[10px] !rounded-[9px]"
                        onClick={() => setConfirmAbandonOpen(true)}
                      >
                        Quit
                      </ArcadeButton>
                      <ArcadeButton
                        className="!min-h-[34px] !h-[34px] !px-3 !text-[10px] !rounded-[9px]"
                        onClick={() => startTournamentMatch()}
                      >
                        <Play className="w-3 h-3" fill="currentColor" /> Break
                      </ArcadeButton>
                    </>
                  ) : (
                    <>
                      <ArcadeButton
                        tone="plain"
                        className="!min-h-[34px] !h-[34px] !px-2.5 !text-[10px] !rounded-[9px]"
                        onClick={() => {
                          prog.dismissFinishedTournamentBracket();
                          setTab('circuit');
                        }}
                      >
                        New
                      </ArcadeButton>
                      {bracket.status === 'champion' && (
                        <ArcadeButton
                          tone="gold"
                          className="!min-h-[34px] !h-[34px] !px-2.5 !text-[10px] !rounded-[9px]"
                          onClick={() => setTab('cabinet')}
                        >
                          <Trophy className="w-3 h-3" /> Trophies
                        </ArcadeButton>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Felt Bracket Arena: Full Symmetrical Left/Right Tree with Final in the Middle */}
              <div
                className="relative flex-1 min-h-0 rounded-[14px] p-1 sm:p-1.5 overflow-hidden flex flex-col"
                style={{
                  background: `linear-gradient(160deg, ${activeTourn.theme.tableSkin.railWoodLight}, ${activeTourn.theme.tableSkin.railWoodDark})`,
                  border: `2px solid ${activeTourn.theme.tableSkin.railTrim}`,
                }}
              >
                <div
                  className="flex-1 min-h-0 rounded-[10px] px-1.5 py-1 sm:px-2 sm:py-1.5 text-white border border-black/40 flex flex-col gap-1 overflow-hidden"
                  style={{
                    background: `radial-gradient(ellipse at 50% 35%, ${activeTourn.theme.tableSkin.feltPrimary}, ${activeTourn.theme.tableSkin.feltSecondary})`,
                  }}
                >
                  <SymmetricalBracketTree bracket={bracket} tourn={activeTourn} />
                </div>
              </div>
            </div>
          ))}

        {/* TROPHIES — Zero-Scroll PagedGrid */}
        {tab === 'cabinet' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden px-0.5">
            <PagedGrid
              items={TOURNAMENTS}
              getKey={(tourn) => tourn.id}
              minCols={2}
              maxCols={3}
              minRows={1}
              maxRows={2}
              minItemWidth={195}
              minItemHeight={125}
              gap={10}
              renderItem={(tourn) => {
                const trophy = prog.tournaments.trophies.find((t) => t.tournamentId === tourn.id);
                return (
                  <div
                    className="w-full h-full rounded-[16px] p-1.5 flex flex-col overflow-hidden"
                    style={{
                      background: `linear-gradient(160deg, ${tourn.theme.tableSkin.railWoodLight}, ${tourn.theme.tableSkin.railWoodDark})`,
                      border: `2px solid ${tourn.theme.tableSkin.railTrim}`,
                      opacity: trophy ? 1 : 0.78,
                    }}
                  >
                    <div
                      className="flex-1 min-h-0 rounded-[10px] p-2 flex flex-col items-center justify-center text-center gap-0.5 text-white overflow-hidden"
                      style={{
                        background: `radial-gradient(ellipse at 50% 30%, ${tourn.theme.tableSkin.feltPrimary}, ${tourn.theme.tableSkin.feltSecondary})`,
                      }}
                    >
                      <TournamentTrophySvg
                        motif={tourn.theme.trophyPalette.motif}
                        primary={tourn.theme.trophyPalette.primary}
                        secondary={tourn.theme.trophyPalette.secondary}
                        size={42}
                        locked={!trophy}
                      />
                      <div className="text-[12px] font-black italic uppercase leading-tight truncate max-w-full">
                        {tourn.theme.trophyName}
                      </div>
                      <div className="text-[10px] font-bold text-[#FFD23F] truncate max-w-full">
                        {tourn.name} · {tourn.theme.city}
                      </div>
                      <div className="text-[10px] text-white/85 truncate max-w-full">
                        {trophy
                          ? `Won ${formatNumber(trophy.winsCount)}x`
                          : prog.isTournamentUnlocked(tourn.id)
                          ? `Prize: ${formatDollar(tourn.winnerPrize)}`
                          : 'Locked'}
                      </div>
                    </div>
                  </div>
                );
              }}
            />
          </div>
        )}
      </div>

      {/* Entry modal (Compact for 568x320) */}
      <Modal
        open={Boolean(confirmTourn)}
        onClose={() => setConfirmTourn(null)}
        title={confirmTourn?.name ?? 'Tournament'}
        subtitle={confirmTourn?.theme.city}
        maxWidthClass="max-w-md"
        footer={
          confirmTourn &&
          (short > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              <ArcadeButton
                tone="plain"
                onClick={() => {
                  setConfirmTourn(null);
                  openTour('eightBall');
                }}
              >
                Play tours
              </ArcadeButton>
              <ArcadeButton
                onClick={() => {
                  setConfirmTourn(null);
                  startPractice('eightBall');
                }}
              >
                Practice
              </ArcadeButton>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <ArcadeButton tone="plain" onClick={() => setConfirmTourn(null)}>
                Back
              </ArcadeButton>
              <ArcadeButton onClick={enterTournament}>Pay &amp; Play</ArcadeButton>
            </div>
          ))
        }
      >
        {confirmTourn && (
          <div
            className="rounded-[14px] p-1.5 text-white"
            style={{
              background: `linear-gradient(160deg, ${confirmTourn.theme.tableSkin.railWoodLight}, ${confirmTourn.theme.tableSkin.railWoodDark})`,
              border: `2px solid ${confirmTourn.theme.tableSkin.railTrim}`,
            }}
          >
            <div
              className="rounded-[10px] px-3 py-2.5 flex items-center justify-between gap-3"
              style={{
                background: `radial-gradient(ellipse at 50% 30%, ${confirmTourn.theme.tableSkin.feltPrimary}, ${confirmTourn.theme.tableSkin.feltSecondary})`,
              }}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white/90 truncate">
                  {confirmTourn.playerCount} players · {formatLabel(confirmTourn.gameFormat)}
                </div>
                <div className="text-[11px] text-[#FFD23F] font-semibold truncate">
                  {confirmTourn.twist.summaryLabel}
                </div>
                <div className="text-[11px] text-white/80 mt-0.5">
                  {short > 0
                    ? `Need ${formatDollar(short)} more to enter.`
                    : 'Entry fee is non-refundable if eliminated.'}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[10px] uppercase text-white/75 font-bold">Prize</div>
                <div className="font-num font-black text-[22px] leading-none text-[#4ADE80]">
                  {formatDollar(confirmTourn.winnerPrize)}
                </div>
                <div className="text-[11px] font-bold text-white/95 mt-0.5 font-num">
                  Entry {formatDollar(confirmTourn.entryFee)}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Withdraw modal */}
      <Modal
        open={confirmAbandonOpen}
        onClose={() => setConfirmAbandonOpen(false)}
        title="Quit this tournament?"
        maxWidthClass="max-w-sm"
        zLayer="interrupt"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <ArcadeButton tone="plain" onClick={() => setConfirmAbandonOpen(false)}>
              Stay in
            </ArcadeButton>
            <ArcadeButton
              onClick={() => {
                setConfirmAbandonOpen(false);
                prog.abandonActiveTournamentBracket();
              }}
            >
              Quit
            </ArcadeButton>
          </div>
        }
      >
        <p className="text-center text-[13px] py-1">Your run ends and you lose the entry fee.</p>
      </Modal>
    </div>
  );
};

type BracketDensity = 'normal' | 'compact' | 'micro' | 'nano';

function shortRoundCode(totalRounds: number, roundIdx: number): string {
  const fromFinal = totalRounds - 1 - roundIdx;
  if (fromFinal <= 0) return 'FINAL';
  if (fromFinal === 1) return 'SF';
  if (fromFinal === 2) return 'QF';
  if (fromFinal === 3) return 'R16';
  return 'R32';
}

function compactEntrantName(name: string, isUser: boolean, density: BracketDensity): string {
  if (isUser) return 'You';
  if (density === 'normal' || density === 'compact') return name;
  const first = name.split(' ')[0] ?? name;
  return first;
}

const BracketConnector: React.FC<{
  sourceCount: number;
  direction: 'ltr' | 'rtl' | 'flat';
  highlight?: boolean;
}> = ({ sourceCount, direction, highlight = false }) => {
  const strokeColor = highlight ? '#FFD23F' : 'rgba(255,255,255,0.28)';

  if (direction === 'flat') {
    return (
      <svg
        viewBox="0 0 12 100"
        preserveAspectRatio="none"
        className="w-2 sm:w-3 h-full shrink-0 overflow-visible"
        aria-hidden="true"
      >
        <line
          x1="0"
          y1="50"
          x2="12"
          y2="50"
          stroke={strokeColor}
          strokeWidth={highlight ? 2 : 1.4}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }

  const pairCount = Math.max(1, Math.floor(sourceCount / 2));
  const paths: string[] = [];
  for (let p = 0; p < pairCount; p++) {
    const yTop = ((2 * p + 0.5) / sourceCount) * 100;
    const yBot = ((2 * p + 1.5) / sourceCount) * 100;
    const yMid = (yTop + yBot) / 2;
    if (direction === 'ltr') {
      paths.push(
        `M 0 ${yTop.toFixed(2)} H 6 V ${yBot.toFixed(2)} H 0 M 6 ${yMid.toFixed(2)} H 12`
      );
    } else {
      paths.push(
        `M 12 ${yTop.toFixed(2)} H 6 V ${yBot.toFixed(2)} H 12 M 6 ${yMid.toFixed(2)} H 0`
      );
    }
  }

  return (
    <svg
      viewBox="0 0 12 100"
      preserveAspectRatio="none"
      className="w-2 sm:w-2.5 h-full shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth={1.3}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
};

const SymmetricalBracketTree: React.FC<{
  bracket: TournamentBracketState;
  tourn: TournamentDef;
}> = ({ bracket, tourn }) => {
  const totalRounds = bracket.rounds.length;
  const finalRoundIdx = totalRounds - 1;
  const finalMatch = bracket.rounds[finalRoundIdx]?.[0] ?? null;

  const density: BracketDensity =
    tourn.playerCount <= 4
      ? 'normal'
      : tourn.playerCount <= 8
      ? 'compact'
      : tourn.playerCount <= 16
      ? 'micro'
      : 'nano';

  const leftRounds = Array.from({ length: finalRoundIdx }, (_, r) => {
    const list = bracket.rounds[r] ?? [];
    return {
      roundIdx: r,
      matches: list.slice(0, Math.ceil(list.length / 2)),
    };
  });

  const rightRounds = Array.from({ length: finalRoundIdx }, (_, idx) => {
    const r = finalRoundIdx - 1 - idx;
    const list = bracket.rounds[r] ?? [];
    return {
      roundIdx: r,
      matches: list.slice(Math.ceil(list.length / 2)),
    };
  });

  const isRoundCurrent = (r: number) =>
    bracket.status === 'active' && bracket.currentRoundIndex === r;

  const renderColumn = (
    matches: BracketMatch[],
    roundIdx: number,
    keyPrefix: string
  ) => {
    const activeRound = isRoundCurrent(roundIdx);
    const label = shortRoundCode(totalRounds, roundIdx);
    return (
      <div
        key={`${keyPrefix}-${roundIdx}`}
        className="flex-1 min-w-0 h-full flex flex-col overflow-hidden"
      >
        <div className="shrink-0 flex justify-center mb-0.5">
          <span
            className={`px-1.5 py-[1px] rounded-[5px] text-[8px] sm:text-[9px] font-black uppercase tracking-wider leading-tight ${
              activeRound ? 'bg-[#FFD23F] text-[#2A1308]' : 'bg-black/35 text-white/80'
            }`}
          >
            {label}
          </span>
        </div>
        <div
          className="flex-1 min-h-0 grid"
          style={{ gridTemplateRows: `repeat(${Math.max(1, matches.length)}, minmax(0, 1fr))` }}
        >
          {matches.map((match) => (
            <div
              key={match.id}
              className="min-h-0 flex items-center justify-center py-[1px] sm:py-[2px]"
            >
              <BracketMatchCard
                match={match}
                active={activeRound && match.isUserMatch && !match.completed}
                density={density}
              />
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 w-full flex items-stretch overflow-hidden">
      {/* Left side rounds progressing inward (outer -> SF) */}
      {leftRounds.map((col, idx) => (
        <React.Fragment key={`L-${col.roundIdx}`}>
          {renderColumn(col.matches, col.roundIdx, 'L')}
          {idx < leftRounds.length - 1 ? (
            <div className="h-full pt-[15px] sm:pt-[17px] flex items-stretch shrink-0">
              <BracketConnector sourceCount={col.matches.length} direction="ltr" />
            </div>
          ) : (
            <div className="h-full pt-[15px] sm:pt-[17px] flex items-stretch shrink-0">
              <BracketConnector
                sourceCount={1}
                direction="flat"
                highlight={Boolean(finalMatch?.entrantA)}
              />
            </div>
          )}
        </React.Fragment>
      ))}

      {/* Center Championship Final */}
      <div className="flex-[1.2] min-w-0 h-full flex flex-col overflow-hidden">
        <div className="shrink-0 flex justify-center mb-0.5">
          <span
            className={`px-2 py-[1px] rounded-[5px] text-[8px] sm:text-[9px] font-black uppercase tracking-wider leading-tight ${
              isRoundCurrent(finalRoundIdx)
                ? 'bg-[#FFD23F] text-[#2A1308]'
                : 'bg-black/45 text-[#FFD23F]'
            }`}
          >
            FINAL
          </span>
        </div>
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-1 py-0.5">
          <TournamentTrophySvg
            motif={tourn.theme.trophyPalette.motif}
            primary={tourn.theme.trophyPalette.primary}
            secondary={tourn.theme.trophyPalette.secondary}
            size={density === 'nano' ? 24 : density === 'micro' ? 28 : 34}
            className="shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.5)]"
          />
          {finalMatch && (
            <div className="w-full max-w-[165px]">
              <BracketMatchCard
                match={finalMatch}
                active={isRoundCurrent(finalRoundIdx) && finalMatch.isUserMatch && !finalMatch.completed}
                density={density === 'nano' ? 'micro' : density === 'micro' ? 'compact' : 'normal'}
                isFinal
              />
            </div>
          )}
          <div className="text-[8px] sm:text-[9px] font-num font-black text-[#4ADE80] bg-black/40 px-1.5 py-[1px] rounded-full truncate max-w-full">
            {formatDollar(tourn.winnerPrize)}
          </div>
        </div>
      </div>

      {/* Right side rounds progressing outward (SF -> outer) */}
      {rightRounds.map((col, idx) => (
        <React.Fragment key={`R-${col.roundIdx}`}>
          {idx === 0 ? (
            <div className="h-full pt-[15px] sm:pt-[17px] flex items-stretch shrink-0">
              <BracketConnector
                sourceCount={1}
                direction="flat"
                highlight={Boolean(finalMatch?.entrantB)}
              />
            </div>
          ) : (
            <div className="h-full pt-[15px] sm:pt-[17px] flex items-stretch shrink-0">
              <BracketConnector sourceCount={col.matches.length} direction="rtl" />
            </div>
          )}
          {renderColumn(col.matches, col.roundIdx, 'R')}
        </React.Fragment>
      ))}
    </div>
  );
};

const BracketMatchCard: React.FC<{
  match: BracketMatch;
  active: boolean;
  density: BracketDensity;
  isFinal?: boolean;
}> = ({ match, active, density, isFinal = false }) => {
  const rowClasses =
    density === 'nano'
      ? 'px-1 py-0 text-[7px] sm:text-[8px] leading-[1.15]'
      : density === 'micro'
      ? 'px-1 py-[1px] text-[8px] sm:text-[9px] leading-tight'
      : density === 'compact'
      ? 'px-1.5 py-0.5 text-[9.5px] sm:text-[10.5px] leading-tight'
      : 'px-2 py-1 text-[10.5px] sm:text-[11.5px] leading-tight';

  const crownSize =
    density === 'nano'
      ? 'w-2 h-2'
      : density === 'micro'
      ? 'w-2.5 h-2.5'
      : 'w-3 h-3';

  const showSeed = density === 'normal' || density === 'compact';
  const showRating = density === 'normal';

  const renderRow = (entrant: BracketMatch['entrantA'], side: 0 | 1) => {
    const won = Boolean(entrant && match.winnerId === entrant.id);
    const out = Boolean(match.completed && entrant && match.winnerId && !won);
    const score = match.scoreLabel?.includes('–') ? match.scoreLabel.split('–')[side] : '';

    return (
      <div
        title={entrant ? `${entrant.seed}. ${entrant.name} (${entrant.rating})` : 'TBD'}
        className={`flex-1 min-h-0 flex items-center justify-between gap-1 ${rowClasses} ${
          entrant?.isUser ? 'bg-[#F05A1A] text-white' : ''
        } ${out ? 'opacity-45' : ''}`}
      >
        {entrant ? (
          <span className={`truncate ${won || entrant.isUser ? 'font-black' : 'font-semibold'}`}>
            {showSeed ? `${entrant.seed}. ` : ''}
            {compactEntrantName(entrant.name, entrant.isUser, density)}
          </span>
        ) : (
          <span className="opacity-50">TBD</span>
        )}
        <span className="flex items-center gap-0.5 shrink-0 font-num font-bold">
          {showRating && entrant && !match.completed && formatNumber(entrant.rating)}
          {won && <Crown className={crownSize} fill="currentColor" />}
          {match.completed && score}
        </span>
      </div>
    );
  };

  const maxCardHeight =
    density === 'nano'
      ? 'max-h-[24px] sm:max-h-[28px]'
      : density === 'micro'
      ? 'max-h-[34px] sm:max-h-[42px]'
      : density === 'compact'
      ? 'max-h-[46px] sm:max-h-[54px]'
      : 'max-h-[58px] sm:max-h-[68px]';

  return (
    <div
      className={`w-full h-full ${maxCardHeight} rounded-[6px] sm:rounded-[8px] overflow-hidden bg-[#F4EAD5] text-[#2A1308] divide-y divide-[#2A1308]/15 flex flex-col justify-center ${
        active
          ? 'ring-2 ring-[#F05A1A] shadow-[0_3px_10px_rgba(0,0,0,0.45)]'
          : isFinal
          ? 'ring-2 ring-[#FFD23F] shadow-[0_4px_12px_rgba(0,0,0,0.45)]'
          : 'shadow-[0_2px_0_rgba(0,0,0,0.32)]'
      }`}
      style={{ textShadow: 'none' }}
    >
      {renderRow(match.entrantA, 0)}
      {renderRow(match.entrantB, 1)}
    </div>
  );
};