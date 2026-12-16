import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Crown, Lock, Play, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  TOURNAMENTS,
  getRoundLabel,
  getTournamentById,
  getUserCurrentMatch,
  getUserCurrentOpponent,
  type BotStyle,
  type BracketMatch,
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
  const [roundIdx, setRoundIdx] = useState<number>(bracket?.currentRoundIndex ?? 0);

  useEffect(() => {
    if (bracket) {
      setRoundIdx(Math.min(bracket.currentRoundIndex, Math.max(0, bracket.rounds.length - 1)));
    }
  }, [bracket?.tournamentId, bracket?.currentRoundIndex, bracket?.rounds.length]);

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

  const safeRoundIdx = bracket
    ? Math.max(0, Math.min(roundIdx, bracket.rounds.length - 1))
    : 0;
  const activeRoundMatches = bracket ? bracket.rounds[safeRoundIdx] ?? [] : [];
  const isCurrentRound =
    Boolean(bracket) && bracket!.status === 'active' && bracket!.currentRoundIndex === safeRoundIdx;
  const activeRoundRaceTo = activeRoundMatches[0]?.raceTo ?? 1;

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
            <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
              {/* Compact Match Status Bar */}
              <div className="shrink-0 rounded-[16px] bg-white border border-[#E2E2E7] px-2.5 py-1.5 text-[#111111] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TournamentTrophySvg
                    motif={activeTourn.theme.trophyPalette.motif}
                    primary={activeTourn.theme.trophyPalette.primary}
                    secondary={activeTourn.theme.trophyPalette.secondary}
                    size={36}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#15803D] truncate">
                      {activeTourn.name} · {formatDollar(activeTourn.winnerPrize)}
                    </div>
                    <div className="text-[13px] sm:text-[15px] font-black italic uppercase truncate leading-tight">
                      {bracket.status === 'active' && userMatch
                        ? opponent
                          ? `You vs ${opponent.name}`
                          : 'Match ready'
                        : bracket.lastSummaryMessage ??
                          (bracket.status === 'champion' ? 'Champion!' : 'Knocked out')}
                    </div>
                    {userMatch && (
                      <div className="text-[10px] text-[#6E6E74] truncate hidden sm:block">
                        {gameLabel(userMatch.gameType)}
                        {userMatch.raceTo > 1 ? ` · Bo${userMatch.raceTo * 2 - 1}` : ''}
                        {opponent ? ` · ${styleLabel(opponent.style)} (${formatNumber(opponent.rating)})` : ''}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {bracket.status === 'active' ? (
                    <>
                      <ArcadeButton tone="plain" onClick={() => setConfirmAbandonOpen(true)}>
                        Quit
                      </ArcadeButton>
                      <ArcadeButton onClick={() => startTournamentMatch()}>
                        <Play className="w-3.5 h-3.5" fill="currentColor" /> Break
                      </ArcadeButton>
                    </>
                  ) : (
                    <>
                      <ArcadeButton
                        tone="plain"
                        onClick={() => {
                          prog.dismissFinishedTournamentBracket();
                          setTab('circuit');
                        }}
                      >
                        New
                      </ArcadeButton>
                      {bracket.status === 'champion' && (
                        <ArcadeButton tone="gold" onClick={() => setTab('cabinet')}>
                          <Trophy className="w-3.5 h-3.5" /> Trophies
                        </ArcadeButton>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Felt Bracket Arena: Round Switcher + Paged Match Cards (Zero Scroll) */}
              <div
                className="relative flex-1 min-h-0 rounded-[18px] p-1.5 sm:p-2 overflow-hidden flex flex-col"
                style={{
                  background: `linear-gradient(160deg, ${activeTourn.theme.tableSkin.railWoodLight}, ${activeTourn.theme.tableSkin.railWoodDark})`,
                  border: `2px solid ${activeTourn.theme.tableSkin.railTrim}`,
                }}
              >
                <div
                  className="flex-1 min-h-0 rounded-[12px] p-2 sm:p-2.5 text-white border border-black/40 flex flex-col gap-1.5 overflow-hidden"
                  style={{
                    background: `radial-gradient(ellipse at 50% 30%, ${activeTourn.theme.tableSkin.feltPrimary}, ${activeTourn.theme.tableSkin.feltSecondary})`,
                  }}
                >
                  {/* Round Switcher Header */}
                  <div className="shrink-0 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={safeRoundIdx <= 0}
                      onClick={() => {
                        soundEngine.playUiTap();
                        setRoundIdx((r) => Math.max(0, r - 1));
                      }}
                      aria-label="Previous round"
                      className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-black/45 border border-white/20 flex items-center justify-center text-white transition-opacity ${
                        safeRoundIdx <= 0 ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer hover:bg-black/65'
                      }`}
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <div
                      className={`px-3 py-1.5 rounded-[10px] text-center ${
                        isCurrentRound
                          ? 'bg-[#FFD23F] text-[#2A1308]'
                          : 'bg-black/45 text-white'
                      }`}
                    >
                      <div className="text-[12px] sm:text-[13px] font-black uppercase leading-tight">
                        {getRoundLabel(bracket.totalRounds, safeRoundIdx)}
                      </div>
                      <div className="text-[10px] font-bold opacity-85">
                        {gameLabel(activeRoundMatches[0]?.gameType ?? 'eightBall')}
                        {activeRoundRaceTo > 1 ? ` · Best of ${activeRoundRaceTo * 2 - 1}` : ''}
                        {` · Round ${safeRoundIdx + 1}/${bracket.totalRounds}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={safeRoundIdx >= bracket.rounds.length - 1}
                      onClick={() => {
                        soundEngine.playUiTap();
                        setRoundIdx((r) => Math.min(bracket.rounds.length - 1, r + 1));
                      }}
                      aria-label="Next round"
                      className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-black/45 border border-white/20 flex items-center justify-center text-white transition-opacity ${
                        safeRoundIdx >= bracket.rounds.length - 1
                          ? 'opacity-30 cursor-not-allowed'
                          : 'cursor-pointer hover:bg-black/65'
                      }`}
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Paged Matches in Selected Round */}
                  <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                    <PagedGrid
                      items={activeRoundMatches}
                      getKey={(m) => m.id}
                      resetKey={`${bracket.tournamentId}-${safeRoundIdx}`}
                      minCols={1}
                      maxCols={2}
                      minRows={1}
                      maxRows={4}
                      minItemWidth={210}
                      minItemHeight={58}
                      gap={8}
                      theme="dark"
                      renderItem={(match) => (
                        <BracketMatchCard
                          match={match}
                          active={isCurrentRound && match.isUserMatch && !match.completed}
                        />
                      )}
                    />
                  </div>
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

const BracketMatchCard: React.FC<{ match: BracketMatch; active: boolean }> = ({ match, active }) => {
  const renderRow = (entrant: BracketMatch['entrantA'], side: 0 | 1) => {
    const won = Boolean(entrant && match.winnerId === entrant.id);
    const out = Boolean(match.completed && entrant && match.winnerId && !won);
    const score = match.scoreLabel?.includes('–') ? match.scoreLabel.split('–')[side] : '';

    return (
      <div
        className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-[12px] ${
          entrant?.isUser ? 'bg-[#F05A1A] text-white' : ''
        } ${out ? 'opacity-45' : ''}`}
      >
        {entrant ? (
          <span className={`truncate ${won || entrant.isUser ? 'font-black' : 'font-semibold'}`}>
            {entrant.seed}. {entrant.name}
          </span>
        ) : (
          <span className="opacity-50">TBD</span>
        )}
        <span className="flex items-center gap-1 shrink-0 font-num font-bold">
          {entrant && !match.completed && formatNumber(entrant.rating)}
          {won && <Crown className="w-3 h-3" fill="currentColor" />}
          {match.completed && score}
        </span>
      </div>
    );
  };

  return (
    <div
      className={`w-full h-full rounded-[10px] overflow-hidden bg-[#F4EAD5] text-[#2A1308] divide-y divide-[#2A1308]/15 flex flex-col justify-center ${
        active
          ? 'ring-[3px] ring-[#F05A1A] shadow-[0_6px_14px_rgba(0,0,0,0.4)]'
          : 'shadow-[0_3px_0_rgba(0,0,0,0.35)]'
      }`}
      style={{ textShadow: 'none' }}
    >
      {renderRow(match.entrantA, 0)}
      {renderRow(match.entrantB, 1)}
    </div>
  );
};