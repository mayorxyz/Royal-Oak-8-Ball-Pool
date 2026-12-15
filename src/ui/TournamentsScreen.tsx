import React, { useMemo, useState } from 'react';
import { Coins, Crown, Lock, Play, Trophy } from 'lucide-react';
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
import { Chip, Modal, NavRail, TopBar } from './components';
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
  f === 'eightBall' ? '8-Ball' : f === 'nineBall' ? '9-Ball' : '8 and 9-Ball';

const BALL_COLORS = ['#F7C600', '#1F5FD6', '#E0342B', '#6B2FA0', '#F26B1D', '#12894A', '#8E1F2F', '#111111'];

/* ---------- Table building blocks ---------- */

const Ball: React.FC<{ n: number; size?: number }> = ({ n, size = 30 }) => (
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
      style={{ width: size * 0.55, height: size * 0.55, fontSize: size * 0.36 }}
    >
      {n}
    </span>
  </span>
);

const POCKETS = [
  'top-[3px] left-[3px]',
  'top-[1px] left-1/2 -translate-x-1/2',
  'top-[3px] right-[3px]',
  'bottom-[3px] left-[3px]',
  'bottom-[1px] left-1/2 -translate-x-1/2',
  'bottom-[3px] right-[3px]',
];

const PoolTable: React.FC<{
  felt: string;
  dimmed?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ felt, dimmed, className = '', children }) => (
  <div
    className={`relative rounded-[26px] p-[15px] shadow-[0_8px_0_#2A1308,0_14px_22px_rgba(17,17,17,0.22)] ${className}`}
    style={{
      background: 'linear-gradient(160deg, #A8622F 0%, #6E3617 45%, #8A4A22 100%)',
      filter: dimmed ? 'saturate(0.35) brightness(0.82)' : undefined,
    }}
  >
    {/* Rail sights */}
    {['left-[25%]', 'left-[75%]'].map((x) => (
      <React.Fragment key={x}>
        <i className={`absolute top-[5px] ${x} w-[5px] h-[5px] rotate-45 bg-[#F4E3BD]`} />
        <i className={`absolute bottom-[5px] ${x} w-[5px] h-[5px] rotate-45 bg-[#F4E3BD]`} />
      </React.Fragment>
    ))}
    {/* Cushion and felt */}
    <div
      className="relative h-full rounded-[13px] border-[5px] border-black/25 overflow-hidden text-white"
      style={{
        backgroundColor: felt,
        backgroundImage:
          'radial-gradient(ellipse at 50% 30%, rgba(255,255,255,0.18), transparent 60%), linear-gradient(rgba(0,0,0,0.12), rgba(0,0,0,0.38))',
        textShadow: '0 1px 2px rgba(0,0,0,0.65)',
      }}
    >
      {children}
    </div>
    {POCKETS.map((pos) => (
      <span
        key={pos}
        className={`absolute ${pos} w-[21px] h-[21px] rounded-full bg-[#070707] border-2 border-[#C9A15A]`}
      />
    ))}
  </div>
);

const ArcadeButton: React.FC<{
  tone?: 'go' | 'gold' | 'plain';
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}> = ({ tone = 'go', onClick, className = '', children }) => {
  const tones = {
    go: 'bg-[#F05A1A] hover:bg-[#DF4E12] text-white shadow-[0_4px_0_#9C2E06]',
    gold: 'bg-[#111111] hover:bg-[#222226] text-white shadow-[0_4px_0_#000000]',
    plain: 'bg-white hover:bg-[#F7F7F9] text-[#111111] border border-[#E2E2E7] shadow-[0_3px_0_#D8D8DF]',
  };
  return (
    <button
      type="button"
      onClick={() => {
        soundEngine.playUiTap();
        onClick();
      }}
      className={`min-h-[42px] h-short:min-h-[34px] px-4 rounded-[14px] flex items-center justify-center gap-1.5 text-[13px] font-black uppercase cursor-pointer transition-transform active:translate-y-[3px] active:shadow-none ${tones[tone]} ${className}`}
      style={{ textShadow: 'none' }}
    >
      {children}
    </button>
  );
};

/* ---------- Screen ---------- */

