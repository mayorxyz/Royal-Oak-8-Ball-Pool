import { create } from 'zustand';
import { getGameMode, getPoolMode } from '../modes';
import { generateChallenge } from '../modes/challenges';
import { getChampionshipById, getChampionships } from '../modes/championships';
import { getEffectiveEventBotName, getEffectiveEventTier, getLiveEventById } from '../modes/events';
import { MODES_CONFIG } from '../modes/modesConfig';
import {
  type BotStyle,
  type TournamentId,
  type TournamentTrophyRecord,
  getRoundLabel,
  getTournamentById,
  getUserCurrentMatch,
  getUserCurrentOpponent,
} from '../modes/tournaments';
import { BotTier, PlayKind, PlayerGroup, PoolVariant, TourId } from '../modes/types';
import { useProgressionStore } from './useProgressionStore';

export type ScreenId =
  | 'splash'
  | 'menu'
  | 'mode_select'
  | 'tours'
  | 'championships'
  | 'tournaments'
  | 'tournament_trophy'
  | 'challenges'
  | 'events'
  | 'clubs'
  | 'lucky_spin'
  | 'inventory'
  | 'loading'
  | 'game'
  | 'shop'
  | 'stats'
  | 'settings'
  | 'results'
  | 'wallet'
  | 'simulator';

export type TurnPhase =
  | 'aiming'
  | 'shooting'
  | 'bot_thinking'
  | 'ball_in_hand'
  | 'push_out_decision'
  | 'match_over';

export interface MatchResultSummary {
  won: boolean;
  title: string;
  subtitle: string;
  stars: number;
  coinsEarned: number;
  baseCoins: number;
  bonusCoins: number;
  prizeCoins: number;
  entryFeePaid: number;
  floorTopUpCoins: number;
  achievementCoins: number;
  newlyUnlockedAchievements: string[];
  isTour: boolean;
  tourId: TourId;
  stageId: string | null;
  playKind: PlayKind;
  poolVariant: PoolVariant;
  botDifficulty: BotTier;
  shotsTaken: number;
  championshipId?: string | null;
  championshipName?: string;
  championshipStarsAdded?: number;
  championshipStarsAfter?: number;
  championshipStarsTarget?: number;
  unlockedChampionshipName?: string | null;
  antiFarmCapped?: boolean;
  challengeLevel?: number;
  challengeTitle?: string;
  nextChallengeLevel?: number;
  eventId?: string | null;
  eventTitle?: string;
  eventPointsEarned?: number;
  eventTotalPoints?: number;
  eventWonCup?: boolean;
  clubName?: string;
  clubXpAdded?: number;
  tournamentId?: TournamentId | null;
  tournamentName?: string;
  tournamentRoundLabel?: string;
  tournamentBracketStatus?: 'active' | 'eliminated' | 'champion' | null;
  tournamentWonCup?: boolean;
  tournamentTrophy?: TournamentTrophyRecord | null;
  unlockedNextTournamentName?: string | null;
}

export interface RecentMatchItem {
  id: string;
  title: string;
  subtitle: string;
  won: boolean;
  coins: number;
  shots: number;
}

