import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  Clock,
  Coins,
  Crown,
  Lock,
  Play,
  Shield,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  TOURNAMENTS,
  getRoundLabel,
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
import { Button, Card, Chip, Modal, NavRail, TopBar } from './components';
import { TournamentTrophySvg } from './components/TournamentTrophySvg';

type TournamentTab = 'circuit' | 'bracket' | 'cabinet';

function formatStyleLabel(style: BotStyle): string {
  if (style === 'attacker') return 'Attacker';
  if (style === 'defender') return 'Safety Tactician';
  return 'Position Master';
}

function formatGameModeShort(variant: 'eightBall' | 'nineBall'): string {
  return variant === 'nineBall' ? '9-Ball' : '8-Ball';
}

function formatTournamentFormatLabel(fmt: TournamentDef['gameFormat']): string {
  if (fmt === 'eightBall') return '8-Ball';
  if (fmt === 'nineBall') return '9-Ball';
  return '8B / 9B Alternating';
}

export const TournamentsScreen: React.FC = () => {
  const { navigate, startTournamentMatch, startPractice, openTour } = useGameStore();
  const prog = useProgressionStore();
  const activeBracket = prog.tournaments.activeBracket;
  const activeTourn = activeBracket ? getTournamentById(activeBracket.tournamentId) ?? null : null;

  const [tab, setTab] = useState<TournamentTab>(() =>
    activeBracket ? 'bracket' : 'circuit'
  );
  const [confirmTourn, setConfirmTourn] = useState<TournamentDef | null>(null);
  const [confirmAbandonOpen, setConfirmAbandonOpen] = useState(false);

  const earnedCount = prog.tournaments.trophies.length;
  const unlockedCount = prog.tournaments.unlockedIds.length;

  const currentUserMatch = useMemo(
    () => (activeBracket ? getUserCurrentMatch(activeBracket) : null),
    [activeBracket]
  );
  const currentOpponent = useMemo(
    () => (activeBracket ? getUserCurrentOpponent(activeBracket) : null),
    [activeBracket]
  );

  const handleEnterConfirm = () => {
    if (!confirmTourn) return;
    soundEngine.playUiTap();
    const res = prog.enterTournament(confirmTourn.id);
    if (!res.ok) return;
    setConfirmTourn(null);
    setTab('bracket');
  };

  const handlePlayNextRound = () => {
    soundEngine.playUiTap();
    startTournamentMatch();
  };

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 overflow-hidden">
        <TopBar
          title="Tournaments"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Chip
                variant="neutral"
                className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]"
              >
                <Trophy className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">
                  {unlockedCount}/{TOURNAMENTS.length}
                </span>
              </Chip>

              <Chip
                variant="neutral"
                className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]"
              >
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
              </Chip>
            </div>
          }
        />

        {/* Dedicated Tab Switcher Bar */}
        <div className="shrink-0 flex items-center justify-center gap-2">
          <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-white border border-[#ECECEE] shadow-soft">
            {(
              [
                { id: 'circuit', label: 'Circuit' },
                { id: 'bracket', label: activeBracket ? 'Live Draw' : 'Bracket' },
                { id: 'cabinet', label: `Trophies (${earnedCount}/${TOURNAMENTS.length})` },
              ] as Array<{ id: TournamentTab; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  setTab(item.id);
                }}
                className={`hit-expand min-h-[32px] px-2.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#111111] text-white'
                    : 'text-[#8A8A8E] hover:text-[#111111]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* CIRCUIT VIEW */}
        {tab === 'circuit' && (
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            {activeBracket && activeTourn && (
              <div
                className="shrink-0 rounded-[18px] px-3.5 py-2.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-soft"
                style={{ background: activeTourn.theme.arenaBackground }}
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <TournamentTrophySvg
                    motif={activeTourn.theme.trophyPalette.motif}
                    primary={activeTourn.theme.trophyPalette.primary}
                    secondary={activeTourn.theme.trophyPalette.secondary}
                    size={38}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] text-white/80 font-semibold truncate">
                      {activeBracket.status === 'active'
                        ? `Active Draw · ${getRoundLabel(
                            activeBracket.totalRounds,
                            activeBracket.currentRoundIndex
                          )}`
                        : activeBracket.status === 'champion'
                        ? 'Champion Run Complete'
                        : 'Bracket Ended'}
                    </div>
                    <div className="text-[14px] font-bold truncate">
                      {activeTourn.name}
                      {currentOpponent ? ` · Next vs ${currentOpponent.name}` : ''}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setTab('bracket');
                    }}
                    className="min-h-[44px] text-[12px] bg-white text-[#111111]"
                  >
                    Open Bracket
                  </Button>
                  {activeBracket.status === 'active' && (
                    <Button
                      variant="primary"
                      icon={<Play className="w-3.5 h-3.5" strokeWidth={2} />}
                      onClick={handlePlayNextRound}
                      className="min-h-[44px] text-[12px]"
                    >
                      Play Round
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-hidden">
              <div className="h-full w-full flex items-stretch gap-2.5 overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar py-0.5 pb-2">
                {TOURNAMENTS.map((tourn) => {
                  const unlocked = prog.isTournamentUnlocked(tourn.id);
                  const wins = prog.tournaments.winsByTournamentId[tourn.id] ?? 0;
                  const canAfford = prog.coins >= tourn.entryFee;
                  const hasActiveThis =
                    activeBracket?.tournamentId === tourn.id && activeBracket.status === 'active';
                  const otherBracketActive =
                    Boolean(activeBracket) &&
                    activeBracket?.status === 'active' &&
                    activeBracket.tournamentId !== tourn.id;
                  const prevTourn =
                    tourn.index > 1
                      ? TOURNAMENTS.find((t) => t.index === tourn.index - 1)
                      : null;

                  return (
                    <Card
                      key={tourn.id}
                      padding="sm"
                      className={`snap-center shrink-0 w-[clamp(252px,82dvw,330px)] h-full max-h-[420px] flex flex-col justify-between gap-2.5 h-short:gap-1.5 h-short:p-2 ${
                        unlocked ? '' : 'opacity-80'
                      }`}
                    >
                      <div className="space-y-2 h-short:space-y-1">
                        {/* City venue banner with table swatch + trophy preview */}
                        <div
                          className="relative rounded-[14px] p-3 h-short:p-2 text-white overflow-hidden flex items-center justify-between gap-2 h-short:gap-1.5"
                          style={{ background: tourn.theme.arenaBackground }}
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="text-[12px] h-short:text-[10px] font-semibold uppercase tracking-wider text-white/80">
                              #{tourn.index} · {tourn.theme.city}
                            </div>
                            <h3 className="text-[15px] h-short:text-[13px] font-bold leading-tight truncate">
                              {tourn.name}
                            </h3>
                            <div className="text-[12px] text-white/85 truncate h-short:hidden">
                              {tourn.theme.venueTagline}
                            </div>
                          </div>

                          <div className="shrink-0 flex flex-col items-end gap-1">
                            <TournamentTrophySvg
                              motif={tourn.theme.trophyPalette.motif}
                              primary={tourn.theme.trophyPalette.primary}
                              secondary={tourn.theme.trophyPalette.secondary}
                              size={48}
                              className="h-short:w-8 h-short:h-8"
                              locked={!unlocked && wins === 0}
                            />
                          </div>

                          {!unlocked && (
                            <div className="absolute inset-0 bg-[#111111]/45 flex items-center justify-center">
                              <div className="w-8 h-8 rounded-full bg-white text-[#111111] flex items-center justify-center shadow-soft">
                                <Lock className="w-4 h-4" strokeWidth={2} />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Metadata & Felt swatch */}
                        <div className="space-y-1.5 h-short:space-y-1 px-0.5">
                          <div className="flex items-center justify-between gap-2 text-[12px] h-short:hidden">
                            <span className="inline-flex items-center gap-1.5 text-[#111111] font-medium truncate">
                              <span
                                className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                                style={{ backgroundColor: tourn.theme.tableSkin.feltPrimary }}
                              />
                              <span className="truncate">{tourn.theme.tableSkin.name}</span>
                            </span>
                            {wins > 0 && (
                              <span className="text-[12px] font-semibold font-num text-[#F05A1A] shrink-0">
                                Won ×{wins}
                              </span>
                            )}
                          </div>

                          <div className="text-[12px] h-short:text-[11px] text-[#8A8A8E] font-medium truncate">
                            {tourn.playerCount} Players · {formatTournamentFormatLabel(tourn.gameFormat)} ·{' '}
                            <span className="text-[#111111]">{tourn.twist.summaryLabel}</span>
                          </div>

                          <div className="rounded-[12px] bg-[#F4F4F6] px-2.5 py-2 h-short:px-2 h-short:py-1 flex items-center justify-between text-[12px]">
                            <div>
                                <span className="text-[#8A8A8E] text-[12px] h-short:text-[10px] block leading-none">
                                Entry
                              </span>
                              <span className="font-num font-bold text-[#111111] h-short:text-[11px]">
                                {tourn.entryFee.toLocaleString()}
                              </span>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[#8A8A8E]" strokeWidth={1.75} />
                            <div className="text-right">
                                <span className="text-[#8A8A8E] text-[12px] h-short:text-[10px] block leading-none">
                                Winner Prize
                              </span>
                              <span className="font-num font-bold text-[#F05A1A] h-short:text-[11px]">
                                {tourn.winnerPrize.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {!unlocked ? (
                        <div className="min-h-[44px] rounded-full bg-[#F4F4F6] border border-[#ECECEE] px-3 flex items-center justify-center gap-1.5 text-[12px] font-medium text-[#8A8A8E]">
                          <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          <span className="truncate">
                            Win {prevTourn ? prevTourn.name : 'previous tournament'}
                          </span>
                        </div>
                      ) : hasActiveThis ? (
                        <Button
                          variant="primary"
                          fullWidth
                          icon={<Play className="w-3.5 h-3.5" strokeWidth={2} />}
                          onClick={() => {
                            soundEngine.playUiTap();
                            setTab('bracket');
                          }}
                          className="min-h-[44px] h-short:!min-h-[36px] h-short:!h-[36px] text-[13px]"
                        >
                          Resume Bracket
                        </Button>
                      ) : otherBracketActive ? (
                        <Button
                          variant="secondary"
                          fullWidth
                          onClick={() => {
                            soundEngine.playUiTap();
                            setTab('bracket');
                          }}
                          className="min-h-[44px] text-[12px]"
                        >
                          Finish Active Bracket First
                        </Button>
                      ) : (
                        <Button
                          variant={canAfford ? 'primary' : 'secondary'}
                          fullWidth
                          onClick={() => {
                            soundEngine.playUiTap();
                            setConfirmTourn(tourn);
                          }}
                          className="min-h-[44px] h-short:!min-h-[36px] h-short:!h-[36px] text-[13px]"
                        >
                          {canAfford
                            ? `Enter · ${tourn.entryFee.toLocaleString()}`
                            : `Need ${tourn.entryFee.toLocaleString()} Coins`}
                        </Button>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* BRACKET VIEW */}
        {tab === 'bracket' && (
          <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
            {!activeBracket || !activeTourn ? (
              <Card className="flex-1 flex flex-col items-center justify-center text-center gap-3 p-6">
                <div className="w-12 h-12 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center">
                  <Trophy className="w-6 h-6" strokeWidth={1.75} />
                </div>
                <div className="max-w-md space-y-1">
                  <h2 className="text-[18px] font-bold text-[#111111]">No Active Tournament Draw</h2>
                  <p className="text-[12.5px] text-[#8A8A8E]">
                    Pick any unlocked city tournament in the Circuit tab to generate your single-elimination bracket and compete for its cup.
                  </p>
                </div>
                <Button
                  variant="primary"
                  onClick={() => {
                    soundEngine.playUiTap();
                    setTab('circuit');
                  }}
                >
                  Browse Circuit
                </Button>
              </Card>
            ) : (
              <>
                {/* Top Match Status Strip */}
                <div
                  className="shrink-0 rounded-[18px] px-3.5 py-2.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-soft"
                  style={{ background: activeTourn.theme.arenaBackground }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TournamentTrophySvg
                      motif={activeTourn.theme.trophyPalette.motif}
                      primary={activeTourn.theme.trophyPalette.primary}
                      secondary={activeTourn.theme.trophyPalette.secondary}
                      size={44}
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[12px] uppercase tracking-wider text-white/75 font-semibold truncate">
                        {activeTourn.name} · {activeTourn.theme.city} · Prize{' '}
                        {activeTourn.winnerPrize.toLocaleString()} Coins
                      </div>
                      {activeBracket.status === 'active' && currentMatchSummary(activeBracket, activeTourn) ? (
                        <div className="text-[14px] sm:text-[15px] font-bold truncate">
                          {getRoundLabel(activeBracket.totalRounds, activeBracket.currentRoundIndex)}:{' '}
                          {currentOpponent
                            ? `You vs ${currentOpponent.name} (Rating ${currentOpponent.rating} · ${formatStyleLabel(
                                currentOpponent.style
                              )})`
                            : 'Match Ready'}
                        </div>
                      ) : (
                        <div className="text-[14px] sm:text-[15px] font-bold truncate">
                          {activeBracket.lastSummaryMessage ??
                            (activeBracket.status === 'champion'
                              ? 'Tournament Champion!'
                              : 'Eliminated')}
                        </div>
                      )}
                      <div className="text-[12px] text-white/80 truncate">
                        {currentUserMatch
                          ? `${formatGameModeShort(currentUserMatch.gameType)} · ${
                              currentUserMatch.raceTo > 1
                                ? `Best of ${currentUserMatch.raceTo * 2 - 1} · `
                                : ''
                            }${activeTourn.twist.summaryLabel}`
                          : activeTourn.twist.summaryLabel}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                    {activeBracket.status === 'active' ? (
                      <>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            soundEngine.playUiTap();
                            setConfirmAbandonOpen(true);
                          }}
                          className="min-h-[44px] text-[12px] bg-white/12 text-white border border-white/25 hover:bg-white/20"
                        >
                          Withdraw
                        </Button>
                        <Button
                          variant="primary"
                          icon={<Play className="w-4 h-4" strokeWidth={2} />}
                          onClick={handlePlayNextRound}
                          className="min-h-[44px] text-[13px]"
                        >
                          Play Round {activeBracket.currentRoundIndex + 1}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            soundEngine.playUiTap();
                            prog.dismissFinishedTournamentBracket();
                            setTab('circuit');
                          }}
                          className="min-h-[44px] text-[12px] bg-white text-[#111111]"
                        >
                          New Tournament
                        </Button>
                        {activeBracket.status === 'champion' && (
                          <Button
                            variant="primary"
                            icon={<Trophy className="w-4 h-4" strokeWidth={2} />}
                            onClick={() => {
                              soundEngine.playUiTap();
                              setTab('cabinet');
                            }}
                            className="min-h-[44px] h-short:!min-h-[36px] h-short:!h-[36px] text-[12px]"
                          >
                            Trophy Cabinet
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Horizontal Scrollable Elimination Tree */}
                <Card padding="sm" className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <div className="flex-1 min-h-0 overflow-auto custom-scroll p-1">
                    <div className="flex items-stretch gap-3 min-w-max min-h-full">
                      {activeBracket.rounds.map((roundMatches, rIdx) => {
                        const isCurrent =
                          activeBracket.status === 'active' &&
                          activeBracket.currentRoundIndex === rIdx;
                        const gameLabel = formatGameModeShort(roundMatches[0]?.gameType ?? 'eightBall');
                        const raceLabel =
                          (roundMatches[0]?.raceTo ?? 1) > 1
                            ? ` · Bo${(roundMatches[0]?.raceTo ?? 1) * 2 - 1}`
                            : '';

                        return (
                          <div
                            key={rIdx}
                            className="w-[218px] shrink-0 flex flex-col gap-2"
                          >
                            <div
                              className={`px-2.5 py-1.5 rounded-[10px] text-[12px] font-semibold flex items-center justify-between ${
                                isCurrent
                                  ? 'bg-[#111111] text-white'
                                  : 'bg-[#F4F4F6] text-[#111111]'
                              }`}
                            >
                              <span>{getRoundLabel(activeBracket.totalRounds, rIdx)}</span>
                              <span
                                className={`font-num ${
                                  isCurrent ? 'text-[#F05A1A]' : 'text-[#8A8A8E]'
                                }`}
                              >
                                {gameLabel}
                                {raceLabel}
                              </span>
                            </div>

                            <div className="flex-1 flex flex-col justify-around gap-2">
                              {roundMatches.map((match) => (
                                <BracketMatchCard
                                  key={match.id}
                                  match={match}
                                  isActiveUserMatch={
                                    isCurrent && match.isUserMatch && !match.completed
                                  }
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </Card>
              </>
            )}
          </div>
        )}

        {/* TROPHY CABINET VIEW */}
        {tab === 'cabinet' && (
          <div className="flex-1 min-h-0 overflow-y-auto custom-scroll pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pb-2">
              {TOURNAMENTS.map((tourn) => {
                const trophy = prog.tournaments.trophies.find(
                  (tr) => tr.tournamentId === tourn.id
                );
                const unlocked = prog.isTournamentUnlocked(tourn.id);

                return (
                  <Card
                    key={tourn.id}
                    padding="sm"
                    className={`flex flex-col justify-between gap-2.5 ${
                      trophy ? '' : 'opacity-85'
                    }`}
                  >
                    <div
                      className="rounded-[14px] p-4 flex flex-col items-center justify-center text-center gap-2 relative overflow-hidden"
                      style={{
                        background: trophy
                          ? tourn.theme.arenaBackground
                          : 'linear-gradient(145deg, #ECECEE 0%, #DFDFE4 100%)',
                      }}
                    >
                      <TournamentTrophySvg
                        motif={tourn.theme.trophyPalette.motif}
                        primary={tourn.theme.trophyPalette.primary}
                        secondary={tourn.theme.trophyPalette.secondary}
                        size={86}
                        locked={!trophy}
                      />
                      <div className={trophy ? 'text-white' : 'text-[#52525B]'}>
                        <div className="text-[12px] font-semibold uppercase tracking-wider opacity-80">
                          {tourn.theme.city}
                        </div>
                        <div className="text-[15px] font-bold leading-tight">
                          {tourn.theme.trophyName}
                        </div>
                      </div>
                      {trophy && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-white/15 text-white text-[12px] font-semibold font-num">
                          Won ×{trophy.winsCount}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[12px] px-0.5">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#111111] truncate">{tourn.name}</div>
                        <div className="text-[#8A8A8E] text-[12px]">
                          {trophy
                            ? `Earned ${new Date(trophy.earnedAt).toLocaleDateString()}`
                            : unlocked
                            ? `Prize ${tourn.winnerPrize.toLocaleString()} coins`
                            : 'Tournament locked'}
                        </div>
                      </div>
                      {trophy ? (
                        <Chip variant="accent">
                          <Check className="w-3 h-3" strokeWidth={2.2} />
                          Won
                        </Chip>
                      ) : (
                        <Chip variant="neutral">Empty</Chip>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Entry Fee & Rules Confirmation Modal */}
      <Modal
        open={Boolean(confirmTourn)}
        onClose={() => setConfirmTourn(null)}
        title={confirmTourn?.name ?? 'Tournament Entry'}
        subtitle={
          confirmTourn
            ? `${confirmTourn.theme.city} · #${confirmTourn.index} · ${confirmTourn.theme.tableSkin.name}`
            : undefined
        }
        maxWidthClass="max-w-md landscape:max-w-2xl"
        footer={
          confirmTourn &&
          (prog.coins < confirmTourn.entryFee ? (
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  soundEngine.playUiTap();
                  setConfirmTourn(null);
                  openTour('eightBall');
                }}
              >
                Play Tours
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  soundEngine.playUiTap();
                  setConfirmTourn(null);
                  startPractice('eightBall');
                }}
              >
                Free Practice
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setConfirmTourn(null)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleEnterConfirm}>
                Pay & Draw Bracket
              </Button>
            </div>
          ))
        }
      >
        {confirmTourn && (
          <div className="grid gap-3 landscape:grid-cols-2 landscape:items-start">
            <div className="space-y-3">
              <div
                className="rounded-[14px] p-3 text-white flex items-center gap-3"
                style={{ background: confirmTourn.theme.arenaBackground }}
              >
                <TournamentTrophySvg
                  motif={confirmTourn.theme.trophyPalette.motif}
                  primary={confirmTourn.theme.trophyPalette.primary}
                  secondary={confirmTourn.theme.trophyPalette.secondary}
                  size={48}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[12px] text-white/80 font-medium truncate">
                    {confirmTourn.theme.venueTagline}
                  </div>
                  <div className="text-[13px] font-bold truncate">
                    {confirmTourn.theme.trophyName}
                  </div>
                </div>
              </div>

              <div className="rounded-[14px] bg-[#F4F4F6] p-3 grid grid-cols-2 gap-2.5 text-[12px]">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#8A8A8E] shrink-0" strokeWidth={1.75} />
                  <div>
                    <div className="text-[12px] text-[#8A8A8E]">Draw Size</div>
                    <div className="font-semibold text-[#111111] font-num">
                      {confirmTourn.playerCount} Players
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Swords className="w-4 h-4 text-[#8A8A8E] shrink-0" strokeWidth={1.75} />
                  <div>
                    <div className="text-[12px] text-[#8A8A8E]">Format</div>
                    <div className="font-semibold text-[#111111]">
                      {formatTournamentFormatLabel(confirmTourn.gameFormat)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 col-span-2">
                  <Clock className="w-4 h-4 text-[#F05A1A] shrink-0" strokeWidth={1.75} />
                  <div>
                    <div className="text-[12px] text-[#8A8A8E]">House Rule</div>
                    <div className="font-semibold text-[#111111]">
                      {confirmTourn.twist.summaryLabel}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-[14px] border border-[#ECECEE] p-3 flex items-center justify-between text-[12px]">
                <div>
                  <div className="text-[12px] text-[#8A8A8E]">Entry Fee</div>
                  <div className="text-[18px] font-bold font-num text-[#111111]">
                    {confirmTourn.entryFee.toLocaleString()}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8A8A8E]" strokeWidth={1.75} />
                <div className="text-right">
                  <div className="text-[12px] text-[#8A8A8E]">Champion Prize</div>
                  <div className="text-[18px] font-bold font-num text-[#F05A1A]">
                    +{confirmTourn.winnerPrize.toLocaleString()}
                  </div>
                </div>
              </div>

              {prog.coins < confirmTourn.entryFee ? (
                <div className="rounded-[12px] bg-[#FFF1EA] p-2.5 text-[12px] text-[#111111] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#F05A1A] shrink-0 mt-0.5" strokeWidth={1.8} />
                  <span>
                    You need{' '}
                    <strong className="font-num">
                      {(confirmTourn.entryFee - prog.coins).toLocaleString()}
                    </strong>{' '}
                    more coins. Earn free coins in Tours, Championships, or Free Practice.
                  </span>
                </div>
              ) : (
                <p className="text-[12px] text-[#8A8A8E] text-center">
                  Single elimination: losing a match or quitting mid-match forfeits your entry fee.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Early Withdraw */}
      <Modal
        open={confirmAbandonOpen}
        onClose={() => setConfirmAbandonOpen(false)}
        title="Withdraw from Tournament?"
        maxWidthClass="max-w-sm"
        zLayer="interrupt"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setConfirmAbandonOpen(false)}>
              Keep Playing
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                soundEngine.playUiTap();
                setConfirmAbandonOpen(false);
                prog.abandonActiveTournamentBracket();
              }}
            >
              Withdraw
            </Button>
          </div>
        }
      >
        <div className="text-center space-y-2.5 py-1">
          <div className="w-11 h-11 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center mx-auto">
            <Shield className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <p className="text-[13px] text-[#8A8A8E] leading-snug">
            Withdrawing eliminates your run immediately and forfeits your entry fee.
          </p>
        </div>
      </Modal>
    </div>
  );
};