export const TournamentsScreen: React.FC = () => {
  const { navigate, startTournamentMatch, startPractice, openTour } = useGameStore();
  const prog = useProgressionStore();
  const bracket = prog.tournaments.activeBracket;
  const activeTourn = bracket ? getTournamentById(bracket.tournamentId) ?? null : null;

  const [tab, setTab] = useState<TournamentTab>(() => (bracket ? 'bracket' : 'circuit'));
  const [confirmTourn, setConfirmTourn] = useState<TournamentDef | null>(null);
  const [confirmAbandonOpen, setConfirmAbandonOpen] = useState(false);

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
    { id: 'cabinet', label: `Trophies ${prog.tournaments.trophies.length}/${TOURNAMENTS.length}` },
  ];

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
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
            <Chip
              variant="neutral"
              className="py-1.5 px-3 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2.2} />
              <span className="font-num font-bold text-[12px]">{prog.coins.toLocaleString()}</span>
            </Chip>
          }
        />

        <div className="shrink-0 flex justify-center gap-2 pb-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setTab(item.id);
              }}
              className={`hit-expand min-h-[32px] px-3.5 rounded-full text-[12px] font-bold uppercase whitespace-nowrap cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[#111111] text-white'
                  : 'bg-white text-[#6E6E74] border border-[#E2E2E7] hover:text-[#111111]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* TABLES */}
        {tab === 'circuit' && (
          <div className="flex-1 min-h-0 flex items-stretch gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar px-1 pt-1 pb-3">
            {TOURNAMENTS.map((tourn) => {
              const unlocked = prog.isTournamentUnlocked(tourn.id);
              const wins = prog.tournaments.winsByTournamentId[tourn.id] ?? 0;
              const live = bracket?.status === 'active';
              const isLiveHere = live && bracket?.tournamentId === tourn.id;
              const prev = TOURNAMENTS.find((t) => t.index === tourn.index - 1);

              return (
                <PoolTable
                  key={tourn.id}
                  felt={tourn.theme.tableSkin.feltPrimary}
                  dimmed={!unlocked}
                  className="snap-center shrink-0 w-[clamp(280px,84dvw,370px)] h-full max-h-[420px]"
                >
                  <div className="h-full flex flex-col justify-between gap-2 h-short:gap-1 p-3 h-short:p-2 overflow-y-auto no-scrollbar">
                    <div className="flex items-start gap-2">
                      <Ball n={tourn.index} />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[18px] h-short:text-[14px] font-black italic uppercase leading-tight">
                          {tourn.name}
                        </h3>
                        <div className="text-[12px] font-bold text-[#FFD23F]">{tourn.theme.city}</div>
                        <div className="text-[11px] text-white/80 truncate h-short:hidden">
                          {tourn.theme.venueTagline}
                        </div>
                      </div>
                      <TournamentTrophySvg
                        motif={tourn.theme.trophyPalette.motif}
                        primary={tourn.theme.trophyPalette.primary}
                        secondary={tourn.theme.trophyPalette.secondary}
                        size={52}
                        className="shrink-0 h-short:w-8 h-short:h-8"
                        locked={!unlocked && wins === 0}
                      />
                    </div>

                    <div className="text-center">
                      <div className="text-[11px] font-bold uppercase h-short:hidden">Winner takes</div>
                      <div className="font-num font-black text-[34px] h-short:text-[22px] leading-none text-[#FFD23F]">
                        {tourn.winnerPrize.toLocaleString()}
                      </div>
                      <div className="mt-1 text-[12px] h-short:text-[11px] font-bold">
                        {tourn.playerCount} players, {formatLabel(tourn.gameFormat)}
                      </div>
                      <div className="text-[12px] h-short:text-[11px] text-white/85">
                        {tourn.twist.summaryLabel}
                      </div>
                      <div className="text-[11px] text-white/75 h-short:hidden">
                        {tourn.theme.tableSkin.name}
                        {wins > 0 ? `, won ${wins}x` : ''}
                      </div>
                    </div>

                    {!unlocked ? (
                      <div className="min-h-[42px] h-short:min-h-[34px] rounded-[14px] bg-black/55 px-3 flex items-center justify-center gap-1.5 text-[12px] font-bold text-center">
                        <Lock className="w-4 h-4 shrink-0" />
                        Win {prev ? prev.name : 'the previous cup'} to unlock
                      </div>
                    ) : isLiveHere ? (
                      <ArcadeButton tone="gold" onClick={() => setTab('bracket')}>
                        <Play className="w-4 h-4" fill="currentColor" /> Resume
                      </ArcadeButton>
                    ) : live ? (
                      <ArcadeButton tone="plain" onClick={() => setTab('bracket')}>
                        Finish your draw first
                      </ArcadeButton>
                    ) : (
                      <ArcadeButton
                        tone={prog.coins >= tourn.entryFee ? 'go' : 'plain'}
                        onClick={() => setConfirmTourn(tourn)}
                      >
                        {prog.coins >= tourn.entryFee ? 'Enter for' : 'You need'}{' '}
                        {tourn.entryFee.toLocaleString()}
                      </ArcadeButton>
                    )}
                  </div>
                </PoolTable>
              );
            })}
          </div>
        )}

        {/* BRACKET */}
        {tab === 'bracket' &&
          (!bracket || !activeTourn ? (
            <div className="flex-1 min-h-0 flex items-center justify-center p-3">
              <PoolTable felt="#12704A" className="w-full max-w-md h-[240px] max-h-full">
                <div className="h-full flex flex-col items-center justify-center gap-3 text-center p-4">
                  <div className="flex gap-1">
                    {[1, 2, 3].map((n) => (
                      <Ball key={n} n={n} />
                    ))}
                  </div>
                  <h2 className="text-[18px] font-black italic uppercase">No game on yet</h2>
                  <ArcadeButton onClick={() => setTab('circuit')}>Pick a table</ArcadeButton>
                </div>
              </PoolTable>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden px-1 pb-2">
              <div className="shrink-0 rounded-[18px] bg-white border border-[#E2E2E7] px-3 py-2 text-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <TournamentTrophySvg
                    motif={activeTourn.theme.trophyPalette.motif}
                    primary={activeTourn.theme.trophyPalette.primary}
                    secondary={activeTourn.theme.trophyPalette.secondary}
                    size={44}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] font-bold text-[#F05A1A] truncate">
                      {activeTourn.name}, {activeTourn.winnerPrize.toLocaleString()} coins
                    </div>
                    <div className="text-[15px] font-black italic uppercase truncate">
                      {bracket.status === 'active' && userMatch
                        ? opponent
                          ? `You vs ${opponent.name}`
                          : 'Match ready'
                        : bracket.lastSummaryMessage ??
                          (bracket.status === 'champion' ? 'Champion!' : 'Knocked out')}
                    </div>
                    {userMatch && (
                      <div className="text-[12px] text-[#6E6E74] truncate">
                        {gameLabel(userMatch.gameType)}
                        {userMatch.raceTo > 1 ? `, best of ${userMatch.raceTo * 2 - 1}` : ''}
                        {opponent ? `, ${styleLabel(opponent.style)} rated ${opponent.rating}` : ''}
                        {`, ${activeTourn.twist.summaryLabel}`}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pb-1">
                  {bracket.status === 'active' ? (
                    <>
                      <ArcadeButton tone="plain" onClick={() => setConfirmAbandonOpen(true)}>
                        Quit
                      </ArcadeButton>
                      <ArcadeButton onClick={startTournamentMatch} className="flex-1">
                        <Play className="w-4 h-4" fill="currentColor" /> Break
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
                        New game
                      </ArcadeButton>
                      {bracket.status === 'champion' && (
                        <ArcadeButton tone="gold" onClick={() => setTab('cabinet')}>
                          <Trophy className="w-4 h-4" /> Trophies
                        </ArcadeButton>
                      )}
                    </>
                  )}
                </div>
              </div>

              <PoolTable felt={activeTourn.theme.tableSkin.feltPrimary} className="flex-1 min-h-0">
                <div className="h-full overflow-auto custom-scroll p-3">
                  <div className="flex items-stretch gap-3 min-w-max min-h-full">
                    {bracket.rounds.map((matches, rIdx) => {
                      const isCurrent =
                        bracket.status === 'active' && bracket.currentRoundIndex === rIdx;
                      const raceTo = matches[0]?.raceTo ?? 1;

                      return (
                        <div key={rIdx} className="w-[200px] shrink-0 flex flex-col gap-2">
                          <div
                            className={`text-center rounded-[10px] px-2 py-1 text-[12px] font-black uppercase ${
                              isCurrent ? 'bg-[#FFD23F] text-[#2A1308]' : 'bg-black/35'
                            }`}
                            style={{ textShadow: 'none' }}
                          >
                            {getRoundLabel(bracket.totalRounds, rIdx)}
                            <span className="block text-[10px] font-bold">
                              {gameLabel(matches[0]?.gameType ?? 'eightBall')}
                              {raceTo > 1 ? `, best of ${raceTo * 2 - 1}` : ''}
                            </span>
                          </div>
                          <div className="flex-1 flex flex-col justify-around gap-2">
                            {matches.map((match) => (
                              <BracketMatchCard
                                key={match.id}
                                match={match}
                                active={isCurrent && match.isUserMatch && !match.completed}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </PoolTable>
            </div>
          ))}

        {/* TROPHIES */}
        {tab === 'cabinet' && (
          <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-1 pb-4">
              {TOURNAMENTS.map((tourn) => {
                const trophy = prog.tournaments.trophies.find((t) => t.tournamentId === tourn.id);

                return (
                  <PoolTable
                    key={tourn.id}
                    felt={tourn.theme.tableSkin.feltPrimary}
                    dimmed={!trophy}
                    className="min-h-[210px]"
                  >
                    <div className="h-full flex flex-col items-center justify-center text-center gap-1 p-3">
                      <TournamentTrophySvg
                        motif={tourn.theme.trophyPalette.motif}
                        primary={tourn.theme.trophyPalette.primary}
                        secondary={tourn.theme.trophyPalette.secondary}
                        size={78}
                        locked={!trophy}
                      />
                      <div className="text-[15px] font-black italic uppercase leading-tight">
                        {tourn.theme.trophyName}
                      </div>
                      <div className="text-[12px] font-bold text-[#FFD23F]">
                        {tourn.name}, {tourn.theme.city}
                      </div>
                      <div className="text-[12px]">
                        {trophy
                          ? `Won ${trophy.winsCount}x, ${new Date(trophy.earnedAt).toLocaleDateString()}`
                          : prog.isTournamentUnlocked(tourn.id)
                          ? `Up for grabs: ${tourn.winnerPrize.toLocaleString()} coins`
                          : 'Locked'}
                      </div>
                    </div>
                  </PoolTable>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Entry modal */}
      <Modal
        open={Boolean(confirmTourn)}
        onClose={() => setConfirmTourn(null)}
        title={confirmTourn?.name ?? 'Tournament'}
        subtitle={confirmTourn?.theme.city}
        maxWidthClass="max-w-md"
        footer={
          confirmTourn &&
          (short > 0 ? (
            <div className="grid grid-cols-2 gap-2 pb-1">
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
            <div className="grid grid-cols-2 gap-2 pb-1">
              <ArcadeButton tone="plain" onClick={() => setConfirmTourn(null)}>
                Back
              </ArcadeButton>
              <ArcadeButton onClick={enterTournament}>Pay and play</ArcadeButton>
            </div>
          ))
        }
      >
        {confirmTourn && (
          <div className="p-1 pb-3">
            <PoolTable felt={confirmTourn.theme.tableSkin.feltPrimary}>
              <div className="p-3 text-center space-y-1">
                <div className="text-[13px] font-bold">
                  {confirmTourn.playerCount} players, {formatLabel(confirmTourn.gameFormat)},{' '}
                  {confirmTourn.twist.summaryLabel}
                </div>
                <div className="font-num font-black text-[30px] leading-none text-[#FFD23F]">
                  {confirmTourn.winnerPrize.toLocaleString()}
                </div>
                <div className="text-[12px]">Entry {confirmTourn.entryFee.toLocaleString()} coins</div>
                <div className="text-[12px] text-white/85">
                  {short > 0
                    ? `You are ${short.toLocaleString()} coins short.`
                    : 'Lose or quit a match and the entry fee is gone.'}
                </div>
              </div>
            </PoolTable>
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
          <div className="grid grid-cols-2 gap-2 pb-1">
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
        <p className="text-center text-[13px] py-2">Your run ends and you lose the entry fee.</p>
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
        className={`px-2 py-1.5 flex items-center justify-between gap-2 text-[12px] ${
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
          {entrant && !match.completed && entrant.rating}
          {won && <Crown className="w-3 h-3" fill="currentColor" />}
          {match.completed && score}
        </span>
      </div>
    );
  };

  return (
    <div
      className={`rounded-[10px] overflow-hidden bg-[#F4EAD5] text-[#2A1308] divide-y divide-[#2A1308]/15 ${
        active ? 'ring-4 ring-[#F05A1A]' : 'shadow-[0_3px_0_rgba(0,0,0,0.35)]'
      }`}
      style={{ textShadow: 'none' }}
    >
      {renderRow(match.entrantA, 0)}
      {renderRow(match.entrantB, 1)}
    </div>
  );
};