export interface GameSessionState {
  screen: ScreenId;
  history: ScreenId[];
  paused: boolean;
  exitConfirmOpen: boolean;
  matchKey: number;
  selectedMapTourId: TourId;
  playKind: PlayKind;
  poolVariant: PoolVariant;
  tourId: TourId;
  botDifficulty: BotTier;
  botName: string;
  activeStageId: string | null;
  activeChampionshipId: string | null;
  activeChallengeLevel: number;
  activeEventId: string | null;
  activeClubName: string | null;
  activeTournamentId: TournamentId | null;
  activeTournamentRoundIndex: number;
  activeTournamentTotalRounds: number;
  activeTournamentBotStyle: BotStyle;
  activeTournamentBotRating: number;
  activeTournamentHideCuePath: boolean;
  activeTournamentGuideDisabled: boolean;
  activeTournamentGuideMultiplier: number;
  activeEntryFee: number;
  playerNames: [string, string];
  currentPlayer: 0 | 1;
  playerGroups: [PlayerGroup, PlayerGroup];
  isBreak: boolean;
  turnPhase: TurnPhase;
  shotsTaken: number;
  userPocketedCount: number;
  currentStreak: number;
  maxStreak: number;
  pocketedIds: number[];
  statusMessage: string;
  foulMessage: string | null;
  kitchenOnly: boolean;
  spinX: number;
  spinY: number;
  power: number;
  rackScore: [number, number];
  raceTo: number;
  orderedIndex: number;
  foulsCommitted: number;
  consecutiveFouls: [number, number];
  shotTimeLimitSec: number;
  shotTimerRemainingSec: number;
  calledPocketId: number | null;
  pushOutAvailable: boolean;
  isPushOutShot: boolean;
  pushOutRespondPending: boolean;
  resultSummary: MatchResultSummary | null;
  recentMatches: RecentMatchItem[];

  navigate: (screen: ScreenId) => void;
  openTour: (tourId: TourId) => void;
  setSelectedMapTourId: (tourId: TourId) => void;
  goBack: () => void;
  setPaused: (paused: boolean) => void;
  setExitConfirmOpen: (open: boolean) => void;
  startVsBot: (difficulty: BotTier, variant?: PoolVariant) => boolean;
  startLocal2P: (variant?: PoolVariant) => void;
  startPractice: (variant?: PoolVariant) => void;
  startTourStage: (tourId: TourId, stageId: string) => void;
  startChampionship: (champId: string) => void;
  startChallenge: (level: number) => void;
  startEventMatch: (eventId: string) => void;
  startClubMatch: () => void;
  startTournamentMatch: () => boolean;
  restartCurrentMatch: () => boolean;
  setTurnPhase: (phase: TurnPhase) => void;
  setSpin: (x: number, y: number) => void;
  setPower: (p: number) => void;
  setOrderedIndex: (idx: number) => void;
  setShotTimerRemainingSec: (sec: number) => void;
  setCalledPocketId: (pocketId: number | null) => void;
  togglePushOutShot: () => void;
  resolvePushOutDecision: (acceptTable: boolean) => void;
  advanceBossRack: (rackWinner: 0 | 1, nextBreaker: 0 | 1, statusMessage: string) => void;
  syncAfterShot: (payload: {
    currentPlayer: 0 | 1;
    playerGroups: [PlayerGroup, PlayerGroup];
    isBreak: boolean;
    turnPhase: TurnPhase;
    shotsTaken: number;
    userPocketedCount: number;
    currentStreak: number;
    maxStreak: number;
    pocketedIds: number[];
    statusMessage: string;
    foulMessage: string | null;
    kitchenOnly: boolean;
    orderedIndex?: number;
    foulsCommitted?: number;
    consecutiveFouls?: [number, number];
    shotTimerRemainingSec?: number;
    calledPocketId?: number | null;
    pushOutAvailable?: boolean;
    isPushOutShot?: boolean;
    pushOutRespondPending?: boolean;
  }) => void;
  setMatchResult: (summary: MatchResultSummary) => void;
}

const BOT_NAMES: Record<BotTier, string> = {
  easy: 'Sam (Easy)',
  medium: 'Marcus (Medium)',
  hard: 'Viktor (Hard)',
  pro: 'Sterling (Pro)',
};

function determineInitialBreaker(tourId: TourId, stageNum: number, isBoss: boolean): 0 | 1 {
  const mode = getGameMode(tourId);
  const st = mode.getStage(String(stageNum));
  if (!st) return 0;
  if (st.breakOwner === 'bot_on_boss' && isBoss) return 1;
  return 0;
}

