import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Coins, Crown, Lock, Play, Trophy } from 'lucide-react';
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
import {
  Chip,
  FullTableCardCanvas,
  Modal,
  NavRail,
  ResponsiveFullTableFrame,
  TABLE_ASPECT,
  TopBar,
  getTableCardGeometry,
  useSwipeGuard,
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
  f === 'eightBall' ? '8-Ball' : f === 'nineBall' ? '9-Ball' : '8 and 9-Ball';

const BALL_COLORS = ['#F7C600', '#1F5FD6', '#E0342B', '#6B2FA0', '#F26B1D', '#12894A', '#8E1F2F', '#111111'];

const Ball: React.FC<{ n: number; size?: number }> = ({ n, size = 28 }) => (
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
      style={{ width: size * 0.55, height: size * 0.55, fontSize: Math.max(10, Math.round(size * 0.38)) }}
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
    go: 'bg-[#F05A1A] hover:bg-[#DF4E12] text-white shadow-[0_4px_0_#9C2E06]',
    gold: 'bg-[#111111] hover:bg-[#222226] text-white shadow-[0_4px_0_#000000]',
    plain: 'bg-white hover:bg-[#F7F7F9] text-[#111111] border border-[#E2E2E7] shadow-[0_3px_0_#D8D8DF]',
  };
  return (
    <button
      type="button"
      onClick={(e) => {
        soundEngine.playUiTap();
        onClick(e);
      }}
      className={`hit-expand min-h-[38px] sm:min-h-[44px] px-4 rounded-[12px] flex items-center justify-center gap-1.5 text-[12px] sm:text-[13px] font-black uppercase cursor-pointer transition-transform active:translate-y-[3px] active:shadow-none ${tones[tone]} ${className}`}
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

  const swipeGuard = useSwipeGuard();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [cardOffsets, setCardOffsets] = useState<number[]>([]);
  const [cardBox, setCardBox] = useState<{ width: number; height: number; vertical: boolean }>({
    width: 460,
    height: 253,
    vertical: false,
  });
  const [scrollerWidth, setScrollerWidth] = useState<number>(640);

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

  const sidePadding = Math.max(12, Math.round(scrollerWidth / 2 - cardBox.width / 2));

  const update3DTransforms = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const scrollerCenter = scrollerRect.left + scrollerRect.width / 2;

    let closestIdx = 0;
    let minAbsDist = Infinity;

    const offsets = cardRefs.current.map((cardEl, idx) => {
      if (!cardEl) return 0;
      const rect = cardEl.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const step = Math.max(rect.width + 12, 1);
      const normalized = (cardCenter - scrollerCenter) / step;

      const absDist = Math.abs(normalized);
      if (absDist < minAbsDist) {
        minAbsDist = absDist;
        closestIdx = idx;
      }
      return normalized;
    });

    setCardOffsets(offsets);
    setSelectedIdx(closestIdx);
  }, []);

  useEffect(() => {
    if (tab !== 'circuit') return;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const measure = () => {
      const rect = scroller.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      setScrollerWidth(rect.width);
      const isPortrait = rect.height > rect.width * 1.02;
      let width: number;
      let height: number;

      if (isPortrait) {
        const maxW = Math.min(rect.width - 32, 330);
        const maxH = Math.min(rect.height * 0.92, 480);
        height = Math.min(maxH, Math.round(maxW * TABLE_ASPECT));
        width = Math.round(height / TABLE_ASPECT);
        if (width > maxW) {
          width = maxW;
          height = Math.round(width * TABLE_ASPECT);
        }
      } else {
        const maxH = Math.min(rect.height * 0.94, 400);
        const maxW = Math.min(rect.width - 40, 720);
        width = Math.min(maxW, Math.round(maxH * TABLE_ASPECT));
        height = Math.round(width / TABLE_ASPECT);
      }

      setCardBox({
        width: Math.max(180, Math.round(width)),
        height: Math.max(150, Math.round(height)),
        vertical: isPortrait,
      });
      window.requestAnimationFrame(update3DTransforms);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [tab, update3DTransforms]);

  const scrollToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(TOURNAMENTS.length - 1, index));
    const cardEl = cardRefs.current[clamped];
    if (cardEl) {
      cardEl.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
    setSelectedIdx(clamped);
  };

  const stepTournament = (dir: -1 | 1) => {
    soundEngine.playUiTap();
    scrollToIndex(selectedIdx + dir);
  };

  const { cornerRadius, feltPadX, feltPadY } = getTableCardGeometry(
    cardBox.width,
    cardBox.height,
    cardBox.vertical
  );

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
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
              className="py-1 sm:py-1.5 px-2.5 sm:px-3 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2.2} />
              <span className="font-num font-bold text-[12px]">{prog.coins.toLocaleString()}</span>
            </Chip>
          }
        />

        <div className="shrink-0 flex justify-center gap-2 pb-0.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setTab(item.id);
              }}
              className={`hit-expand min-h-[34px] px-3.5 rounded-full text-[12px] font-bold uppercase whitespace-nowrap cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[#111111] text-white'
                  : 'bg-white text-[#6E6E74] border border-[#E2E2E7] hover:text-[#111111]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* TABLES — Real Pool Table Skin Cards */}
        {tab === 'circuit' && (
          <>
            <div
              className="relative flex-1 min-h-0 w-full rounded-[22px] bg-gradient-to-b from-white/85 to-[#E6E6EB]/85 border border-[#DFDFE5] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] flex items-center overflow-hidden"
              style={{ perspective: '1100px' }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-44 rounded-full bg-white/80 blur-2xl"
              />

              <div
                ref={scrollerRef}
                onScroll={update3DTransforms}
                {...swipeGuard}
                style={{
                  transformStyle: 'preserve-3d',
                  paddingInline: `${sidePadding}px`,
                }}
                className="w-full h-full flex items-center gap-3 sm:gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar py-1"
              >
                {TOURNAMENTS.map((tourn, idx) => {
                  const unlocked = prog.isTournamentUnlocked(tourn.id);
                  const wins = prog.tournaments.winsByTournamentId[tourn.id] ?? 0;
                  const live = bracket?.status === 'active';
                  const isLiveHere = live && bracket?.tournamentId === tourn.id;
                  const prev = TOURNAMENTS.find((t) => t.index === tourn.index - 1);

                  const offset = cardOffsets[idx] ?? idx;
                  const absOffset = Math.min(Math.abs(offset), 2.5);
                  const isSelected = idx === selectedIdx && absOffset < 0.45;

                  const scale = Math.max(0.84, 1 - absOffset * 0.12);
                  const rotateY = Math.max(-20, Math.min(20, -offset * 14));
                  const translateZ = -absOffset * 80;
                  const translateY = absOffset * 4;
                  const opacity = Math.max(0.72, 1 - absOffset * 0.16);

                  const handleCardClick = () => {
                    soundEngine.playUiTap();
                    if (!isSelected) {
                      scrollToIndex(idx);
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
                      key={tourn.id}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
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
                        width: `${cardBox.width}px`,
                        height: `${cardBox.height}px`,
                        borderRadius: `${cornerRadius}px`,
                        transform: `perspective(1100px) translate3d(0, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                        opacity,
                        zIndex: Math.round(20 - absOffset * 5),
                        boxShadow: isSelected
                          ? '0 0 0 2.5px #F05A1A, 0 20px 38px -10px rgba(0, 0, 0, 0.48)'
                          : '0 12px 24px -8px rgba(0, 0, 0, 0.34)',
                      }}
                      className={`group relative shrink-0 snap-center transition-[box-shadow,transform] duration-200 will-change-transform select-none ${
                        unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                      }`}
                    >
                      {/* Actual Tournament Pool Table Skin */}
                      <FullTableCardCanvas
                        skin={tourn.theme.tableSkin}
                        width={cardBox.width}
                        height={cardBox.height}
                        vertical={cardBox.vertical}
                        dimmed={!unlocked}
                      />

                      {/* Tournament Details Inside Baize Felt (Rails & Pockets Uncovered) */}
                      <div
                        style={{
                          top: `${feltPadY}px`,
                          bottom: `${feltPadY}px`,
                          left: `${feltPadX}px`,
                          right: `${feltPadX}px`,
                        }}
                        className="absolute flex flex-col justify-between p-2 sm:p-3.5 text-white rounded-[8px] overflow-hidden"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/48 via-black/18 to-black/58"
                        />

                        {/* Header row */}
                        <div className="relative z-10 flex items-start gap-2">
                          <Ball n={tourn.index} size={cardBox.vertical ? 28 : 24} />
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[clamp(14px,2.8dvw,19px)] font-black italic uppercase leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] truncate">
                              {tourn.name}
                            </h3>
                            <div className="text-[12px] font-bold text-[#FFD23F] leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] truncate">
                              {tourn.theme.city}
                            </div>
                            <div className="hidden sm:block text-[11px] text-white/85 truncate">
                              {tourn.theme.venueTagline}
                            </div>
                          </div>
                          <TournamentTrophySvg
                            motif={tourn.theme.trophyPalette.motif}
                            primary={tourn.theme.trophyPalette.primary}
                            secondary={tourn.theme.trophyPalette.secondary}
                            size={cardBox.vertical ? 46 : 36}
                            className="shrink-0"
                            locked={!unlocked && wins === 0}
                          />
                        </div>

                        {/* Center prize & rules */}
                        <div className="relative z-10 my-auto text-center px-1">
                          <div className="hidden sm:block text-[11px] font-bold uppercase tracking-wider text-white/85 drop-shadow">
                            Winner takes
                          </div>
                          <div className="font-num font-black text-[clamp(22px,4.5dvw,34px)] leading-none text-[#FFD23F] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                            {tourn.winnerPrize.toLocaleString()}
                          </div>
                          <div className="mt-1 text-[12px] font-bold drop-shadow">
                            {tourn.playerCount} players · {formatLabel(tourn.gameFormat)}
                          </div>
                          <div className="text-[12px] text-white/90 truncate drop-shadow">
                            {tourn.twist.summaryLabel}
                          </div>
                          <div className="hidden sm:block text-[11px] text-white/80 truncate">
                            {tourn.theme.tableSkin.name}
                            {wins > 0 ? `, won ${wins}x` : ''}
                          </div>
                        </div>

                        {/* Bottom action */}
                        <div className="relative z-10">
                          {!unlocked ? (
                            <div className="min-h-[38px] sm:min-h-[42px] rounded-[12px] bg-black/65 border border-white/15 px-3 flex items-center justify-center gap-1.5 text-[12px] font-bold text-center">
                              <Lock className="w-4 h-4 shrink-0 text-amber-300" />
                              <span className="truncate">
                                Win {prev ? prev.name : 'the previous cup'} to unlock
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
                              Finish your draw first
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
                              {prog.coins >= tourn.entryFee ? 'Enter for' : 'You need'}{' '}
                              {tourn.entryFee.toLocaleString()}
                            </ArcadeButton>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Previous tournament"
                disabled={selectedIdx === 0}
                onClick={() => stepTournament(-1)}
                className="hit-expand absolute left-2 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shadow-sm transition-colors disabled:opacity-25 disabled:cursor-default"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={2.4} />
              </button>
              <button
                type="button"
                aria-label="Next tournament"
                disabled={selectedIdx === TOURNAMENTS.length - 1}
                onClick={() => stepTournament(1)}
                className="hit-expand absolute right-2 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shadow-sm transition-colors disabled:opacity-25 disabled:cursor-default"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
              </button>
            </div>

            {/* Position Indicator Dots */}
            <div
              aria-hidden="true"
              className="hidden shrink-0 items-center justify-center gap-1.5 py-0.5 pointer-events-none"
            >
              {TOURNAMENTS.map((tourn, idx) => (
                <span
                  key={tourn.id}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    idx === selectedIdx
                      ? 'w-5 bg-[#111111]/80'
                      : 'w-1.5 bg-[#111111]/25'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* BRACKET */}
        {tab === 'bracket' &&
          (!bracket || !activeTourn ? (
            <div className="flex-1 min-h-0 flex items-center justify-center p-3">
              <div className="w-full max-w-md">
                <ResponsiveFullTableFrame skin={TOURNAMENTS[0].theme.tableSkin}>
                  <div className="h-full flex flex-col items-center justify-center gap-2.5 text-center p-3">
                    <div className="flex gap-1.5">
                      {[1, 2, 3].map((n) => (
                        <Ball key={n} n={n} size={26} />
                      ))}
                    </div>
                    <h2 className="text-[17px] font-black italic uppercase drop-shadow">
                      No game on yet
                    </h2>
                    <ArcadeButton onClick={() => setTab('circuit')}>Pick a table</ArcadeButton>
                  </div>
                </ResponsiveFullTableFrame>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden px-1 pb-2">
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
                      <ArcadeButton onClick={() => startTournamentMatch()} className="flex-1">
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

              <div
                className="relative flex-1 min-h-0 rounded-[20px] p-2 sm:p-2.5 shadow-[0_10px_24px_rgba(17,17,17,0.22)]"
                style={{
                  background: `linear-gradient(160deg, ${activeTourn.theme.tableSkin.railWoodLight}, ${activeTourn.theme.tableSkin.railWoodDark})`,
                  border: `2px solid ${activeTourn.theme.tableSkin.railTrim}`,
                }}
              >
                <div
                  className="h-full rounded-[12px] overflow-auto custom-scroll p-3 text-white border border-black/30"
                  style={{
                    background: `radial-gradient(ellipse at 50% 30%, ${activeTourn.theme.tableSkin.feltPrimary}, ${activeTourn.theme.tableSkin.feltSecondary})`,
                  }}
                >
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
              </div>
            </div>
          ))}

        {/* TROPHIES — Each Trophy Framed Inside Its Tournament's Real Table Skin */}
        {tab === 'cabinet' && (
          <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1 pb-4">
              {TOURNAMENTS.map((tourn) => {
                const trophy = prog.tournaments.trophies.find((t) => t.tournamentId === tourn.id);

                return (
                  <ResponsiveFullTableFrame
                    key={tourn.id}
                    skin={tourn.theme.tableSkin}
                    dimmed={!trophy}
                  >
                    <div className="h-full flex flex-col items-center justify-center text-center gap-0.5 p-2">
                      <TournamentTrophySvg
                        motif={tourn.theme.trophyPalette.motif}
                        primary={tourn.theme.trophyPalette.primary}
                        secondary={tourn.theme.trophyPalette.secondary}
                        size={60}
                        locked={!trophy}
                      />
                      <div className="text-[14px] font-black italic uppercase leading-tight drop-shadow">
                        {tourn.theme.trophyName}
                      </div>
                      <div className="text-[12px] font-bold text-[#FFD23F] leading-tight drop-shadow">
                        {tourn.name}, {tourn.theme.city}
                      </div>
                      <div className="text-[11px] sm:text-[12px] text-white/90 leading-tight drop-shadow">
                        {trophy
                          ? `Won ${trophy.winsCount}x · ${new Date(trophy.earnedAt).toLocaleDateString()}`
                          : prog.isTournamentUnlocked(tourn.id)
                          ? `Prize: ${tourn.winnerPrize.toLocaleString()} coins`
                          : 'Locked'}
                      </div>
                    </div>
                  </ResponsiveFullTableFrame>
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
          <div className="p-1 pb-2">
            <ResponsiveFullTableFrame skin={confirmTourn.theme.tableSkin}>
              <div className="h-full flex flex-col items-center justify-center text-center p-2.5 space-y-1">
                <div className="text-[12px] font-bold leading-tight drop-shadow">
                  {confirmTourn.playerCount} players · {formatLabel(confirmTourn.gameFormat)} ·{' '}
                  {confirmTourn.twist.summaryLabel}
                </div>
                <div className="font-num font-black text-[28px] leading-none text-[#FFD23F] drop-shadow">
                  {confirmTourn.winnerPrize.toLocaleString()}
                </div>
                <div className="text-[12px] font-bold drop-shadow">
                  Entry {confirmTourn.entryFee.toLocaleString()} coins
                </div>
                <div className="text-[11px] sm:text-[12px] text-white/90 leading-tight drop-shadow">
                  {short > 0
                    ? `You are ${short.toLocaleString()} coins short.`
                    : 'Lose or quit a match and the entry fee is gone.'}
                </div>
              </div>
            </ResponsiveFullTableFrame>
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