function currentMatchSummary(bracket: TournamentBracketState, _tourn: TournamentDef): boolean {
  return Boolean(getUserCurrentMatch(bracket));
}

const BracketMatchCard: React.FC<{
  match: BracketMatch;
  isActiveUserMatch: boolean;
}> = ({ match, isActiveUserMatch }) => {
  const renderRow = (entrant: BracketMatch['entrantA'], scoreSide: 'A' | 'B') => {
    const isWinner = Boolean(entrant && match.winnerId === entrant.id);
    const isElim = Boolean(match.completed && entrant && match.winnerId && match.winnerId !== entrant.id);
    const isUser = Boolean(entrant?.isUser);

    return (
      <div
        className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-[12px] ${
          isUser ? 'bg-[#FFF1EA]/70' : ''
        } ${isElim ? 'opacity-45' : ''}`}
      >
        <div className="min-w-0 flex items-center gap-1.5">
          {entrant ? (
            <>
              <span className="text-[12px] font-num text-[#8A8A8E] w-5 shrink-0">
                #{entrant.seed}
              </span>
              <span
                className={`truncate ${
                  isUser
                    ? 'font-bold text-[#F05A1A]'
                    : isWinner
                    ? 'font-semibold text-[#111111]'
                    : 'font-medium text-[#111111]'
                }`}
              >
                {entrant.name}
              </span>
            </>
          ) : (
            <span className="text-[#B5B5BA] italic text-[12px]">TBD</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 font-num text-[12px]">
          {entrant && !match.completed && (
            <span className="text-[#8A8A8E]">{entrant.rating}</span>
          )}
          {isWinner && <Crown className="w-3 h-3 text-[#F05A1A]" strokeWidth={2} />}
          {match.completed && match.scoreLabel && (
            <span className={isWinner ? 'font-bold text-[#111111]' : 'text-[#8A8A8E]'}>
              {match.scoreLabel.includes('–')
                ? scoreSide === 'A'
                  ? match.scoreLabel.split('–')[0]
                  : match.scoreLabel.split('–')[1]
                : ''}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`rounded-[12px] bg-white overflow-hidden border divide-y divide-[#ECECEE] ${
        isActiveUserMatch
          ? 'border-[#F05A1A] ring-2 ring-[#F05A1A]/15'
          : 'border-[#ECECEE]'
      }`}
    >
      {renderRow(match.entrantA, 'A')}
      {renderRow(match.entrantB, 'B')}
    </div>
  );
};