export const useGameStore = create<GameSessionState>((set, get) => ({
  screen: 'splash',
  history: [],
  paused: false,
  exitConfirmOpen: false,
  matchKey: 1,
  selectedMapTourId: 'eightBall',
  playKind: 'vs_bot',
  poolVariant: 'eightBall',
  tourId: 'eightBall',
  botDifficulty: 'medium',
  botName: 'Marcus (Medium)',
  activeStageId: null,
  activeChampionshipId: null,
  activeChallengeLevel: 1,
  activeEventId: null,
  activeClubName: null,
  activeTournamentId: null,
  activeTournamentRoundIndex: 0,
  activeTournamentTotalRounds: 2,
  activeTournamentBotStyle: 'position',
  activeTournamentBotRating: 75,
  activeTournamentHideCuePath: false,
  activeTournamentGuideDisabled: false,
  activeTournamentGuideMultiplier: 1,
  activeEntryFee: 0,
  playerNames: ['You', 'Marcus'],
  currentPlayer: 0,
  playerGroups: [null, null],
  isBreak: true,
  turnPhase: 'aiming',
  shotsTaken: 0,
  userPocketedCount: 0,
  currentStreak: 0,
  maxStreak: 0,
  pocketedIds: [],
  statusMessage: 'Break Shot — Drag table to aim, pull slider to shoot',
  foulMessage: null,
  kitchenOnly: false,
  spinX: 0,
  spinY: 0,
  power: 0,
  rackScore: [0, 0],
  raceTo: 1,
  orderedIndex: 0,
  foulsCommitted: 0,
  consecutiveFouls: [0, 0],
  shotTimeLimitSec: 35,
  shotTimerRemainingSec: 35,
  calledPocketId: null,
  pushOutAvailable: false,
  isPushOutShot: false,
  pushOutRespondPending: false,
  resultSummary: null,
  recentMatches: [],

  navigate: (screen) =>
    set((s) => {
      if (s.screen === screen) return s;
      const shouldPushHistory = s.screen !== 'splash' && s.screen !== 'loading';
      const nextHistory =
        screen === 'menu'
          ? []
          : shouldPushHistory
          ? [...s.history.filter((h) => h !== screen), s.screen].slice(-8)
          : s.history;
      return {
        screen,
        history: nextHistory,
        paused: screen === 'game' ? s.paused : false,
        exitConfirmOpen: false,
      };
    }),

  openTour: (tourId) =>
    set((s) => ({
      selectedMapTourId: tourId,
      screen: 'tours',
      history:
        s.screen !== 'tours' && s.screen !== 'splash' && s.screen !== 'loading'
          ? [...s.history.filter((h) => h !== 'tours'), s.screen].slice(-8)
          : s.history,
      paused: false,
      exitConfirmOpen: false,
    })),

  setSelectedMapTourId: (selectedMapTourId) => set({ selectedMapTourId }),

  goBack: () =>
    set((s) => {
      if (s.screen === 'splash' || s.screen === 'loading') return s;
      if (s.screen === 'game') {
        return { paused: !s.paused };
      }
      if (s.screen === 'menu') {
        return { exitConfirmOpen: !s.exitConfirmOpen };
      }
      const prev = s.history[s.history.length - 1] ?? 'menu';
      return {
        screen: prev === 'game' || prev === 'loading' ? 'menu' : prev,
        history: s.history.slice(0, -1),
        exitConfirmOpen: false,
      };
    }),

  setPaused: (paused) => set({ paused }),
  setExitConfirmOpen: (exitConfirmOpen) => set({ exitConfirmOpen }),

  startVsBot: (difficulty, variant = 'eightBall') => {
    const charge = useProgressionStore.getState().chargeMatchEntryFee(difficulty);
    if (!charge.ok) {
      return false;
    }

    const mode = getPoolMode(variant);
    const shotLimit = mode.getQuickPlayShotTime(difficulty);

    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'mode_select' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      playKind: 'vs_bot',
      poolVariant: variant,
      tourId: variant,
      botDifficulty: difficulty,
      botName: BOT_NAMES[difficulty],
      activeStageId: null,
      activeChampionshipId: null,
      activeEventId: null,
      activeClubName: null,
      activeEntryFee: charge.fee,
      playerNames: ['You', BOT_NAMES[difficulty]],
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: true,
      turnPhase: 'ball_in_hand',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage: `${mode.shortLabel} Break — Aim and pull slider to shoot`,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo: 1,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: shotLimit,
      shotTimerRemainingSec: shotLimit,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
    return true;
  },

  startLocal2P: (variant = 'eightBall') => {
    const mode = getPoolMode(variant);
    const shotLimit = mode.getQuickPlayShotTime('medium');
    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'mode_select' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      playKind: 'local_2p',
      poolVariant: variant,
      tourId: variant,
      botDifficulty: 'medium',
      botName: 'Player 2',
      activeStageId: null,
      activeChampionshipId: null,
      activeEventId: null,
      activeClubName: null,
      activeEntryFee: 0,
      playerNames: ['Player 1', 'Player 2'],
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: true,
      turnPhase: 'ball_in_hand',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage: `Player 1 ${mode.shortLabel} Break`,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo: 1,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: shotLimit,
      shotTimerRemainingSec: shotLimit,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
  },

  startPractice: (variant = 'eightBall') => {
    const mode = getPoolMode(variant);
    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'menu' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      playKind: 'practice',
      poolVariant: variant,
      tourId: variant,
      botDifficulty: 'medium',
      botName: 'Practice',
      activeStageId: null,
      activeChampionshipId: null,
      activeEventId: null,
      activeClubName: null,
      activeEntryFee: 0,
      playerNames: ['Practice', 'Table'],
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: true,
      turnPhase: 'ball_in_hand',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage: `Free ${mode.shortLabel} Practice — Experiment with spin and angles`,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo: 1,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: 60,
      shotTimerRemainingSec: 60,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
  },

  startTourStage: (tourId, stageId) => {
    const mode = getGameMode(tourId);
    const stage = mode.getStage(stageId);
    if (!stage) return;

    const wc = stage.winCondition;
    const isMatch = wc.type === 'match';
    const isBreakShot = isMatch || wc.type === 'break_and_run';
    const oppName = isMatch ? wc.botName : 'Challenge';
    const diff = stage.botTier;
    const raceTo = isMatch ? wc.raceTo : 1;
    const initialBreaker: 0 | 1 =
      isMatch ? determineInitialBreaker(tourId, stage.numericId, Boolean(wc.isBoss)) : 0;

    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'tours' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      selectedMapTourId: tourId,
      playKind: 'tour',
      poolVariant: tourId,
      tourId,
      botDifficulty: diff,
      botName: oppName,
      activeStageId: stage.id,
      activeChampionshipId: null,
      activeEventId: null,
      activeClubName: null,
      activeEntryFee: 0,
      playerNames: ['You', oppName],
      currentPlayer: initialBreaker,
      playerGroups: [null, null],
      isBreak: isBreakShot,
      turnPhase: initialBreaker === 1 ? 'bot_thinking' : isMatch ? 'ball_in_hand' : 'aiming',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage:
        initialBreaker === 1 ? `${oppName} breaks the rack` : stage.subtitle,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: stage.shotTimeSec,
      shotTimerRemainingSec: stage.shotTimeSec,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
  },

  startChampionship: (champId) => {
    const champs = getChampionships();
    const champ = getChampionshipById(champId) ?? champs[0];
    if (!champ) return;
    const oppName = `${champ.name} AI`;
    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'championships' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      playKind: 'championship',
      poolVariant: champ.gameType,
      tourId: champ.gameType,
      botDifficulty: 'medium',
      botName: oppName,
      activeStageId: null,
      activeChampionshipId: champ.id,
      activeEventId: null,
      activeClubName: null,
      activeEntryFee: 0,
      playerNames: ['You', 'Opponent'],
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: true,
      turnPhase: 'ball_in_hand',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage: `${champ.name} · Break to open the table`,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo: 1,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: champ.shotTimeSec,
      shotTimerRemainingSec: champ.shotTimeSec,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
  },

  startChallenge: (level) => {
    const safeLevel = Math.max(1, Math.floor(level));
    const ch = generateChallenge(safeLevel);
    const shotLimit = ch.timeLimitSec ?? MODES_CONFIG.challenges.shotClockPerShotSec;
    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'challenges' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      playKind: 'challenge',
      poolVariant: 'eightBall',
      tourId: 'eightBall',
      botDifficulty: 'medium',
      botName: 'Challenge',
      activeStageId: null,
      activeChampionshipId: null,
      activeChallengeLevel: safeLevel,
      activeEventId: null,
      activeClubName: null,
      activeEntryFee: 0,
      playerNames: ['You', `Level ${safeLevel}`],
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: false,
      turnPhase: 'aiming',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage: ch.goalText,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo: 1,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: shotLimit,
      shotTimerRemainingSec: shotLimit,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
  },

  startEventMatch: (eventId) => {
    const ev = getLiveEventById(eventId);
    if (!ev) return;
    const evProg = useProgressionStore.getState().getEventProgress(ev.id);
    const tier = getEffectiveEventTier(ev, evProg.bracketRound);
    const oppName = getEffectiveEventBotName(ev, evProg.bracketRound);
    const roundBadge =
      ev.bracketRounds > 1
        ? `Round ${evProg.bracketRound}/${ev.bracketRounds} · `
        : '';

    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'events' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      playKind: 'event',
      poolVariant: ev.poolVariant,
      tourId: ev.poolVariant,
      botDifficulty: tier,
      botName: oppName,
      activeStageId: null,
      activeChampionshipId: null,
      activeEventId: ev.id,
      activeClubName: null,
      activeEntryFee: 0,
      playerNames: ['You', oppName],
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: true,
      turnPhase: 'ball_in_hand',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage: `${roundBadge}${ev.title} · Break to open`,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo: 1,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: ev.shotTimeSec,
      shotTimerRemainingSec: ev.shotTimeSec,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
  },

  startClubMatch: () => {
    const club = useProgressionStore.getState().getActiveClub();
    if (!club) return;
    const mode = getPoolMode(club.preferredVariant);
    const shotLimit = mode.getQuickPlayShotTime('medium');
    const sparName = club.isCustom
      ? `${club.roster[0]?.name ?? 'Devon Brooks'} (${club.tag})`
      : `${club.captainName} (${club.tag})`;

    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'clubs' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      playKind: 'club',
      poolVariant: club.preferredVariant,
      tourId: club.preferredVariant,
      botDifficulty: 'medium',
      botName: sparName,
      activeStageId: null,
      activeChampionshipId: null,
      activeEventId: null,
      activeClubName: club.name,
      activeEntryFee: 0,
      playerNames: ['You', sparName],
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: true,
      turnPhase: 'ball_in_hand',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage: `[${club.tag}] ${club.name} · Club Sparring`,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo: 1,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: shotLimit,
      shotTimerRemainingSec: shotLimit,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
  },

  startTournamentMatch: () => {
    const prog = useProgressionStore.getState();
    const bracket = prog.tournaments.activeBracket;
    if (!bracket || bracket.status !== 'active') return false;
    const tourn = getTournamentById(bracket.tournamentId);
    const match = getUserCurrentMatch(bracket);
    const opponent = getUserCurrentOpponent(bracket);
    if (!tourn || !match || !opponent) return false;

    prog.markTournamentMatchStarted();
    const roundLabel = getRoundLabel(bracket.totalRounds, bracket.currentRoundIndex);
    const gameLabel = match.gameType === 'nineBall' ? '9-Ball' : '8-Ball';
    const raceLabel = match.raceTo > 1 ? ` · Best of ${match.raceTo * 2 - 1}` : '';

    set((s) => ({
      screen: 'loading',
      history: [...s.history, s.screen === 'loading' ? 'tournaments' : s.screen].slice(-8),
      paused: false,
      exitConfirmOpen: false,
      matchKey: s.matchKey + 1,
      playKind: 'tournament',
      poolVariant: match.gameType,
      tourId: match.gameType,
      botDifficulty: 'pro',
      botName: opponent.name,
      activeStageId: null,
      activeChampionshipId: null,
      activeEventId: null,
      activeClubName: null,
      activeTournamentId: tourn.id,
      activeTournamentRoundIndex: bracket.currentRoundIndex,
      activeTournamentTotalRounds: bracket.totalRounds,
      activeTournamentBotStyle: opponent.style,
      activeTournamentBotRating: opponent.rating,
      activeTournamentHideCuePath: tourn.twist.hideCueBallPathGuide,
      activeTournamentGuideDisabled: tourn.twist.guideDisabled,
      activeTournamentGuideMultiplier: tourn.twist.guideMultiplier,
      activeEntryFee: 0,
      playerNames: ['You', opponent.name],
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: true,
      turnPhase: 'ball_in_hand',
      shotsTaken: 0,
      userPocketedCount: 0,
      currentStreak: 0,
      maxStreak: 0,
      pocketedIds: [],
      statusMessage: `${tourn.name} · ${roundLabel} (${gameLabel}${raceLabel})`,
      foulMessage: null,
      kitchenOnly: false,
      spinX: 0,
      spinY: 0,
      power: 0,
      rackScore: [0, 0],
      raceTo: match.raceTo,
      orderedIndex: 0,
      foulsCommitted: 0,
      consecutiveFouls: [0, 0],
      shotTimeLimitSec: tourn.twist.shotTimeLimitSec,
      shotTimerRemainingSec: tourn.twist.shotTimeLimitSec,
      calledPocketId: null,
      pushOutAvailable: false,
      isPushOutShot: false,
      pushOutRespondPending: false,
      resultSummary: null,
    }));
    return true;
  },

  restartCurrentMatch: () => {
    const s = get();
    if (s.playKind === 'championship' && s.activeChampionshipId) {
      s.startChampionship(s.activeChampionshipId);
      return true;
    } else if (s.playKind === 'challenge') {
      s.startChallenge(s.activeChallengeLevel);
      return true;
    } else if (s.playKind === 'event' && s.activeEventId) {
      s.startEventMatch(s.activeEventId);
      return true;
    } else if (s.playKind === 'club') {
      s.startClubMatch();
      return true;
    } else if (s.playKind === 'tour' && s.activeStageId) {
      s.startTourStage(s.tourId, s.activeStageId);
      return true;
    } else if (s.playKind === 'local_2p') {
      s.startLocal2P(s.poolVariant);
      return true;
    } else if (s.playKind === 'practice') {
      s.startPractice(s.poolVariant);
      return true;
    } else {
      return s.startVsBot(s.botDifficulty, s.poolVariant);
    }
  },

  setTurnPhase: (phase) => set({ turnPhase: phase }),
  setSpin: (spinX, spinY) => set({ spinX, spinY }),
  setPower: (power) => set({ power }),
  setOrderedIndex: (orderedIndex) => set({ orderedIndex }),
  setShotTimerRemainingSec: (shotTimerRemainingSec) => set({ shotTimerRemainingSec }),
  setCalledPocketId: (calledPocketId) => set({ calledPocketId }),
  togglePushOutShot: () =>
    set((s) => ({
      isPushOutShot: s.pushOutAvailable ? !s.isPushOutShot : false,
    })),

  resolvePushOutDecision: (acceptTable) =>
    set((s) => {
      // Responder is currently s.currentPlayer. If they accept, they shoot now. If they pass back, original shooter shoots.
      const responder = s.currentPlayer;
      const pushPlayer: 0 | 1 = responder === 0 ? 1 : 0;
      const nextShooter = acceptTable ? responder : pushPlayer;
      const isBotNext =
        nextShooter === 1 &&
        (s.playKind === 'vs_bot' ||
          s.playKind === 'tour' ||
          s.playKind === 'championship' ||
          s.playKind === 'event' ||
          s.playKind === 'club' ||
          s.playKind === 'tournament');
      return {
        currentPlayer: nextShooter,
        turnPhase: isBotNext ? 'bot_thinking' : 'aiming',
        pushOutRespondPending: false,
        pushOutAvailable: false,
        isPushOutShot: false,
        shotTimerRemainingSec: s.shotTimeLimitSec,
        statusMessage: acceptTable
          ? `${s.playerNames[nextShooter]} accepts push-out`
          : `Passed back to ${s.playerNames[nextShooter]}`,
      };
    }),

  advanceBossRack: (rackWinner, nextBreaker, statusMessage) =>
    set((s) => {
      const nextScore: [number, number] = [
        s.rackScore[0] + (rackWinner === 0 ? 1 : 0),
        s.rackScore[1] + (rackWinner === 1 ? 1 : 0),
      ];
      return {
        rackScore: nextScore,
        currentPlayer: nextBreaker,
        playerGroups: [null, null],
        isBreak: true,
        turnPhase: nextBreaker === 1 ? 'bot_thinking' : 'aiming',
        pocketedIds: [],
        foulMessage: null,
        kitchenOnly: false,
        spinX: 0,
        spinY: 0,
        consecutiveFouls: [0, 0],
        shotTimerRemainingSec: s.shotTimeLimitSec,
        calledPocketId: null,
        pushOutAvailable: false,
        isPushOutShot: false,
        pushOutRespondPending: false,
        statusMessage,
      };
    }),

  syncAfterShot: (payload) =>
    set((s) => ({
      ...payload,
      orderedIndex: payload.orderedIndex ?? s.orderedIndex,
      foulsCommitted: payload.foulsCommitted ?? s.foulsCommitted,
      consecutiveFouls: payload.consecutiveFouls ?? s.consecutiveFouls,
      shotTimerRemainingSec: payload.shotTimerRemainingSec ?? s.shotTimeLimitSec,
      calledPocketId: payload.calledPocketId !== undefined ? payload.calledPocketId : null,
      pushOutAvailable: payload.pushOutAvailable ?? false,
      isPushOutShot: payload.isPushOutShot ?? false,
      pushOutRespondPending: payload.pushOutRespondPending ?? false,
    })),

  setMatchResult: (summary) =>
    set((s) => {
      const mode = getGameMode(summary.tourId);
      const label =
        summary.playKind === 'tournament' && summary.tournamentName
          ? `${summary.tournamentName} · ${summary.tournamentRoundLabel ?? 'Bracket'}`
          : summary.playKind === 'championship' && summary.championshipName
          ? summary.championshipName
          : summary.playKind === 'challenge' && summary.challengeLevel
          ? `Challenge Lv.${summary.challengeLevel} · ${summary.challengeTitle ?? ''}`
          : summary.playKind === 'event' && summary.eventTitle
          ? summary.eventTitle
          : summary.playKind === 'club'
          ? summary.clubName
            ? `${summary.clubName} · Sparring`
            : 'Club Sparring'
          : summary.isTour && summary.stageId
          ? `${mode.shortLabel} · ${mode.getStage(summary.stageId)?.title ?? 'Stage'}`
          : `${s.playerNames[0]} vs ${s.playerNames[1]}`;
      const entry: RecentMatchItem = {
        id: `${Date.now()}`,
        title: label,
        subtitle: summary.won ? 'Victory' : 'Defeat',
        won: summary.won,
        coins: summary.coinsEarned,
        shots: summary.shotsTaken,
      };
      return {
        resultSummary: summary,
        turnPhase: 'match_over',
        paused: false,
        screen:
          summary.playKind === 'tournament' && summary.tournamentWonCup
            ? 'tournament_trophy'
            : 'results',
        recentMatches: [entry, ...s.recentMatches].slice(0, 8),
      };
    }),
}));
