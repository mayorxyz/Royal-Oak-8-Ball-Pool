import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Hand,
  Pause,
  RotateCcw,
  Target,
} from 'lucide-react';
import {
  decideBotPushOutAccept,
  planBotTurnAsync,
  type BotTurnPlan,
} from '../ai/botEngine';
import { soundEngine } from '../audio/soundEngine';
import { inferRealisticCalledPocket } from '../core/aiming';
import {
  BALL_RADIUS,
  FIXED_DT,
  HEAD_STRING_X,
  OUTER_HEIGHT,
  OUTER_WIDTH,
  RAIL_THICKNESS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from '../core/constants';
import {
  createEmptyTelemetry,
  stepPhysicsFrame,
  strikeCueBall,
} from '../core/physics';
import { POCKETS } from '../core/pockets';
import {
  findNearestValidCueSpot,
  findSafeCueSpawn,
  isValidCuePlacement,
} from '../core/rack';
import { stepShotTimer } from '../core/shotTimer';
import { Ball, ShotTelemetry } from '../core/types';
import { getBallSetSkin, getCueSkin, getTableSkin } from '../data/skins';
import { ECONOMY_CONFIG } from '../economy/config';
import { entryFee, isTierUnlocked } from '../economy/formulas';
import { getGameMode, getPoolMode } from '../modes';
import {
  type ChallengeRuntimeState,
  createChallengeInitialRuntime,
  evaluateChallengeShot,
  generateChallenge,
} from '../modes/challenges';
import {
  computeChampionshipDifficulty,
  computeChampionshipStars,
  countOpponentRemainingBalls,
  getChampionshipById,
  mapDifficultyToAIProfile,
  planChampionshipBotTurnAsync,
  requiresChampionshipPocketCall,
} from '../modes/championships';
import { getLiveEventById } from '../modes/events';
import {
  computeTournamentBotShotAsync,
  getRoundLabel,
  getTournamentById,
} from '../modes/tournaments';
import {
  type RulesEngineAdapter,
  createRulesEngineAdapter,
} from '../modes/rulesEngineAdapter';
import { PlayerGroup } from '../modes/types';
import { renderPoolTable } from '../render/canvasRenderer';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatDollar, formatNumber } from '../utils/format';
import { triggerHaptic } from '../utils/haptics';
import { BallTray } from './BallTray';
import { Modal } from './components';
import { PowerSlider } from './PowerSlider';
import { SpinSelector } from './SpinSelector';

interface PlayerAvatarTimerProps {
  label: string;
  isActive: boolean;
  showTimer: boolean;
  remainingSec: number;
  limitSec: number;
}

const MATCH_ARENA_BACKGROUNDS: readonly string[] = [
  // Deep Obsidian Black
  'radial-gradient(ellipse at 50% 42%, #131519 0%, #090A0D 58%, #030305 100%)',
  // Midnight Dark Blue
  'radial-gradient(ellipse at 50% 42%, #0B1526 0%, #060B15 58%, #020409 100%)',
  // Dim Oxblood Dark Red
  'radial-gradient(ellipse at 50% 42%, #1E0A0E 0%, #100508 58%, #060203 100%)',
  // Nocturne Dark Purple
  'radial-gradient(ellipse at 50% 42%, #160B21 0%, #0B0612 58%, #040208 100%)',
  // Deep Pine Charcoal
  'radial-gradient(ellipse at 50% 42%, #0A1914 0%, #050D0B 58%, #020605 100%)',
  // Smoked Mahogany Noir
  'radial-gradient(ellipse at 50% 42%, #19100C 0%, #0D0806 58%, #050302 100%)',
];

let lastMatchArenaIdx = -1;

function pickNextMatchArenaBackground(): string {
  const count = MATCH_ARENA_BACKGROUNDS.length;
  let nextIdx = Math.floor(Math.random() * count);
  if (nextIdx === lastMatchArenaIdx) {
    nextIdx = (nextIdx + 1 + Math.floor(Math.random() * (count - 1))) % count;
  }
  lastMatchArenaIdx = nextIdx;
  return MATCH_ARENA_BACKGROUNDS[nextIdx];
}

const PlayerAvatarTimer: React.FC<PlayerAvatarTimerProps> = ({
  label,
  isActive,
  showTimer,
  remainingSec,
  limitSec,
}) => {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const ratio =
    showTimer && limitSec > 0
      ? Math.max(0, Math.min(1, remainingSec / limitSec))
      : 1;
  const dashOffset = circumference * (1 - ratio);
  const urgent = showTimer && isActive && Math.ceil(remainingSec) <= 5;

  return (
    <div className="relative w-7 h-7 h-large:w-8 h-large:h-8 flex items-center justify-center shrink-0">
      {showTimer && isActive && (
        <svg
          className="absolute inset-0 -rotate-90 w-7 h-7 h-large:w-8 h-large:h-8 pointer-events-none"
          viewBox="0 0 32 32"
        >
          <circle
            cx="16"
            cy="16"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="2.5"
          />
          <circle
            cx="16"
            cy="16"
            r={radius}
            fill="none"
            stroke={urgent ? '#F05A1A' : '#FFFFFF'}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
      )}
      <div
        className={`w-5 h-5 h-large:w-6 h-large:h-6 rounded-full flex items-center justify-center text-[10px] h-large:text-[11px] font-bold transition-colors ${
          isActive
            ? 'bg-[#F05A1A] text-white'
            : 'bg-white/12 text-white/85'
        }`}
      >
        {label}
      </div>
    </div>
  );
};

function getPlayerInitials(name: string): string {
  const clean = name.trim().replace(/[^a-zA-Z0-9\s]/g, ' ');
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P2';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function lerpAngleShortest(from: number, to: number, t: number): number {
  const safeFrom = Number.isFinite(from) ? from : 0;
  const safeTo = Number.isFinite(to) ? to : safeFrom;
  const safeT = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1;
  const diff = Math.atan2(Math.sin(safeTo - safeFrom), Math.cos(safeTo - safeFrom));
  return safeFrom + diff * safeT;
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export const GameScreen: React.FC = () => {
  const game = useGameStore();
  const prog = useProgressionStore();
  const paused = game.paused;
  const orientationBlocked = game.orientationBlocked;
  const isPaused = paused || orientationBlocked;
  const setPaused = game.setPaused;
  const [tapPromptPulse, setTapPromptPulse] = useState<boolean>(false);
  const tapPromptTimerRef = useRef<number | null>(null);

  const triggerTapPromptPulse = useCallback(() => {
    setTapPromptPulse(true);
    if (tapPromptTimerRef.current) {
      window.clearTimeout(tapPromptTimerRef.current);
    }
    tapPromptTimerRef.current = window.setTimeout(() => {
      setTapPromptPulse(false);
    }, 850);
  }, []);

  const mode = useMemo(
    () =>
      game.playKind === 'tour'
        ? getGameMode(game.tourId)
        : getPoolMode(game.poolVariant),
    [game.playKind, game.tourId, game.poolVariant]
  );

  const stage = useMemo(
    () =>
      game.playKind === 'tour' && game.activeStageId
        ? mode.getStage(game.activeStageId)
        : undefined,
    [game.playKind, game.activeStageId, mode]
  );

  const championship = useMemo(
    () =>
      game.playKind === 'championship' && game.activeChampionshipId
        ? getChampionshipById(game.activeChampionshipId)
        : undefined,
    [game.playKind, game.activeChampionshipId]
  );

  const challenge = useMemo(
    () =>
      game.playKind === 'challenge'
        ? generateChallenge(game.activeChallengeLevel, game.activeChallengeSlot)
        : undefined,
    [game.playKind, game.activeChallengeLevel, game.activeChallengeSlot]
  );

  const liveEvent = useMemo(
    () =>
      game.playKind === 'event' && game.activeEventId
        ? getLiveEventById(game.activeEventId)
        : undefined,
    [game.playKind, game.activeEventId]
  );

  const activeClub = useMemo(
    () => (game.playKind === 'club' ? prog.getActiveClub() : null),
    [game.playKind, prog]
  );

  const tournament = useMemo(
    () =>
      game.playKind === 'tournament' && game.activeTournamentId
        ? getTournamentById(game.activeTournamentId)
        : undefined,
    [game.playKind, game.activeTournamentId]
  );

  const matchArenaBackground = useMemo(() => {
    if (tournament) return tournament.theme.arenaBackground;
    return pickNextMatchArenaBackground();
  }, [
    tournament,
    game.matchKey,
    game.playKind,
    game.activeStageId,
    game.activeChampionshipId,
    game.activeChallengeLevel,
    game.activeChallengeSlot,
    game.activeEventId,
  ]);

  const ruleSet = useMemo(
    () => (stage ? stage.ruleSet : mode.getQuickPlayRuleSet()),
    [stage, mode]
  );

  const tableSkin = tournament
    ? tournament.theme.tableSkin
    : championship
    ? championship.tableSkin
    : liveEvent
    ? getTableSkin(liveEvent.tableSkinId)
    : activeClub
    ? getTableSkin(activeClub.tableSkinId)
    : stage
    ? getTableSkin(stage.tableSkinId)
    : getTableSkin(prog.equippedTableId);
  const ballSkin = getBallSetSkin(prog.equippedBallSetId);
  const cueSkin = getCueSkin(prog.equippedCueId);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const ballsRef = useRef<Ball[]>([]);
  const telemetryRef = useRef<ShotTelemetry>(createEmptyTelemetry());
  const championshipAdapterRef = useRef<RulesEngineAdapter | null>(null);
  const championshipDifficultyRef = useRef<number>(0.1);
  const challengeRuntimeRef = useRef<ChallengeRuntimeState>(createChallengeInitialRuntime());
  const lastFiredSpinRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const aimAngleRef = useRef<number>(0);
  const pullBackRef = useRef<number>(0);
  const strikeAnimRef = useRef<number>(0);
  const transformRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
  const isPointerDraggingRef = useRef(false);
  const pointerDragModeRef = useRef<'aim' | 'aim_absolute' | 'move_cue' | null>(null);
  const aimPointerRef = useRef<{
    x: number;
    y: number;
    startX: number;
    startY: number;
    time: number;
    moved: boolean;
  } | null>(null);
  const cueGrabOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const ballInHandValidRef = useRef(true);
  const bankDoneInStageRef = useRef(false);
  const comboDoneInStageRef = useRef(false);
  const userCommittedFoulRef = useRef(false);
  const opponentTookTurnRef = useRef(false);
  const practiceRewardedInRackRef = useRef(false);

  const shotRemainingRef = useRef<number>(game.shotTimeLimitSec);
  const lastShownTimerSecRef = useRef<number>(Math.ceil(game.shotTimeLimitSec));
  const lastTickedSecRef = useRef<number | null>(null);
  const timeoutLockRef = useRef(false);
  const shotRatioAccumRef = useRef<number>(0);
  const shotRatioCountRef = useRef<number>(0);

  const manualPocketCallRef = useRef<boolean>(false);
  const lastAutoPocketRef = useRef<number | null>(null);

  const botTimerRef = useRef<number | null>(null);
  const botAnimFrameRef = useRef<number | null>(null);
  const botHasBallInHandRef = useRef<boolean>(false);
  const botPlacingBallRef = useRef<boolean>(false);
  const pushOutTimerRef = useRef<number | null>(null);
  const resultTimerRef = useRef<number | null>(null);
  const spaceChargeRef = useRef<{ active: boolean; power: number }>({
    active: false,
    power: 0,
  });

  const turnStateRef = useRef({
    playKind: game.playKind,
    poolVariant: game.poolVariant,
    tourId: game.tourId,
    currentPlayer: game.currentPlayer,
    playerGroups: game.playerGroups as [PlayerGroup, PlayerGroup],
    isBreak: game.isBreak,
    turnPhase: game.turnPhase,
    shotsTaken: game.shotsTaken,
    userPocketedCount: game.userPocketedCount,
    currentStreak: game.currentStreak,
    maxStreak: game.maxStreak,
    kitchenOnly: game.kitchenOnly,
    spinX: game.spinX,
    spinY: game.spinY,
    orderedIndex: game.orderedIndex,
  });

  useEffect(() => {
    turnStateRef.current = {
      playKind: game.playKind,
      poolVariant: game.poolVariant,
      tourId: game.tourId,
      currentPlayer: game.currentPlayer,
      playerGroups: game.playerGroups,
      isBreak: game.isBreak,
      turnPhase: game.turnPhase,
      shotsTaken: game.shotsTaken,
      userPocketedCount: game.userPocketedCount,
      currentStreak: game.currentStreak,
      maxStreak: game.maxStreak,
      kitchenOnly: game.kitchenOnly,
      spinX: game.spinX,
      spinY: game.spinY,
      orderedIndex: game.orderedIndex,
    };
  }, [
    game.playKind,
    game.poolVariant,
    game.tourId,
    game.currentPlayer,
    game.playerGroups,
    game.isBreak,
    game.turnPhase,
    game.shotsTaken,
    game.userPocketedCount,
    game.currentStreak,
    game.maxStreak,
    game.kitchenOnly,
    game.spinX,
    game.spinY,
    game.orderedIndex,
  ]);

  const pointCueTowardRack = useCallback((balls: Ball[]) => {
    const cue = balls.find((b) => b.id === 0);
    const firstObj = balls.find((b) => b.id !== 0 && !b.pocketed);
    if (cue && firstObj) {
      aimAngleRef.current = Math.atan2(firstObj.y - cue.y, firstObj.x - cue.x);
    } else {
      aimAngleRef.current = 0;
    }
  }, []);

  useEffect(() => {
    if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    if (botAnimFrameRef.current) window.cancelAnimationFrame(botAnimFrameRef.current);
    if (pushOutTimerRef.current) window.clearTimeout(pushOutTimerRef.current);
    if (resultTimerRef.current) window.clearTimeout(resultTimerRef.current);

    const initialBalls = challenge
      ? challenge.balls.map((b) => ({ ...b, orientation: [...b.orientation] }))
      : stage
      ? mode.createStageRack(stage)
      : mode.createQuickPlayRack();
    ballsRef.current = initialBalls;
    telemetryRef.current = createEmptyTelemetry();
    challengeRuntimeRef.current = createChallengeInitialRuntime();
    lastFiredSpinRef.current = { x: 0, y: 0 };

    if (championship) {
      championshipAdapterRef.current = createRulesEngineAdapter(championship.gameType, 0, {
        pocketCallMode: championship.pocketCallMode,
      });
      const rec = useProgressionStore.getState().getChampionshipRecord(championship.id);
      championshipDifficultyRef.current = computeChampionshipDifficulty(
        championship.index,
        rec.matchesPlayed
      );
    } else {
      championshipAdapterRef.current = null;
    }

    pullBackRef.current = 0;
    strikeAnimRef.current = 0;
    const freshState = useGameStore.getState();
    botHasBallInHandRef.current =
      freshState.currentPlayer === 1 &&
      freshState.turnPhase === 'bot_thinking' &&
      freshState.playKind !== 'practice' &&
      (freshState.isBreak || freshState.kitchenOnly);
    botPlacingBallRef.current = false;
    bankDoneInStageRef.current = false;
    comboDoneInStageRef.current = false;
    userCommittedFoulRef.current = false;
    opponentTookTurnRef.current = false;
    practiceRewardedInRackRef.current = false;
    ballInHandValidRef.current = true;
    manualPocketCallRef.current = false;
    lastAutoPocketRef.current = null;

    const initialClock = freshState.shotTimeLimitSec;
    shotRemainingRef.current = initialClock;
    lastShownTimerSecRef.current = Math.ceil(initialClock);
    lastTickedSecRef.current = null;
    timeoutLockRef.current = false;
    shotRatioAccumRef.current = 0;
    shotRatioCountRef.current = 0;

    turnStateRef.current = {
      playKind: freshState.playKind,
      poolVariant: freshState.poolVariant,
      tourId: freshState.tourId,
      currentPlayer: freshState.currentPlayer,
      playerGroups: freshState.playerGroups,
      isBreak: freshState.isBreak,
      turnPhase: freshState.turnPhase,
      shotsTaken: freshState.shotsTaken,
      userPocketedCount: freshState.userPocketedCount,
      currentStreak: freshState.currentStreak,
      maxStreak: freshState.maxStreak,
      kitchenOnly: freshState.kitchenOnly,
      spinX: freshState.spinX,
      spinY: freshState.spinY,
      orderedIndex: freshState.orderedIndex,
    };

    setTapPromptPulse(false);
    setPaused(false);
    pointCueTowardRack(initialBalls);

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      if (botAnimFrameRef.current) window.cancelAnimationFrame(botAnimFrameRef.current);
      if (pushOutTimerRef.current) window.clearTimeout(pushOutTimerRef.current);
      if (resultTimerRef.current) window.clearTimeout(resultTimerRef.current);
      if (tapPromptTimerRef.current) window.clearTimeout(tapPromptTimerRef.current);
    };
  }, [game.matchKey, stage, championship, challenge, mode, setPaused, pointCueTowardRack]);

  // Reset shot clock smoothly whenever a push-out decision passes the turn
  useEffect(() => {
    if (!game.pushOutRespondPending && game.turnPhase === 'aiming' && !challenge?.timeLimitSec) {
      shotRemainingRef.current = game.shotTimeLimitSec;
      lastShownTimerSecRef.current = Math.ceil(game.shotTimeLimitSec);
      lastTickedSecRef.current = null;
      timeoutLockRef.current = false;
    }
  }, [game.pushOutRespondPending, game.turnPhase, game.shotTimeLimitSec, challenge]);

  const isBotTurn = useCallback(
    (player: 0 | 1) => {
      if (player !== 1) return false;
      if (
        game.playKind === 'vs_bot' ||
        game.playKind === 'championship' ||
        game.playKind === 'event' ||
        game.playKind === 'club' ||
        game.playKind === 'tournament'
      ) {
        return true;
      }
      if (game.playKind === 'tour' && stage?.winCondition.type === 'match') {
        return true;
      }
      return false;
    },
    [game.playKind, stage]
  );

  const activeRequiresPocketCall =
    game.playKind !== 'practice' &&
    game.playKind !== 'challenge' &&
    (game.playKind === 'championship' && championship
      ? requiresChampionshipPocketCall({
          pocketCallMode: championship.pocketCallMode,
          gameType: championship.gameType,
          balls: ballsRef.current,
          playerGroup: game.playerGroups[game.currentPlayer],
          isBreak: game.isBreak,
        })
      : mode.requiresPocketCall(
          ballsRef.current,
          game.playerGroups[game.currentPlayer],
          game.isBreak,
          ruleSet,
          stage?.winCondition
        ));
  const needsPocketCall =
    !isBotTurn(game.currentPlayer) && activeRequiresPocketCall;

  const computeNextBreaker = useCallback(
    (nextRackScore: [number, number]): 0 | 1 => {
      const totalPlayed = nextRackScore[0] + nextRackScore[1];
      if (tournament) {
        return (totalPlayed % 2) as 0 | 1;
      }
      if (!stage) return 0;
      if (stage.breakOwner === 'alternate') {
        return (totalPlayed % 2) as 0 | 1;
      }
      if (stage.breakOwner === 'bot_on_boss') {
        if (ruleSet.alternatingBreak) {
          return totalPlayed % 2 === 0 ? 1 : 0;
        }
        return 1;
      }
      return 0;
    },
    [stage, tournament, ruleSet.alternatingBreak]
  );

  const completeMatchWithResult = useCallback(
    (params: {
      winner: 0 | 1;
      statusMessage: string;
      winReason: string | null;
      foulReason: string | null;
      assignedGroups: [PlayerGroup, PlayerGroup];
      shotsTaken: number;
      userPocketedCount: number;
      currentStreak: number;
      maxStreak: number;
      pocketedIds: number[];
      kitchenOnly: boolean;
      orderedIndex: number;
      foulsCommitted: number;
      consecutiveFouls: [number, number];
    }) => {
      const store = useGameStore.getState();
      const progStore = useProgressionStore.getState();
      const userWon = params.winner === 0;

      if (userWon) {
        soundEngine.playWin();
        triggerHaptic('heavy', progStore.settings.hapticsEnabled);
      }

      const avgShotRatioUsed =
        shotRatioCountRef.current > 0
          ? shotRatioAccumRef.current / shotRatioCountRef.current
          : 0.5;

      let stars = 0;
      if (store.playKind === 'tour' && stage && userWon) {
        stars = mode.computeStars({
          won: userWon,
          stage,
          balls: ballsRef.current,
          shotsTaken: params.shotsTaken,
          foulsCommitted: params.foulsCommitted,
          avgShotRatioUsed,
        });
      } else if (store.playKind === 'championship' && championship) {
        const oppRemaining = countOpponentRemainingBalls(
          ballsRef.current,
          params.assignedGroups[1],
          championship.gameType
        );
        stars = computeChampionshipStars({
          won: userWon,
          playerFouls: params.foulsCommitted,
          opponentRemainingBalls: oppRemaining,
        });
      } else if (store.playKind === 'vs_bot') {
        stars = userWon ? 3 : 0;
      }

      const cleanClearance = userWon && !userCommittedFoulRef.current;
      const breakAndRun =
        userWon && !userCommittedFoulRef.current && !opponentTookTurnRef.current;

      let champResultMeta: {
        starsAdded: number;
        starsAfter: number;
        starsTarget: number;
        antiFarmCapped: boolean;
        unlockedChampionshipName: string | null;
      } | null = null;

      let challengeNextLevel: number | undefined;
      let eventMeta: {
        eventId: string;
        eventTitle: string;
        pointsEarned: number;
        totalPoints: number;
        wonCupNow: boolean;
      } | null = null;
      let clubMeta: { clubName: string; clubXpAdded: number } | null = null;
      let tournamentMeta: {
        tournamentId: typeof tournament extends undefined ? never : NonNullable<typeof tournament>['id'];
        tournamentName: string;
        tournamentRoundLabel: string;
        tournamentBracketStatus: 'active' | 'eliminated' | 'champion' | null;
        tournamentWonCup: boolean;
        tournamentTrophy: ReturnType<typeof progStore.recordTournamentMatchOutcome>['newlyEarnedTrophy'];
        unlockedNextTournamentName: string | null;
      } | null = null;

      const outcome =
        store.playKind === 'tournament' && tournament
          ? (() => {
              const finalScore: [number, number] = [
                store.rackScore[0] + (userWon ? 1 : 0),
                store.rackScore[1] + (userWon ? 0 : 1),
              ];
              const scoreLabel = `${finalScore[0]}–${finalScore[1]}`;
              const res = progStore.recordTournamentMatchOutcome({
                won: userWon,
                userScoreLabel: scoreLabel,
                ballsPocketedByUser: params.userPocketedCount,
                maxStreakInMatch: params.maxStreak,
                cleanClearance,
                breakAndRun,
              });
              tournamentMeta = {
                tournamentId: tournament.id,
                tournamentName: tournament.name,
                tournamentRoundLabel: getRoundLabel(
                  store.activeTournamentTotalRounds,
                  store.activeTournamentRoundIndex
                ),
                tournamentBracketStatus: res.bracketStatus,
                tournamentWonCup: res.wonCupNow,
                tournamentTrophy: res.newlyEarnedTrophy,
                unlockedNextTournamentName: res.newlyUnlockedTournamentName,
              };
              return res;
            })()
          : store.playKind === 'championship' && championship
          ? (() => {
              const res = progStore.recordChampionshipOutcome({
                championshipId: championship.id,
                won: userWon,
                starsEarned: stars,
                difficulty: championshipDifficultyRef.current,
                ballsPocketedByUser: params.userPocketedCount,
                maxStreakInMatch: params.maxStreak,
                cleanClearance,
                breakAndRun,
              });
              champResultMeta = {
                starsAdded: res.starsAdded,
                starsAfter: res.starsAfter,
                starsTarget: res.starsTarget,
                antiFarmCapped: res.antiFarmCapped,
                unlockedChampionshipName: res.unlockedChampionshipName,
              };
              return res;
            })()
          : store.playKind === 'challenge' && challenge
          ? (() => {
              const res = progStore.recordChallengeOutcome({
                level: challenge.level,
                slotIndex: challenge.slotIndex,
                won: userWon,
                ballsPocketedByUser: params.userPocketedCount,
                maxStreakInMatch: params.maxStreak,
              });
              challengeNextLevel = res.nextLevel;
              return res;
            })()
          : store.playKind === 'event' && liveEvent
          ? (() => {
              const res = progStore.recordEventOutcome({
                eventId: liveEvent.id,
                won: userWon,
                ballsPocketedByUser: params.userPocketedCount,
                maxStreakInMatch: params.maxStreak,
                cleanClearance,
                breakAndRun,
              });
              eventMeta = {
                eventId: liveEvent.id,
                eventTitle: liveEvent.title,
                pointsEarned: res.pointsEarned,
                totalPoints: res.totalPoints,
                wonCupNow: res.wonCupNow,
              };
              return res;
            })()
          : store.playKind === 'club'
          ? (() => {
              const res = progStore.recordClubOutcome({
                won: userWon,
                ballsPocketedByUser: params.userPocketedCount,
                maxStreakInMatch: params.maxStreak,
                cleanClearance,
                breakAndRun,
              });
              clubMeta = {
                clubName: store.activeClubName ?? activeClub?.name ?? 'Pool Club',
                clubXpAdded: res.clubXpAdded,
              };
              return res;
            })()
          : store.playKind === 'vs_bot'
          ? progStore.recordVsBotOutcome({
              tier: store.botDifficulty,
              won: userWon,
              ballsPocketedByUser: params.userPocketedCount,
              maxStreakInMatch: params.maxStreak,
              cleanClearance,
              breakAndRun,
              entryFeePaid: store.activeEntryFee,
            })
          : store.playKind === 'tour' && stage
          ? progStore.recordTourOutcome({
              tourId: store.tourId,
              stageId: stage.id,
              world: stage.world,
              won: userWon,
              starsEarned: stars,
              ballsPocketedByUser: params.userPocketedCount,
              maxStreakInMatch: params.maxStreak,
            })
          : {
              base: 0,
              bonuses: 0,
              prize: 0,
              fee: 0,
              floorTopUp: 0,
              achievementCoins: 0,
              coinsAwarded: 0,
              newlyUnlocked: [] as string[],
            };

      const title =
        store.playKind === 'local_2p'
          ? `${store.playerNames[params.winner]} wins`
          : store.playKind === 'tournament' && tournament
          ? userWon
            ? tournamentMeta?.tournamentWonCup
              ? `${tournament.name} Champion`
              : `${tournamentMeta?.tournamentRoundLabel ?? 'Round'} won`
            : 'Eliminated'
          : store.playKind === 'challenge'
          ? userWon
            ? `Level ${challenge?.level ?? 1} cleared`
            : `Level ${challenge?.level ?? 1} failed`
          : userWon
          ? 'Match won'
          : 'Match lost';

      turnStateRef.current.turnPhase = 'match_over';
      store.syncAfterShot({
        currentPlayer: params.winner,
        playerGroups: params.assignedGroups,
        isBreak: false,
        turnPhase: 'match_over',
        shotsTaken: params.shotsTaken,
        userPocketedCount: params.userPocketedCount,
        currentStreak: params.currentStreak,
        maxStreak: params.maxStreak,
        pocketedIds: params.pocketedIds,
        statusMessage: params.statusMessage,
        foulMessage: params.foulReason,
        kitchenOnly: params.kitchenOnly,
        orderedIndex: params.orderedIndex,
        foulsCommitted: params.foulsCommitted,
        consecutiveFouls: params.consecutiveFouls,
      });

      resultTimerRef.current = window.setTimeout(() => {
        useGameStore.getState().setMatchResult({
          won: store.playKind === 'local_2p' ? true : userWon,
          title,
          subtitle: params.winReason ?? params.statusMessage,
          stars,
          coinsEarned: outcome.coinsAwarded,
          baseCoins: outcome.base,
          bonusCoins: outcome.bonuses,
          prizeCoins: outcome.prize,
          entryFeePaid: outcome.fee,
          floorTopUpCoins: outcome.floorTopUp,
          achievementCoins: outcome.achievementCoins,
          newlyUnlockedAchievements: outcome.newlyUnlocked,
          isTour: store.playKind === 'tour',
          tourId: store.tourId,
          stageId: store.activeStageId,
          playKind: store.playKind,
          poolVariant: store.poolVariant,
          botDifficulty: store.botDifficulty,
          shotsTaken: params.shotsTaken,
          championshipId: championship?.id,
          championshipName: championship?.name,
          championshipStarsAdded: champResultMeta?.starsAdded,
          championshipStarsAfter: champResultMeta?.starsAfter,
          championshipStarsTarget: champResultMeta?.starsTarget,
          unlockedChampionshipName: champResultMeta?.unlockedChampionshipName,
          antiFarmCapped: champResultMeta?.antiFarmCapped,
          challengeLevel: challenge?.level,
          challengeTitle: challenge?.title,
          nextChallengeLevel: challengeNextLevel,
          eventId: eventMeta?.eventId,
          eventTitle: eventMeta?.eventTitle,
          eventPointsEarned: eventMeta?.pointsEarned,
          eventTotalPoints: eventMeta?.totalPoints,
          eventWonCup: eventMeta?.wonCupNow,
          clubName: clubMeta?.clubName,
          clubXpAdded: clubMeta?.clubXpAdded,
          tournamentId: tournamentMeta?.tournamentId,
          tournamentName: tournamentMeta?.tournamentName,
          tournamentRoundLabel: tournamentMeta?.tournamentRoundLabel,
          tournamentBracketStatus: tournamentMeta?.tournamentBracketStatus,
          tournamentWonCup: tournamentMeta?.tournamentWonCup,
          tournamentTrophy: tournamentMeta?.tournamentTrophy,
          unlockedNextTournamentName: tournamentMeta?.unlockedNextTournamentName,
        });
      }, 650);
    },
    [mode, stage, championship, challenge, liveEvent, activeClub, tournament]
  );

  const fireShot = useCallback(
    (power: number, overrideAngle?: number, overrideSpinX?: number, overrideSpinY?: number) => {
      const ts = turnStateRef.current;
      if (
        ts.turnPhase !== 'aiming' &&
        ts.turnPhase !== 'ball_in_hand' &&
        ts.turnPhase !== 'bot_thinking'
      ) {
        return;
      }

      const behindHeadstring =
        ts.playKind !== 'practice' && (ts.isBreak || ts.kitchenOnly);

      if (
        ts.turnPhase === 'ball_in_hand' ||
        (ts.turnPhase === 'bot_thinking' &&
          (botHasBallInHandRef.current || behindHeadstring))
      ) {
        const cue = ballsRef.current.find((b) => b.id === 0);
        if (cue && !isValidCuePlacement(cue.x, cue.y, ballsRef.current, behindHeadstring)) {
          const safe = findNearestValidCueSpot(cue.x, cue.y, ballsRef.current, behindHeadstring);
          cue.x = safe.x;
          cue.y = safe.y;
        }
        ballInHandValidRef.current = true;
      }

      const store = useGameStore.getState();
      const progStore = useProgressionStore.getState();
      const angle = overrideAngle ?? aimAngleRef.current;
      const sx = overrideSpinX ?? ts.spinX;
      const sy = overrideSpinY ?? ts.spinY;

      if (!isBotTurn(ts.currentPlayer) && ts.playKind !== 'practice') {
        const limit = Math.max(1, store.shotTimeLimitSec);
        const ratioUsed = Math.max(0, Math.min(1, 1 - shotRemainingRef.current / limit));
        shotRatioAccumRef.current += ratioUsed;
        shotRatioCountRef.current += 1;

        const requiresCall =
          ts.playKind !== 'challenge' &&
          (ts.playKind === 'championship' && championship
            ? requiresChampionshipPocketCall({
                pocketCallMode: championship.pocketCallMode,
                gameType: championship.gameType,
                balls: ballsRef.current,
                playerGroup: ts.playerGroups[ts.currentPlayer],
                isBreak: ts.isBreak,
              })
            : mode.requiresPocketCall(
                ballsRef.current,
                ts.playerGroups[ts.currentPlayer],
                ts.isBreak,
                ruleSet,
                stage?.winCondition
              ));

        if (requiresCall && store.calledPocketId === null) {
          if (ts.playKind === 'championship') {
            pullBackRef.current = 0;
            spaceChargeRef.current = { active: false, power: 0 };
            soundEngine.playUiTap();
            triggerHaptic('light', progStore.settings.hapticsEnabled);
            triggerTapPromptPulse();
            return;
          }
          if (progStore.settings.autoCallPocket) {
            const cue = ballsRef.current.find((b) => b.id === 0);
            if (cue) {
              const legalIds = mode.getLegalTargetIds(
                ballsRef.current,
                ts.playerGroups[ts.currentPlayer],
                ts.isBreak
              );
              const inferred = inferRealisticCalledPocket(
                cue,
                ballsRef.current,
                angle,
                legalIds
              );
              if (inferred !== null) {
                store.setCalledPocketId(inferred);
              }
            }
          }
        }
      }

      lastFiredSpinRef.current = { x: sx, y: sy };
      telemetryRef.current = createEmptyTelemetry();
      strikeAnimRef.current = 1;

      const ev = strikeCueBall(
        ballsRef.current,
        { angle, power, spinX: sx, spinY: sy },
        cueSkin.power,
        cueSkin.spin
      );

      if (ev) {
        soundEngine.playCueStrike(power);
        triggerHaptic(power > 0.72 ? 'heavy' : 'medium', progStore.settings.hapticsEnabled);
      }

      pullBackRef.current = 0;
      turnStateRef.current.turnPhase = 'shooting';
      store.setTurnPhase('shooting');
    },
    [cueSkin.power, cueSkin.spin, isBotTurn, mode, ruleSet, stage, championship, triggerTapPromptPulse]
  );

  // Bot turn orchestration & visible human-like choreography
  // Shows: cue-ball hand placement glide -> stick scan/rotation -> spin adjustment -> pullback -> strike
  useEffect(() => {
    if (isPaused) return;
    if (game.turnPhase !== 'bot_thinking') return;

    const currentBalls = ballsRef.current;
    const botGroup = game.playerGroups[1];
    const cue = currentBalls.find((b) => b.id === 0);
    const mustStayBehindHeadstring =
      game.playKind !== 'practice' && (game.isBreak || game.kitchenOnly);
    const hasBallInHand =
      botHasBallInHandRef.current ||
      Boolean(cue?.pocketed) ||
      (mustStayBehindHeadstring &&
        Boolean(cue && !isValidCuePlacement(cue.x, cue.y, currentBalls, true)));

    let cancelled = false;
    const abortCtrl = new AbortController();

    const startChoreography = (plan: BotTurnPlan) => {
      if (cancelled || abortCtrl.signal.aborted) return;

      const store = useGameStore.getState();
      const safeShotAngle = Number.isFinite(plan.shot.angle) ? plan.shot.angle : aimAngleRef.current;

      const safeRefineAngle = Number.isFinite(plan.refineStartAngle)
        ? plan.refineStartAngle
        : safeShotAngle;
      const safeShotPower = Number.isFinite(plan.shot.power)
        ? Math.max(0.15, Math.min(1, plan.shot.power))
        : 0.55;
      const safeSpinX = Number.isFinite(plan.shot.spinX) ? plan.shot.spinX : 0;
      const safeSpinY = Number.isFinite(plan.shot.spinY) ? plan.shot.spinY : 0;

      // Hard-enforce legal cue placement rules (including behind-headstring kitchen line)
      let validPlacement: BotTurnPlan['cuePlacement'] =
        plan.cuePlacement &&
        Number.isFinite(plan.cuePlacement.from.x) &&
        Number.isFinite(plan.cuePlacement.from.y) &&
        Number.isFinite(plan.cuePlacement.to.x) &&
        Number.isFinite(plan.cuePlacement.to.y)
          ? {
              from: { ...plan.cuePlacement.from },
              to: { ...plan.cuePlacement.to },
            }
          : undefined;

      if (validPlacement) {
        if (
          !isValidCuePlacement(
            validPlacement.to.x,
            validPlacement.to.y,
            ballsRef.current,
            mustStayBehindHeadstring
          )
        ) {
          validPlacement.to = findNearestValidCueSpot(
            validPlacement.to.x,
            validPlacement.to.y,
            ballsRef.current,
            mustStayBehindHeadstring
          );
        }
        if (
          !isValidCuePlacement(
            validPlacement.from.x,
            validPlacement.from.y,
            ballsRef.current,
            mustStayBehindHeadstring
          )
        ) {
          validPlacement.from = findNearestValidCueSpot(
            validPlacement.from.x,
            validPlacement.from.y,
            ballsRef.current,
            mustStayBehindHeadstring
          );
        }
      }

      const cueBall = ballsRef.current.find((b) => b.id === 0);
      if (
        !validPlacement &&
        cueBall &&
        mustStayBehindHeadstring &&
        !isValidCuePlacement(cueBall.x, cueBall.y, ballsRef.current, true)
      ) {
        const safeSpot = findNearestValidCueSpot(cueBall.x, cueBall.y, ballsRef.current, true);
        cueBall.pocketed = false;
        cueBall.sinking = false;
        cueBall.sinkProgress = 0;
        cueBall.sinkPocketId = null;
        cueBall.vx = 0;
        cueBall.vy = 0;
        cueBall.x = safeSpot.x;
        cueBall.y = safeSpot.y;
      }

      const botRequiresCall =
        game.playKind !== 'practice' &&
        game.playKind !== 'challenge' &&
        (game.playKind === 'championship' && championship
          ? requiresChampionshipPocketCall({
              pocketCallMode: championship.pocketCallMode,
              gameType: championship.gameType,
              balls: currentBalls,
              playerGroup: game.playerGroups[game.currentPlayer],
              isBreak: game.isBreak,
            })
          : mode.requiresPocketCall(
              currentBalls,
              game.playerGroups[game.currentPlayer],
              game.isBreak,
              ruleSet,
              stage?.winCondition
            ));

      let botCalledPocketId = botRequiresCall ? plan.calledPocketId : null;
      if (botRequiresCall && botCalledPocketId === null && cue) {
        const effectiveCue: Ball = validPlacement
          ? {
              ...cue,
              x: validPlacement.to.x,
              y: validPlacement.to.y,
              pocketed: false,
              sinking: false,
            }
          : cue;
        const legalIds = mode.getLegalTargetIds(
          currentBalls,
          game.playerGroups[game.currentPlayer],
          game.isBreak
        );
        botCalledPocketId =
          inferRealisticCalledPocket(effectiveCue, currentBalls, safeShotAngle, legalIds) ?? 2;
      }
      store.setCalledPocketId(botCalledPocketId);

      if (plan.isPushOut && game.pushOutAvailable && !store.isPushOutShot) {
        store.togglePushOutShot();
      }

      const { timings } = plan;
      if (validPlacement && cueBall) {
        cueBall.pocketed = false;
        cueBall.sinking = false;
        cueBall.sinkProgress = 0;
        cueBall.sinkPocketId = null;
        cueBall.vx = 0;
        cueBall.vy = 0;
        cueBall.x = validPlacement.from.x;
        cueBall.y = validPlacement.from.y;
      }

      const startAngle = Number.isFinite(aimAngleRef.current) ? aimAngleRef.current : safeShotAngle;
      const filteredScans = plan.scanAngles.filter((a) => Number.isFinite(a));
      const scanList = filteredScans.length > 0 ? filteredScans : [safeShotAngle];
      const totalPlace = validPlacement ? timings.placeMs + timings.afterPlacePauseMs : 0;
      const totalScan = scanList.length * timings.scanStepMs;
      const totalRefine = timings.aimRefineMs;
      const totalSpin = timings.spinAdjustMs;
      const totalPull = timings.pullbackMs;
      const totalHold = timings.preStrikeHoldMs;

      const tScanEnd = totalPlace + totalScan;
      const tRefineEnd = tScanEnd + totalRefine;
      const tSpinEnd = tRefineEnd + totalSpin;
      const tPullEnd = tSpinEnd + totalPull;
      const tTotalEnd = tPullEnd + totalHold;

      let lastSpinSetX = 0;
      let lastSpinSetY = 0;
      let startedAt: number | null = null;

      const stepChoreography = (now: number) => {
        if (cancelled || abortCtrl.signal.aborted) return;
        const curPhase = useGameStore.getState().turnPhase;
        if (curPhase !== 'bot_thinking') {
          botPlacingBallRef.current = false;
          return;
        }

        if (startedAt === null) {
          startedAt = now;
        }
        const elapsed = Math.max(0, now - startedAt);

        // Phase 1: Smoothly glide cue ball into placement with faint hand icon
        if (validPlacement && cueBall && elapsed < totalPlace) {
          botPlacingBallRef.current = true;
          const placeProgress = Math.max(0, Math.min(1, elapsed / Math.max(1, timings.placeMs)));
          const eased = easeInOutCubic(placeProgress);
          cueBall.x =
            validPlacement.from.x +
            (validPlacement.to.x - validPlacement.from.x) * eased;
          cueBall.y =
            validPlacement.from.y +
            (validPlacement.to.y - validPlacement.from.y) * eased;
          ballInHandValidRef.current = true;
          pullBackRef.current = 0;
          botAnimFrameRef.current = window.requestAnimationFrame(stepChoreography);
          return;
        }

        // Snap cue ball cleanly at destination once placement finishes
        if (validPlacement && cueBall) {
          cueBall.x = validPlacement.to.x;
          cueBall.y = validPlacement.to.y;
          botPlacingBallRef.current = false;
        }

        // Phase 2: Scan candidate angles (cue stick rotates visibly across real targets)
        if (elapsed < tScanEnd) {
          const scanElapsed = Math.max(0, elapsed - totalPlace);
          const segIdx = Math.max(
            0,
            Math.min(
              scanList.length - 1,
              Math.floor(scanElapsed / Math.max(1, timings.scanStepMs))
            )
          );
          const segT = easeInOutCubic(
            (scanElapsed - segIdx * timings.scanStepMs) / Math.max(1, timings.scanStepMs)
          );
          const fromAng = segIdx === 0 ? startAngle : scanList[segIdx - 1];
          const toAng = scanList[segIdx];
          aimAngleRef.current = lerpAngleShortest(fromAng, toAng, segT);
          pullBackRef.current = 0;
          botAnimFrameRef.current = window.requestAnimationFrame(stepChoreography);
          return;
        }

        // Phase 3: Rotate onto aim line and do subtle fine-tuning adjustment
        if (elapsed < tRefineEnd) {
          const refElapsed = Math.max(0, elapsed - tScanEnd);
          const refT = Math.max(0, Math.min(1, refElapsed / Math.max(1, totalRefine)));
          const lastScan = scanList[scanList.length - 1];
          if (refT < 0.58) {
            aimAngleRef.current = lerpAngleShortest(
              lastScan,
              safeRefineAngle,
              easeInOutCubic(refT / 0.58)
            );
          } else {
            aimAngleRef.current = lerpAngleShortest(
              safeRefineAngle,
              safeShotAngle,
              easeInOutCubic((refT - 0.58) / 0.42)
            );
          }
          pullBackRef.current = 0;
          botAnimFrameRef.current = window.requestAnimationFrame(stepChoreography);
          return;
        }

        aimAngleRef.current = safeShotAngle;

        // Phase 4: Dial cue tip spin visibly on the cue-ball spin selector
        if (elapsed < tSpinEnd) {
          const spinT = easeInOutCubic(Math.max(0, elapsed - tRefineEnd) / Math.max(1, totalSpin));
          const sx = Number((safeSpinX * spinT).toFixed(2));
          const sy = Number((safeSpinY * spinT).toFixed(2));
          if (sx !== lastSpinSetX || sy !== lastSpinSetY) {
            lastSpinSetX = sx;
            lastSpinSetY = sy;
            useGameStore.getState().setSpin(sx, sy);
          }
          pullBackRef.current = 0;
          botAnimFrameRef.current = window.requestAnimationFrame(stepChoreography);
          return;
        }

        if (lastSpinSetX !== safeSpinX || lastSpinSetY !== safeSpinY) {
          lastSpinSetX = safeSpinX;
          lastSpinSetY = safeSpinY;
          useGameStore.getState().setSpin(safeSpinX, safeSpinY);
        }

        // Phase 5: Smoothly pull cue stick back to match shot power
        if (elapsed < tPullEnd) {
          const pullT = easeInOutCubic(Math.max(0, elapsed - tSpinEnd) / Math.max(1, totalPull));
          pullBackRef.current = safeShotPower * pullT;
          botAnimFrameRef.current = window.requestAnimationFrame(stepChoreography);
          return;
        }

        pullBackRef.current = safeShotPower;

        // Phase 6: Brief pre-strike lock then fire shot
        if (elapsed < tTotalEnd) {
          botAnimFrameRef.current = window.requestAnimationFrame(stepChoreography);
          return;
        }

        botPlacingBallRef.current = false;
        fireShot(safeShotPower, safeShotAngle, safeSpinX, safeSpinY);
        botHasBallInHandRef.current = false;
      };

      botAnimFrameRef.current = window.requestAnimationFrame(stepChoreography);
    };

    if (tournament) {
      void computeTournamentBotShotAsync({
        balls: currentBalls,
        gameType: game.poolVariant,
        botGroup,
        tournamentIndex: tournament.index,
        roundIndex: game.activeTournamentRoundIndex,
        totalRounds: game.activeTournamentTotalRounds,
        botStyle: game.activeTournamentBotStyle,
        botRating: game.activeTournamentBotRating,
        isBreak: game.isBreak,
        pushOutAvailable: game.pushOutAvailable,
        hasBallInHand,
        kitchenOnly: mustStayBehindHeadstring,
        signal: abortCtrl.signal,
      }).then((botShotResult) => {
        if (cancelled || abortCtrl.signal.aborted) return;
        startChoreography(botShotResult.plan);
      });

      return () => {
        cancelled = true;
        abortCtrl.abort();
        botPlacingBallRef.current = false;
        if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
        if (botAnimFrameRef.current) window.cancelAnimationFrame(botAnimFrameRef.current);
      };
    }

    const planPromise = championship
      ? planChampionshipBotTurnAsync({
          balls: currentBalls,
          gameType: championship.gameType,
          botGroup,
          aiProfile: mapDifficultyToAIProfile(championshipDifficultyRef.current),
          isBreak: game.isBreak,
          pushOutAvailable: game.pushOutAvailable,
          hasBallInHand,
          kitchenOnly: mustStayBehindHeadstring,
          signal: abortCtrl.signal,
          frameBudgetMs: 5,
        })
      : planBotTurnAsync(
          {
            balls: currentBalls,
            gameType: game.poolVariant,
            botGroup,
            difficulty: game.botDifficulty,
            isBreak: game.isBreak,
            errorScale: stage ? stage.botErrorScale : 1,
            safetyEnabled: stage ? stage.safetyEnabled : true,
            snookerEnabled: stage ? stage.snookerEnabled : game.botDifficulty !== 'easy',
            ruleSet,
            pushOutAvailable: game.pushOutAvailable,
          },
          {
            hasBallInHand,
            kitchenOnly: mustStayBehindHeadstring,
            signal: abortCtrl.signal,
            frameBudgetMs: 5,
          }
        );

    void planPromise.then((plan) => {
      if (cancelled || abortCtrl.signal.aborted) return;
      startChoreography(plan);
    });

    return () => {
      cancelled = true;
      abortCtrl.abort();
      botPlacingBallRef.current = false;
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      if (botAnimFrameRef.current) window.cancelAnimationFrame(botAnimFrameRef.current);
    };
  }, [
    game.playKind,
    game.currentPlayer,
    game.turnPhase,
    game.playerGroups,
    game.botDifficulty,
    game.isBreak,
    game.kitchenOnly,
    game.pushOutAvailable,
    game.poolVariant,
    game.activeTournamentRoundIndex,
    game.activeTournamentTotalRounds,
    game.activeTournamentBotStyle,
    game.activeTournamentBotRating,
    stage,
    championship,
    tournament,
    ruleSet,
    mode,
    isPaused,
    fireShot,
  ]);

  // Bot decision when player played a 9-Ball push-out
  useEffect(() => {
    if (isPaused) return;
    if (game.turnPhase !== 'push_out_decision') return;
    if (!isBotTurn(game.currentPlayer)) return;

    pushOutTimerRef.current = window.setTimeout(() => {
      const accept = decideBotPushOutAccept(
        ballsRef.current,
        tournament ? 'hard' : game.botDifficulty,
        tournament ? game.activeTournamentBotStyle : undefined
      );
      championshipAdapterRef.current?.resolvePushOutDecision(accept);
      useGameStore.getState().resolvePushOutDecision(accept);
    }, 450);

    return () => {
      if (pushOutTimerRef.current) window.clearTimeout(pushOutTimerRef.current);
    };
  }, [
    isPaused,
    game.turnPhase,
    game.currentPlayer,
    game.botDifficulty,
    game.activeTournamentBotStyle,
    tournament,
    isBotTurn,
  ]);

  const triggerShotTimeout = useCallback(() => {
    if (timeoutLockRef.current) return;
    const store = useGameStore.getState();
    if (
      store.playKind === 'practice' ||
      (store.turnPhase !== 'aiming' &&
        store.turnPhase !== 'ball_in_hand' &&
        store.turnPhase !== 'bot_thinking')
    ) {
      return;
    }
    timeoutLockRef.current = true;
    if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    if (botAnimFrameRef.current) window.cancelAnimationFrame(botAnimFrameRef.current);
    botPlacingBallRef.current = false;

    const progStore = useProgressionStore.getState();
    soundEngine.playFoul();
    triggerHaptic('heavy', progStore.settings.hapticsEnabled);

    const activePlayer = store.currentPlayer;
    const opponent: 0 | 1 = activePlayer === 0 ? 1 : 0;
    const nextFoulsCommitted =
      !isBotTurn(activePlayer) ? store.foulsCommitted + 1 : store.foulsCommitted;
    if (!isBotTurn(activePlayer)) {
      userCommittedFoulRef.current = true;
    }

    const pocketedIds = ballsRef.current
      .filter((b) => b.pocketed && b.id !== 0)
      .map((b) => b.id);

    // Challenge timeout handling
    if (store.playKind === 'challenge' && challenge) {
      completeMatchWithResult({
        winner: 1,
        statusMessage: 'Time expired',
        winReason:
          challenge.timeLimitSec !== null
            ? `Rack timer (${challenge.timeLimitSec}s) expired before clearing target balls.`
            : 'Shot clock expired.',
        foulReason: 'Time out',
        assignedGroups: store.playerGroups,
        shotsTaken: store.shotsTaken,
        userPocketedCount: store.userPocketedCount,
        currentStreak: 0,
        maxStreak: store.maxStreak,
        pocketedIds,
        kitchenOnly: false,
        orderedIndex: store.orderedIndex,
        foulsCommitted: nextFoulsCommitted,
        consecutiveFouls: store.consecutiveFouls,
      });
      return;
    }

    // Solo skill challenge timeout handling (tours)
    if (stage && stage.winCondition.type !== 'match') {
      const wc = stage.winCondition;
      const nextShots = store.shotsTaken + 1;
      const immediateFail =
        wc.type === 'safety_stage' ||
        wc.type === 'break_and_run' ||
        wc.type === 'run_out' ||
        ('maxShots' in wc && nextShots >= wc.maxShots);

      if (immediateFail) {
        completeMatchWithResult({
          winner: 1,
          statusMessage: 'Shot clock expired',
          winReason: 'Shot clock expired before completing the shot.',
          foulReason: 'Shot clock foul',
          assignedGroups: store.playerGroups,
          shotsTaken: nextShots,
          userPocketedCount: store.userPocketedCount,
          currentStreak: 0,
          maxStreak: store.maxStreak,
          pocketedIds,
          kitchenOnly: false,
          orderedIndex: store.orderedIndex,
          foulsCommitted: nextFoulsCommitted,
          consecutiveFouls: store.consecutiveFouls,
        });
        return;
      }

      shotRemainingRef.current = store.shotTimeLimitSec;
      lastShownTimerSecRef.current = Math.ceil(store.shotTimeLimitSec);
      lastTickedSecRef.current = null;
      timeoutLockRef.current = false;

      turnStateRef.current.turnPhase = 'aiming';
      turnStateRef.current.isBreak = false;
      turnStateRef.current.shotsTaken = nextShots;
      turnStateRef.current.currentStreak = 0;

      store.syncAfterShot({
        currentPlayer: 0,
        playerGroups: store.playerGroups,
        isBreak: false,
        turnPhase: 'aiming',
        shotsTaken: nextShots,
        userPocketedCount: store.userPocketedCount,
        currentStreak: 0,
        maxStreak: store.maxStreak,
        pocketedIds,
        statusMessage: `Shot clock foul · ${'maxShots' in wc ? wc.maxShots - nextShots : 1} left`,
        foulMessage: 'Time out · Foul (-1 shot)',
        kitchenOnly: false,
        foulsCommitted: nextFoulsCommitted,
        shotTimerRemainingSec: store.shotTimeLimitSec,
      });
      return;
    }

    // Standard match / Tour / Championship / Tournament timeout -> Foul, opponent gets ball-in-hand
    const champTimeout =
      store.playKind === 'championship' && championshipAdapterRef.current
        ? championshipAdapterRef.current.recordTimeoutFoul(activePlayer)
        : null;

    const nextConsec: [number, number] = champTimeout
      ? champTimeout.consecutiveFouls
      : [
          store.consecutiveFouls[0] + (activePlayer === 0 ? 1 : 0),
          store.consecutiveFouls[1] + (activePlayer === 1 ? 1 : 0),
        ];

    const threeFoulLoss = champTimeout
      ? champTimeout.threeFoulLoss
      : Boolean(ruleSet.threeFoulsLoss && nextConsec[activePlayer] >= 3);

    if (threeFoulLoss) {
      if (
        ((stage && stage.winCondition.type === 'match') || store.playKind === 'tournament') &&
        store.raceTo > 1
      ) {
        const nextScore: [number, number] = [
          store.rackScore[0] + (opponent === 0 ? 1 : 0),
          store.rackScore[1] + (opponent === 1 ? 1 : 0),
        ];
        if (nextScore[0] < store.raceTo && nextScore[1] < store.raceTo) {
          const freshBalls = stage ? mode.createStageRack(stage) : mode.createQuickPlayRack();
          ballsRef.current = freshBalls;
          telemetryRef.current = createEmptyTelemetry();
          pointCueTowardRack(freshBalls);
          const nextBreaker = computeNextBreaker(nextScore);
          shotRemainingRef.current = store.shotTimeLimitSec;
          lastShownTimerSecRef.current = Math.ceil(store.shotTimeLimitSec);
          lastTickedSecRef.current = null;
          timeoutLockRef.current = false;
          botHasBallInHandRef.current = nextBreaker === 1;
          turnStateRef.current.currentPlayer = nextBreaker;
          turnStateRef.current.playerGroups = [null, null];
          turnStateRef.current.isBreak = true;
          turnStateRef.current.turnPhase = nextBreaker === 1 ? 'bot_thinking' : 'ball_in_hand';
          turnStateRef.current.kitchenOnly = false;
          turnStateRef.current.spinX = 0;
          turnStateRef.current.spinY = 0;
          store.advanceBossRack(
            opponent,
            nextBreaker,
            `Score ${nextScore[0]}–${nextScore[1]} · 3 fouls lost rack`
          );
          return;
        }
      }

      completeMatchWithResult({
        winner: opponent,
        statusMessage: '3 consecutive fouls · Loss',
        winReason: 'Lost rack after 3 consecutive fouls (shot clock expiry).',
        foulReason: '3 consecutive fouls',
        assignedGroups: store.playerGroups,
        shotsTaken: store.shotsTaken,
        userPocketedCount: store.userPocketedCount,
        currentStreak: 0,
        maxStreak: store.maxStreak,
        pocketedIds,
        kitchenOnly: false,
        orderedIndex: store.orderedIndex,
        foulsCommitted: nextFoulsCommitted,
        consecutiveFouls: nextConsec,
      });
      return;
    }

    // If the shot clock expired before the opening break was struck, the rack is still unbroken:
    // keep isBreak = true and restrict ball-in-hand behind the headstring (kitchenOnly = true).
    const stillBreak = champTimeout ? champTimeout.isBreak : store.isBreak;
    const kitchenOnly = champTimeout ? champTimeout.kitchenOnly : stillBreak;
    const cue = ballsRef.current.find((b) => b.id === 0);
    if (cue) {
      if (cue.pocketed || !isValidCuePlacement(cue.x, cue.y, ballsRef.current, kitchenOnly)) {
        const safe = findSafeCueSpawn(ballsRef.current, kitchenOnly);
        cue.pocketed = false;
        cue.sinking = false;
        cue.sinkProgress = 0;
        cue.x = safe.x;
        cue.y = safe.y;
      }
      ballInHandValidRef.current = isValidCuePlacement(
        cue.x,
        cue.y,
        ballsRef.current,
        kitchenOnly
      );
    }

    manualPocketCallRef.current = false;
    lastAutoPocketRef.current = null;
    shotRemainingRef.current = store.shotTimeLimitSec;
    lastShownTimerSecRef.current = Math.ceil(store.shotTimeLimitSec);
    lastTickedSecRef.current = null;
    timeoutLockRef.current = false;

    const nextBot = isBotTurn(opponent);
    const nextPhase = nextBot ? 'bot_thinking' : 'ball_in_hand';
    botHasBallInHandRef.current = nextBot;
    turnStateRef.current.currentPlayer = opponent;
    turnStateRef.current.isBreak = stillBreak;
    turnStateRef.current.turnPhase = nextPhase;
    turnStateRef.current.currentStreak = 0;
    turnStateRef.current.kitchenOnly = kitchenOnly;
    turnStateRef.current.spinX = 0;
    turnStateRef.current.spinY = 0;
    store.setSpin(0, 0);
    store.syncAfterShot({
      currentPlayer: opponent,
      playerGroups: store.playerGroups,
      isBreak: stillBreak,
      turnPhase: nextPhase,
      shotsTaken: store.shotsTaken,
      userPocketedCount: store.userPocketedCount,
      currentStreak: 0,
      maxStreak: store.maxStreak,
      pocketedIds,
      statusMessage: stillBreak
        ? `${store.playerNames[activePlayer]} timed out · Break behind line`
        : `${store.playerNames[activePlayer]} timed out · Ball in hand`,
      foulMessage: stillBreak
        ? 'Shot clock foul · Behind headstring'
        : 'Shot clock foul · Ball in hand',
      kitchenOnly,
      foulsCommitted: nextFoulsCommitted,
      consecutiveFouls: nextConsec,
      shotTimerRemainingSec: store.shotTimeLimitSec,
      calledPocketId: null,
    });
  }, [
    stage,
    ruleSet,
    mode,
    isBotTurn,
    computeNextBreaker,
    pointCueTowardRack,
    completeMatchWithResult,
  ]);

  const finalizeShot = useCallback(() => {
    if (turnStateRef.current.turnPhase !== 'shooting') return;
    const store = useGameStore.getState();
    const progStore = useProgressionStore.getState();
    const balls = ballsRef.current;
    const tel = telemetryRef.current;
    const nextShotsTaken = store.shotsTaken + 1;

    // ================= CHALLENGE SHOT EVALUATION =================
    if (store.playKind === 'challenge' && challenge) {
      const chRes = evaluateChallengeShot({
        challenge,
        runtime: challengeRuntimeRef.current,
        balls,
        telemetry: tel,
        spinX: lastFiredSpinRef.current.x,
        spinY: lastFiredSpinRef.current.y,
      });
      challengeRuntimeRef.current = chRes.nextState;

      let nextUserPocketed = store.userPocketedCount;
      let nextStreak = store.currentStreak;
      let nextMaxStreak = store.maxStreak;
      const pottedCount = tel.pocketedBallIds.length;
      if (!chRes.foul && pottedCount > 0) {
        nextUserPocketed += pottedCount;
        nextStreak += pottedCount;
        nextMaxStreak = Math.max(nextMaxStreak, nextStreak);
      } else {
        nextStreak = 0;
      }

      if (chRes.foul) {
        userCommittedFoulRef.current = true;
        soundEngine.playFoul();
        triggerHaptic('heavy', progStore.settings.hapticsEnabled);
      }

      const pocketedIds = balls
        .filter((b) => b.pocketed && b.id !== 0)
        .map((b) => b.id);

      if (!challenge.timeLimitSec) {
        shotRemainingRef.current = store.shotTimeLimitSec;
        lastShownTimerSecRef.current = Math.ceil(store.shotTimeLimitSec);
        lastTickedSecRef.current = null;
        timeoutLockRef.current = false;
      }

      if (chRes.finished) {
        turnStateRef.current.turnPhase = 'match_over';
        completeMatchWithResult({
          winner: chRes.won ? 0 : 1,
          statusMessage: chRes.statusMessage,
          winReason: chRes.failReason ?? challenge.goalText,
          foulReason: chRes.foul ? chRes.failReason : null,
          assignedGroups: store.playerGroups,
          shotsTaken: chRes.nextState.shotsTaken,
          userPocketedCount: nextUserPocketed,
          currentStreak: nextStreak,
          maxStreak: nextMaxStreak,
          pocketedIds,
          kitchenOnly: false,
          orderedIndex: store.orderedIndex,
          foulsCommitted: chRes.nextState.foulsCommitted,
          consecutiveFouls: store.consecutiveFouls,
        });
        return;
      }

      turnStateRef.current.currentPlayer = 0;
      turnStateRef.current.isBreak = false;
      turnStateRef.current.turnPhase = 'aiming';
      turnStateRef.current.shotsTaken = chRes.nextState.shotsTaken;
      turnStateRef.current.userPocketedCount = nextUserPocketed;
      turnStateRef.current.currentStreak = nextStreak;
      turnStateRef.current.maxStreak = nextMaxStreak;
      turnStateRef.current.kitchenOnly = false;
      turnStateRef.current.spinX = 0;
      turnStateRef.current.spinY = 0;

      store.setSpin(0, 0);
      store.syncAfterShot({
        currentPlayer: 0,
        playerGroups: store.playerGroups,
        isBreak: false,
        turnPhase: 'aiming',
        shotsTaken: chRes.nextState.shotsTaken,
        userPocketedCount: nextUserPocketed,
        currentStreak: nextStreak,
        maxStreak: nextMaxStreak,
        pocketedIds,
        statusMessage: chRes.statusMessage,
        foulMessage: null,
        kitchenOnly: false,
        foulsCommitted: chRes.nextState.foulsCommitted,
        shotTimerRemainingSec: challenge.timeLimitSec
          ? Math.ceil(shotRemainingRef.current)
          : store.shotTimeLimitSec,
      });
      return;
    }

    const evalRes =
      store.playKind === 'championship' && championship && championshipAdapterRef.current
        ? championshipAdapterRef.current.evaluateShot({
            balls,
            telemetry: tel,
            calledBall: null,
            calledPocket: store.calledPocketId,
            isPushOutShot: store.isPushOutShot,
          })
        : mode.evaluateTurn({
            playKind: store.playKind,
            balls,
            telemetry: tel,
            currentPlayer: store.currentPlayer,
            playerGroups: store.playerGroups,
            isBreak: store.isBreak,
            isPushOutShot: store.isPushOutShot,
            calledPocketId: store.calledPocketId,
            shotsTaken: nextShotsTaken,
            consecutiveFouls: store.consecutiveFouls,
            foulsCommitted: store.foulsCommitted,
            bankDoneInStage: bankDoneInStageRef.current,
            comboDoneInStage: comboDoneInStageRef.current,
            orderedIndex: store.orderedIndex,
            ruleSet,
            stageWinCondition: stage?.winCondition,
          });

    bankDoneInStageRef.current = evalRes.bankDoneAfterShot;
    comboDoneInStageRef.current = evalRes.comboDoneAfterShot;

    const wasHumanShooter = !isBotTurn(store.currentPlayer);
    let nextFoulsCommitted = store.foulsCommitted;
    if (!wasHumanShooter) {
      opponentTookTurnRef.current = true;
    } else if (evalRes.foul) {
      userCommittedFoulRef.current = true;
      nextFoulsCommitted += 1;
    }

    const pottedCount = tel.pocketedBallIds.length;
    let nextUserPocketed = store.userPocketedCount;
    let nextStreak = store.currentStreak;
    let nextMaxStreak = store.maxStreak;

    if (wasHumanShooter) {
      if (!evalRes.foul && pottedCount > 0) {
        nextUserPocketed += pottedCount;
        nextStreak += pottedCount;
        nextMaxStreak = Math.max(nextMaxStreak, nextStreak);
      } else if (evalRes.foul || pottedCount === 0) {
        nextStreak = 0;
      }
    }

    if (evalRes.foul) {
      soundEngine.playFoul();
      triggerHaptic('heavy', progStore.settings.hapticsEnabled);
    }

    const cue = balls.find((b) => b.id === 0);
    if (cue && (cue.pocketed || evalRes.ballInHand)) {
      const safe = findSafeCueSpawn(balls, evalRes.kitchenOnly);
      cue.pocketed = false;
      cue.sinking = false;
      cue.sinkProgress = 0;
      cue.sinkPocketId = null;
      cue.vx = 0;
      cue.vy = 0;
      cue.spinVx = 0;
      cue.spinVy = 0;
      cue.spinZ = 0;
      if (
        tel.cueScratched ||
        !isValidCuePlacement(cue.x, cue.y, balls, evalRes.kitchenOnly)
      ) {
        cue.x = safe.x;
        cue.y = safe.y;
      }
      ballInHandValidRef.current = isValidCuePlacement(
        cue.x,
        cue.y,
        balls,
        evalRes.kitchenOnly
      );
    }

    const pocketedIds = balls
      .filter((b) => b.pocketed && b.id !== 0)
      .map((b) => b.id);

    let statusMessage = evalRes.statusMessage;
    if (store.playKind === 'practice') {
      const remainingObject = balls.filter((b) => b.id !== 0 && !b.pocketed);
      if (remainingObject.length === 0 && !practiceRewardedInRackRef.current) {
        practiceRewardedInRackRef.current = true;
        const pracRes = progStore.claimPracticeRackReward();
        if (pracRes.awarded > 0) {
          soundEngine.playWin();
          statusMessage = `Rack cleared · +$${formatNumber(pracRes.awarded)} ($${formatNumber(pracRes.remainingToday)}/$${formatNumber(ECONOMY_CONFIG.practiceDailyCap)} left)`;
        } else {
          statusMessage = 'Rack cleared · Daily practice cap reached';
        }
      }
    }

    manualPocketCallRef.current = false;
    lastAutoPocketRef.current = null;
    shotRemainingRef.current = store.shotTimeLimitSec;
    lastShownTimerSecRef.current = Math.ceil(store.shotTimeLimitSec);
    lastTickedSecRef.current = null;
    timeoutLockRef.current = false;

    // Multi-rack match handling (Boss stages + Monte Carlo Royale Best-of-3 Final)
    if (
      evalRes.rackOver &&
      ((store.playKind === 'tour' && stage && stage.winCondition.type === 'match') ||
        store.playKind === 'tournament') &&
      store.raceTo > 1
    ) {
      const rackWinner: 0 | 1 = evalRes.rackWinner === 0 ? 0 : 1;
      const nextScore: [number, number] = [
        store.rackScore[0] + (rackWinner === 0 ? 1 : 0),
        store.rackScore[1] + (rackWinner === 1 ? 1 : 0),
      ];
      if (nextScore[0] < store.raceTo && nextScore[1] < store.raceTo) {
        const freshBalls = stage ? mode.createStageRack(stage) : mode.createQuickPlayRack();
        ballsRef.current = freshBalls;
        telemetryRef.current = createEmptyTelemetry();
        pullBackRef.current = 0;
        strikeAnimRef.current = 0;
        bankDoneInStageRef.current = false;
        comboDoneInStageRef.current = false;
        ballInHandValidRef.current = true;
        pointCueTowardRack(freshBalls);

        if (rackWinner === 0) {
          soundEngine.playWin();
        }
        const nextBreaker = computeNextBreaker(nextScore);
        const oppLabel = stage && stage.winCondition.type === 'match' ? stage.winCondition.botName : store.botName;
        botHasBallInHandRef.current = nextBreaker === 1;
        turnStateRef.current.currentPlayer = nextBreaker;
        turnStateRef.current.playerGroups = [null, null];
        turnStateRef.current.isBreak = true;
        turnStateRef.current.turnPhase = nextBreaker === 1 ? 'bot_thinking' : 'ball_in_hand';
        turnStateRef.current.kitchenOnly = false;
        turnStateRef.current.spinX = 0;
        turnStateRef.current.spinY = 0;
        store.advanceBossRack(
          rackWinner,
          nextBreaker,
          `Score ${nextScore[0]}–${nextScore[1]} · ${
            rackWinner === 0 ? 'You won rack' : `${oppLabel} won rack`
          }`
        );
        return;
      }
    }

    if (evalRes.rackOver) {
      turnStateRef.current.turnPhase = 'match_over';
      const winner: 0 | 1 = evalRes.rackWinner === 0 ? 0 : 1;
      completeMatchWithResult({
        winner,
        statusMessage,
        winReason: evalRes.winReason,
        foulReason: evalRes.foulReason,
        assignedGroups: evalRes.assignedGroups,
        shotsTaken: nextShotsTaken,
        userPocketedCount: nextUserPocketed,
        currentStreak: nextStreak,
        maxStreak: nextMaxStreak,
        pocketedIds,
        kitchenOnly: evalRes.kitchenOnly,
        orderedIndex: evalRes.nextOrderedIndex,
        foulsCommitted: nextFoulsCommitted,
        consecutiveFouls: evalRes.consecutiveFouls,
      });
      return;
    }

    const nextBot = isBotTurn(evalRes.nextPlayer);
    botHasBallInHandRef.current = nextBot && Boolean(evalRes.ballInHand);
    const nextPhase = evalRes.pushOutRespondPending
      ? 'push_out_decision'
      : nextBot
      ? 'bot_thinking'
      : evalRes.ballInHand
      ? 'ball_in_hand'
      : 'aiming';

    turnStateRef.current.currentPlayer = evalRes.nextPlayer;
    turnStateRef.current.playerGroups = evalRes.assignedGroups;
    turnStateRef.current.isBreak = false;
    turnStateRef.current.turnPhase = nextPhase;
    turnStateRef.current.shotsTaken = nextShotsTaken;
    turnStateRef.current.userPocketedCount = nextUserPocketed;
    turnStateRef.current.currentStreak = nextStreak;
    turnStateRef.current.maxStreak = nextMaxStreak;
    turnStateRef.current.kitchenOnly = evalRes.kitchenOnly;
    turnStateRef.current.spinX = 0;
    turnStateRef.current.spinY = 0;
    turnStateRef.current.orderedIndex = evalRes.nextOrderedIndex;

    store.setSpin(0, 0);
    store.syncAfterShot({
      currentPlayer: evalRes.nextPlayer,
      playerGroups: evalRes.assignedGroups,
      isBreak: false,
      turnPhase: nextPhase,
      shotsTaken: nextShotsTaken,
      userPocketedCount: nextUserPocketed,
      currentStreak: nextStreak,
      maxStreak: nextMaxStreak,
      pocketedIds,
      statusMessage,
      foulMessage: evalRes.foulReason,
      kitchenOnly: evalRes.kitchenOnly,
      orderedIndex: evalRes.nextOrderedIndex,
      foulsCommitted: nextFoulsCommitted,
      consecutiveFouls: evalRes.consecutiveFouls,
      shotTimerRemainingSec: store.shotTimeLimitSec,
      calledPocketId: null,
      pushOutAvailable: Boolean(evalRes.offerPushOut),
      isPushOutShot: false,
      pushOutRespondPending: Boolean(evalRes.pushOutRespondPending),
    });
  }, [
    mode,
    ruleSet,
    stage,
    championship,
    challenge,
    isBotTurn,
    computeNextBreaker,
    pointCueTowardRack,
    completeMatchWithResult,
  ]);

  // Main render + physics + shot clock loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let animId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let width = container.clientWidth;
    let height = container.clientHeight;

    const maxDpr =
      prog.settings.renderQuality === 'high'
        ? 2
        : prog.settings.renderQuality === 'medium'
        ? 1.5
        : 1;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(200, rect.width);
      height = Math.max(150, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);

    const loop = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
      lastTime = now;

      const ts = turnStateRef.current;

      if (!isPaused && !document.hidden) {
        // Always-on shot clock (runs identically for both human and bot turns)
        const isClockPaused =
          ts.playKind === 'practice' ||
          (ts.turnPhase !== 'aiming' &&
            ts.turnPhase !== 'ball_in_hand' &&
            ts.turnPhase !== 'bot_thinking');

        if (!isClockPaused && !timeoutLockRef.current) {
          const tick = stepShotTimer(
            shotRemainingRef.current,
            dt,
            false,
            false,
            lastTickedSecRef.current
          );
          shotRemainingRef.current = tick.remainingSec;

          const ceilSec = Math.ceil(tick.remainingSec);
          if (ceilSec !== lastShownTimerSecRef.current) {
            lastShownTimerSecRef.current = ceilSec;
            useGameStore.getState().setShotTimerRemainingSec(ceilSec);
          }
          if (tick.tickSecond !== null) {
            lastTickedSecRef.current = tick.tickSecond;
            soundEngine.playTimerTick(tick.tickSecond <= 2);
          }
          if (tick.hapticAtThree) {
            triggerHaptic('medium', prog.settings.hapticsEnabled);
          }
          if (tick.timedOut) {
            triggerShotTimeout();
          }
        }

        if (strikeAnimRef.current > 0) {
          strikeAnimRef.current = Math.max(0, strikeAnimRef.current - dt * 11);
        }

        if (
          spaceChargeRef.current.active &&
          (ts.turnPhase === 'aiming' || ts.turnPhase === 'ball_in_hand')
        ) {
          spaceChargeRef.current.power = Math.min(
            1,
            spaceChargeRef.current.power + dt * 0.85
          );
          pullBackRef.current = spaceChargeRef.current.power;
        }

        if (ts.turnPhase === 'shooting') {
          accumulator += dt;
          let stillActive = true;

          while (accumulator >= FIXED_DT) {
            const stepRes = stepPhysicsFrame(ballsRef.current, telemetryRef.current);
            stillActive = stepRes.active;

            for (const ev of stepRes.events) {
              if (ev.type === 'ball_hit') {
                soundEngine.playBallHit(ev.speed);
                if (ev.speed > 450) {
                  triggerHaptic('light', prog.settings.hapticsEnabled);
                }
              } else if (ev.type === 'cushion_hit') {
                soundEngine.playCushionHit(ev.speed);
              } else if (ev.type === 'pocket') {
                soundEngine.playPocketDrop();
                triggerHaptic('light', prog.settings.hapticsEnabled);
              }
            }

            accumulator -= FIXED_DT;
            if (!stillActive) {
              accumulator = 0;
              break;
            }
          }

          if (!stillActive) {
            finalizeShot();
          }
        } else {
          accumulator = 0;
        }
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const curTs = turnStateRef.current;
        const isProSetting = prog.settings.guideDifficulty === 'pro';
        const UNCAPPED_GUIDE_REACH = 2600;
        let maxGuideDistance = 0;
        let deflectionLength = 0;
        let showCushionBounce =
          !isProSetting &&
          !stage?.firstContactGuideOnly &&
          !tournament?.twist.hideCueBallPathGuide;

        if (!stage?.guideDisabled && !tournament?.twist.guideDisabled) {
          let baseGuide = UNCAPPED_GUIDE_REACH;
          let baseDeflect = 115;

          if (curTs.playKind === 'tournament' && tournament) {
            const gm = tournament.twist.guideMultiplier;
            if (isProSetting || gm < 0.999) {
              const userProCap = isProSetting ? 0.42 : 1;
              baseGuide = 880 * gm * userProCap;
              baseDeflect = 115 * gm * userProCap;
              showCushionBounce = showCushionBounce && gm >= 0.85;
            } else {
              baseGuide = UNCAPPED_GUIDE_REACH;
              baseDeflect = 115;
            }
          } else if (curTs.playKind === 'tour' && stage) {
            const gm = stage.guideMultiplier;
            if (isProSetting || gm < 0.999) {
              const userProCap = isProSetting ? 0.42 : 1;
              baseGuide = 880 * gm * userProCap;
              baseDeflect = 115 * gm * userProCap;
              showCushionBounce = showCushionBounce && gm >= 0.85;
            } else {
              baseGuide = UNCAPPED_GUIDE_REACH;
              baseDeflect = 115;
            }
          } else if (curTs.playKind === 'championship' && championship) {
            const gm = championship.guideMultiplier;
            if (isProSetting || gm < 0.999) {
              const userProCap = isProSetting ? 0.42 : 1;
              baseGuide = 880 * gm * userProCap;
              baseDeflect = 115 * gm * userProCap;
              showCushionBounce = showCushionBounce && gm >= 0.85;
            } else {
              baseGuide = UNCAPPED_GUIDE_REACH;
              baseDeflect = 115;
            }
          } else {
            baseGuide = isProSetting ? 340 : UNCAPPED_GUIDE_REACH;
            baseDeflect = isProSetting ? 42 : 115;
          }

          maxGuideDistance = baseGuide * cueSkin.aimLength;
          deflectionLength = baseDeflect * Math.min(1.35, cueSkin.aimLength);
        }

        const legalTargetIds = challenge
          ? challenge.targetBallIds
          : mode.getLegalTargetIds(
              ballsRef.current,
              curTs.playerGroups[curTs.currentPlayer],
              curTs.isBreak
            );

        let targetBallId: number | null = null;
        if (challenge?.type === 'ordered_pot' && challenge.orderedBallIds.length > 0) {
          targetBallId =
            challenge.orderedBallIds[challengeRuntimeRef.current.orderedIndex] ?? null;
        } else if (stage?.winCondition.type === 'run_out') {
          targetBallId = stage.winCondition.targetOrder[curTs.orderedIndex] ?? null;
        } else if (curTs.poolVariant === 'nineBall' && !curTs.isBreak) {
          targetBallId = legalTargetIds?.[0] ?? null;
        }

        const activeIsBot = isBotTurn(curTs.currentPlayer);
        const needsCallNow =
          curTs.playKind !== 'practice' &&
          curTs.playKind !== 'challenge' &&
          (curTs.playKind === 'championship' && championship
            ? requiresChampionshipPocketCall({
                pocketCallMode: championship.pocketCallMode,
                gameType: championship.gameType,
                balls: ballsRef.current,
                playerGroup: curTs.playerGroups[curTs.currentPlayer],
                isBreak: curTs.isBreak,
              })
            : mode.requiresPocketCall(
                ballsRef.current,
                curTs.playerGroups[curTs.currentPlayer],
                curTs.isBreak,
                ruleSet,
                stage?.winCondition
              ));
        const needsCallNowForHuman = needsCallNow && !activeIsBot;

        const cueBall = ballsRef.current.find((b) => b.id === 0);
        if (
          needsCallNowForHuman &&
          curTs.playKind !== 'championship' &&
          (curTs.turnPhase === 'aiming' || curTs.turnPhase === 'ball_in_hand') &&
          prog.settings.autoCallPocket &&
          !manualPocketCallRef.current &&
          cueBall &&
          !cueBall.pocketed
        ) {
          const inferred = inferRealisticCalledPocket(
            cueBall,
            ballsRef.current,
            aimAngleRef.current,
            legalTargetIds
          );
          if (inferred !== lastAutoPocketRef.current) {
            lastAutoPocketRef.current = inferred;
            useGameStore.getState().setCalledPocketId(inferred);
          }
        }

        const canAimPhase = curTs.turnPhase === 'aiming' || curTs.turnPhase === 'ball_in_hand';
        const showCueAndGuide =
          canAimPhase ||
          (curTs.turnPhase === 'bot_thinking' && !botPlacingBallRef.current) ||
          strikeAnimRef.current > 0.05;

        const isStartBreakKitchen =
          curTs.playKind !== 'practice' && (curTs.isBreak || curTs.kitchenOnly);

        const tr = renderPoolTable(ctx, width, height, {
          balls: ballsRef.current,
          tableSkin,
          ballSkin,
          cueSkin,
          targetBallId,
          legalTargetIds,
          forbiddenBallIds: challenge?.forbiddenBallIds ?? null,
          challengeTargetZone: challenge?.targetZone ?? null,
          challengeTargetPocketId: challenge?.targetPocketId ?? null,
          challengeOrderedBallIds:
            challenge && challenge.orderedBallIds.length > 0
              ? challenge.orderedBallIds
              : null,
          showPocketCallRings:
            needsCallNow &&
            (canAimPhase ||
              curTs.turnPhase === 'shooting' ||
              (activeIsBot && curTs.turnPhase === 'bot_thinking')),
          calledPocketId:
            activeIsBot
              ? useGameStore.getState().calledPocketId
              : curTs.playKind === 'championship'
              ? useGameStore.getState().calledPocketId
              : manualPocketCallRef.current
              ? useGameStore.getState().calledPocketId
              : null,
          firstContactOnly: Boolean(stage?.firstContactGuideOnly),
          showCushionBounce,
          hideCueBallPathGuide: Boolean(tournament?.twist.hideCueBallPathGuide),
          isAiming: canAimPhase,
          showCueAndGuide,
          aimAngle: Number.isFinite(aimAngleRef.current) ? aimAngleRef.current : 0,
          pullBackPower: Number.isFinite(pullBackRef.current) ? pullBackRef.current : 0,
          strikeAnimOffset: Number.isFinite(strikeAnimRef.current) ? strikeAnimRef.current : 0,
          spinX: Number.isFinite(curTs.spinX) ? curTs.spinX : 0,
          spinY: Number.isFinite(curTs.spinY) ? curTs.spinY : 0,
          maxGuideDistance,
          deflectionLength,
          isBreak: curTs.isBreak,
          ballInHand:
            (curTs.turnPhase === 'ball_in_hand' && pullBackRef.current < 0.03) ||
            botPlacingBallRef.current,
          kitchenOnly: isStartBreakKitchen,
          ballInHandValid: ballInHandValidRef.current,
          renderQuality: prog.settings.renderQuality,
          dpr,
        });

        transformRef.current = tr;
      }

      animId = window.requestAnimationFrame(loop);
    };

    animId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(animId);
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
    };
  }, [
    isPaused,
    tableSkin,
    ballSkin,
    cueSkin,
    prog.settings.guideDifficulty,
    prog.settings.renderQuality,
    prog.settings.hapticsEnabled,
    prog.settings.autoCallPocket,
    game.botDifficulty,
    stage,
    championship,
    tournament,
    challenge,
    mode,
    ruleSet,
    isBotTurn,
    finalizeShot,
    triggerShotTimeout,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const phase = turnStateRef.current.turnPhase;
      if (isPaused || (phase !== 'aiming' && phase !== 'ball_in_hand')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        aimAngleRef.current -= 0.015 * prog.settings.fineAimSensitivity;
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        aimAngleRef.current += 0.015 * prog.settings.fineAimSensitivity;
      } else if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        spaceChargeRef.current = { active: true, power: 0.08 };
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && spaceChargeRef.current.active) {
        e.preventDefault();
        const p = spaceChargeRef.current.power;
        spaceChargeRef.current = { active: false, power: 0 };
        pullBackRef.current = 0;
        const phase = turnStateRef.current.turnPhase;
        if (p >= 0.06 && (phase === 'aiming' || phase === 'ball_in_hand')) {
          fireShot(p);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isPaused, prog.settings.fineAimSensitivity, fireShot]);

  const clientToTable = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const availW = Math.max(100, rect.width);
    const availH = Math.max(100, rect.height);
    const scale = Math.min(availW / OUTER_WIDTH, availH / OUTER_HEIGHT);
    const offsetX = (rect.width - OUTER_WIDTH * scale) * 0.5;
    const offsetY = (rect.height - OUTER_HEIGHT * scale) * 0.5;
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    return {
      x: (lx - offsetX) / scale - RAIL_THICKNESS,
      y: (ly - offsetY) / scale - RAIL_THICKNESS,
    };
  };

  const handleCanvasPointer = (clientX: number, clientY: number) => {
    const ts = turnStateRef.current;
    const cue = ballsRef.current.find((b) => b.id === 0);
    if (!cue) return;
    const pt = clientToTable(clientX, clientY);

    if (ts.turnPhase === 'ball_in_hand' && pointerDragModeRef.current === 'move_cue') {
      const margin = BALL_RADIUS + 2;
      const behindHeadstring =
        ts.playKind !== 'practice' && (ts.isBreak || ts.kitchenOnly);
      const maxX = behindHeadstring ? HEAD_STRING_X : TABLE_WIDTH - margin;
      cue.x = Math.max(margin, Math.min(maxX, pt.x + cueGrabOffsetRef.current.x));
      cue.y = Math.max(margin, Math.min(TABLE_HEIGHT - margin, pt.y + cueGrabOffsetRef.current.y));
      ballInHandValidRef.current = isValidCuePlacement(
        cue.x,
        cue.y,
        ballsRef.current,
        behindHeadstring
      );
      return;
    }

    if (
      (ts.turnPhase === 'aiming' || ts.turnPhase === 'ball_in_hand') &&
      pointerDragModeRef.current === 'aim_absolute'
    ) {
      const dx = pt.x - cue.x;
      const dy = pt.y - cue.y;
      if (Math.hypot(dx, dy) > 4) aimAngleRef.current = Math.atan2(dy, dx);
    } else if (
      (ts.turnPhase === 'aiming' || ts.turnPhase === 'ball_in_hand') &&
      pointerDragModeRef.current === 'aim' &&
      aimPointerRef.current !== null
    ) {
      const prev = aimPointerRef.current;
      const now = performance.now();
      const pxDx = clientX - prev.x;
      const pxDy = clientY - prev.y;
      const pxStep = Math.hypot(pxDx, pxDy);
      if (pxStep < 0.25) return;

      if (!prev.moved && Math.hypot(clientX - prev.startX, clientY - prev.startY) >= 5) {
        prev.moved = true;
      }

      const prevPt = clientToTable(prev.x, prev.y);
      const dtMs = Math.max(4, Math.min(64, now - prev.time));
      prev.x = clientX;
      prev.y = clientY;
      prev.time = now;

      // Orbital relative drag around the cue ball:
      // - Dragging the cue stick moves the cue stick 1:1 with your finger (no inversion, no 180 flip)
      // - Dragging the aim line/target side moves the aim line 1:1 with your finger in all 360 directions
      const rx = (prevPt.x + pt.x) * 0.5 - cue.x;
      const ry = (prevPt.y + pt.y) * 0.5 - cue.y;
      const dist = Math.hypot(rx, ry);
      const dx = pt.x - prevPt.x;
      const dy = pt.y - prevPt.y;

      let rawDeltaAngle: number;
      if (dist >= 24) {
        const cross = rx * dy - ry * dx;
        const leverR = Math.max(dist, 95);
        rawDeltaAngle = cross / (dist * leverR);
      } else {
        const perp = -Math.sin(aimAngleRef.current) * dx + Math.cos(aimAngleRef.current) * dy;
        rawDeltaAngle = perp / 110;
      }

      // Speed-adaptive precision curve + sensitivity + reaction speed setting:
      // Slow finger movement stays ultra-precise; fast swipes react quickly across the table.
      const velocityPxPerMs = pxStep / dtMs;
      const speedCurve =
        velocityPxPerMs < 0.14
          ? 0.45 + (velocityPxPerMs / 0.14) * 0.35
          : Math.min(1.85, 0.8 + (velocityPxPerMs - 0.14) * 0.9);
      const reactionMult =
        prog.settings.aimSpeed === 'slow'
          ? 0.65
          : prog.settings.aimSpeed === 'fast'
          ? 1.5
          : 1.0;

      const deltaAngle = Math.max(
        -0.45,
        Math.min(0.45, rawDeltaAngle * speedCurve * prog.settings.fineAimSensitivity * reactionMult)
      );
      aimAngleRef.current += deltaAngle;
    }
  };

  const finishCueMoveIfInvalid = () => {
    const ts = turnStateRef.current;
    if (ts.turnPhase !== 'ball_in_hand' || pointerDragModeRef.current !== 'move_cue') return;
    const cue = ballsRef.current.find((b) => b.id === 0);
    if (!cue) return;
    const behindHeadstring =
      ts.playKind !== 'practice' && (ts.isBreak || ts.kitchenOnly);
    if (!isValidCuePlacement(cue.x, cue.y, ballsRef.current, behindHeadstring)) {
      const safe = findNearestValidCueSpot(cue.x, cue.y, ballsRef.current, behindHeadstring);
      cue.x = safe.x;
      cue.y = safe.y;
    }
    ballInHandValidRef.current = true;
  };

  const controlsDisabled =
    (game.turnPhase !== 'aiming' && game.turnPhase !== 'ball_in_hand') || isPaused;
  const p1Active = game.currentPlayer === 0;
  const p2Active = game.currentPlayer === 1;
  const leftHanded = prog.settings.leftHanded;
  const showShotClock = game.playKind !== 'practice';
  const clockUrgent =
    showShotClock && Math.ceil(game.shotTimerRemainingSec) <= 5;
  const isOpponentMatch =
    game.playKind !== 'practice' &&
    game.playKind !== 'challenge' &&
    (!stage || stage.winCondition.type === 'match');

  const behindKitchenLine =
    game.playKind !== 'practice' && (game.isBreak || game.kitchenOnly);

  const powerColumn = (
    <div className="z-10 h-full w-11 flex flex-col items-center justify-center gap-1 py-0.5 shrink-0">
      <PowerSlider
        disabled={controlsDisabled}
        cueSkin={cueSkin}
        onPowerChange={(p) => {
          pullBackRef.current = p;
        }}
        onReleaseShot={(p) => {
          fireShot(p);
        }}
      />
      <SpinSelector
        spinX={game.spinX}
        spinY={game.spinY}
        ballSkin={ballSkin}
        disabled={controlsDisabled}
        onChange={(x, y) => game.setSpin(x, y)}
      />
    </div>
  );

  const renderCenterAction = () => {
    if (
      isBotTurn(game.currentPlayer) &&
      activeRequiresPocketCall &&
      game.calledPocketId !== null &&
      (game.turnPhase === 'bot_thinking' || game.turnPhase === 'shooting') &&
      !isPaused
    ) {
      return (
        <div className="px-2.5 py-1 rounded-full bg-[#24130C]/90 border border-[#F05A1A]/50 text-[11px] font-semibold text-[#FDBA74] inline-flex items-center gap-1 whitespace-nowrap">
          <Target className="w-3 h-3 shrink-0" strokeWidth={2} />
          <span className="truncate max-w-[140px]">
            Calls {POCKETS[game.calledPocketId]?.name ?? 'pocket'}
          </span>
        </div>
      );
    }

    if (
      needsPocketCall &&
      game.calledPocketId === null &&
      (game.turnPhase === 'aiming' || game.turnPhase === 'ball_in_hand') &&
      !isPaused
    ) {
      return (
        <div
          className={`px-2.5 py-1 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-transform ${
            tapPromptPulse
              ? 'bg-[#F05A1A] border-[#F05A1A] text-white scale-105 shadow-md'
              : 'bg-[#24130C]/90 border-[#F05A1A]/55 text-[#FDBA74]'
          }`}
        >
          <Target className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          <span>Tap pocket</span>
        </div>
      );
    }

    if (game.turnPhase === 'ball_in_hand' && !isPaused && game.playKind !== 'practice') {
      return (
        <div className="px-2 py-0.5 h-large:px-2.5 h-large:py-1 rounded-full bg-[#24130C]/90 border border-[#F05A1A]/50 text-[10px] h-large:text-[11px] font-semibold text-[#FDBA74] inline-flex items-center gap-1 whitespace-nowrap max-w-[150px] sm:max-w-[240px]">
          <Hand className="w-3 h-3 shrink-0" strokeWidth={2} />
          <span className="truncate">
            {behindKitchenLine ? 'Break · Drag cue' : game.foulMessage ?? 'Ball in hand'}
          </span>
        </div>
      );
    }

    if (game.turnPhase === 'push_out_decision' && !isBotTurn(game.currentPlayer) && !isPaused) {
      return (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              championshipAdapterRef.current?.resolvePushOutDecision(true);
              game.resolvePushOutDecision(true);
            }}
            className="press-feedback min-h-[44px] min-w-[44px] px-3 rounded-full bg-[#F05A1A] text-white font-semibold text-[11px] sm:text-[12px] cursor-pointer whitespace-nowrap shadow-soft"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              championshipAdapterRef.current?.resolvePushOutDecision(false);
              game.resolvePushOutDecision(false);
            }}
            className="press-feedback min-h-[44px] min-w-[44px] px-3 rounded-full bg-black/60 border border-white/18 text-white font-semibold text-[11px] sm:text-[12px] cursor-pointer whitespace-nowrap shadow-soft"
          >
            Pass
          </button>
        </div>
      );
    }

    if (game.playKind === 'practice') {
      return (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              game.setTurnPhase('ball_in_hand');
            }}
            className="press-feedback min-h-[44px] min-w-[44px] px-3 rounded-full bg-black/55 hover:bg-black/70 border border-white/16 text-white text-[11px] sm:text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-soft whitespace-nowrap"
          >
            <Hand className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            Move cue
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              game.restartCurrentMatch();
            }}
            className="press-feedback min-h-[44px] min-w-[44px] px-3 rounded-full bg-black/55 hover:bg-black/70 border border-white/16 text-white text-[11px] sm:text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-soft whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            Re-rack
          </button>
        </div>
      );
    }

    if (
      game.pushOutAvailable &&
      (game.turnPhase === 'aiming' || game.turnPhase === 'ball_in_hand') &&
      !isBotTurn(game.currentPlayer) &&
      !isPaused
    ) {
      return (
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            game.togglePushOutShot();
          }}
          className={`press-feedback min-h-[44px] min-w-[44px] px-3 rounded-full text-[11px] sm:text-[12px] font-semibold shadow-soft whitespace-nowrap cursor-pointer border transition-colors ${
            game.isPushOutShot
              ? 'bg-[#F05A1A] border-[#F05A1A] text-white'
              : 'bg-black/55 border-white/16 text-white'
          }`}
        >
          {game.isPushOutShot ? 'Push-out on' : 'Push-out'}
        </button>
      );
    }

    if (game.foulMessage) {
      return (
        <div className="px-2.5 py-1 rounded-full bg-[#24130C]/90 border border-[#F05A1A]/50 text-[11px] font-semibold text-[#FDBA74] truncate max-w-[150px] sm:max-w-[220px]">
          {game.foulMessage}
        </div>
      );
    }

    if (
      needsPocketCall &&
      (game.turnPhase === 'aiming' || game.turnPhase === 'ball_in_hand' || game.turnPhase === 'shooting')
    ) {
      return (
        <div
          className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
            game.calledPocketId !== null
              ? 'bg-[#24130C]/90 border-[#F05A1A]/50 text-[#FDBA74]'
              : 'bg-black/55 border-white/16 text-white'
          }`}
        >
          <Target className="w-3 h-3 shrink-0" strokeWidth={2} />
          <span className="truncate max-w-[110px]">
            {game.calledPocketId !== null
              ? POCKETS[game.calledPocketId]?.name ?? 'Called'
              : 'Tap pocket'}
          </span>
        </div>
      );
    }

    if ((stage || tournament) && game.raceTo > 1) {
      return (
        <div className="px-2.5 py-1 rounded-full bg-black/60 border border-white/15 text-white text-[11px] font-semibold font-num whitespace-nowrap">
          Race {game.rackScore[0]}–{game.rackScore[1]} / {game.raceTo}
        </div>
      );
    }

    if (stage?.winCondition.type === 'run_out') {
      return (
        <div className="px-2.5 py-1 rounded-full bg-[#24130C]/90 border border-[#F05A1A]/50 text-[11px] font-semibold font-num text-[#FDBA74] whitespace-nowrap">
          Next #{stage.winCondition.targetOrder[game.orderedIndex] ?? '—'}
        </div>
      );
    }

    if (challenge) {
      return (
        <div className="px-2.5 py-1 rounded-full bg-black/55 border border-white/16 text-[11px] font-semibold text-white truncate max-w-[170px] sm:max-w-[240px]">
          Lv.{challenge.level} · {challenge.goalText}
        </div>
      );
    }

    return null;
  };

  const p1Badge = (
    <div
      className={`flex items-center gap-1 px-1.5 py-0.5 h-large:gap-1.5 h-large:px-2 h-large:py-1 rounded-full bg-black/55 shadow-soft min-w-0 transition-colors ${
        p1Active ? 'border-[1.5px] border-[#F05A1A] bg-black/72' : 'border border-white/14'
      }`}
    >
      <PlayerAvatarTimer
        label="P1"
        isActive={p1Active}
        showTimer={
          showShotClock &&
          p1Active &&
          (game.turnPhase === 'aiming' || game.turnPhase === 'ball_in_hand')
        }
        remainingSec={game.shotTimerRemainingSec}
        limitSec={game.shotTimeLimitSec}
      />
      <span className="text-[11px] h-large:text-[12px] font-semibold text-white/95 truncate max-w-[46px] sm:max-w-[78px] leading-none">
        {game.playerNames[0]}
      </span>
      {showShotClock && p1Active && (
        <span
          className={`text-[11px] h-large:text-[12px] font-bold font-num leading-none shrink-0 ${
            clockUrgent ? 'text-[#FB923C]' : 'text-white/75'
          }`}
        >
          {Math.max(0, Math.ceil(game.shotTimerRemainingSec))}s
        </span>
      )}
      {isOpponentMatch && (
        <div className="flex">
          <BallTray
            group={game.playerGroups[0]}
            pocketedIds={game.pocketedIds}
            ballSkin={ballSkin}
            poolVariant={game.poolVariant}
            isActivePlayer={p1Active}
          />
        </div>
      )}
    </div>
  );

  const p2Badge = isOpponentMatch ? (
    <div
      className={`flex items-center gap-1 px-1.5 py-0.5 h-large:gap-1.5 h-large:px-2 h-large:py-1 rounded-full bg-black/55 shadow-soft min-w-0 transition-colors ${
        p2Active ? 'border-[1.5px] border-[#F05A1A] bg-black/72' : 'border border-white/14'
      }`}
    >
      <div className="flex">
        <BallTray
          group={game.playerGroups[1]}
          pocketedIds={game.pocketedIds}
          ballSkin={ballSkin}
          poolVariant={game.poolVariant}
          isActivePlayer={p2Active}
        />
      </div>
      {showShotClock && p2Active && (
        <span
          className={`text-[11px] h-large:text-[12px] font-bold font-num leading-none shrink-0 ${
            clockUrgent ? 'text-[#FB923C]' : 'text-white/75'
          }`}
        >
          {Math.max(0, Math.ceil(game.shotTimerRemainingSec))}s
        </span>
      )}
      <span className="text-[11px] h-large:text-[12px] font-semibold text-white/95 truncate max-w-[46px] sm:max-w-[78px] leading-none">
        {game.playerNames[1]}
      </span>
      <PlayerAvatarTimer
        label={game.playKind === 'local_2p' ? 'P2' : getPlayerInitials(game.playerNames[1])}
        isActive={p2Active}
        showTimer={
          showShotClock &&
          p2Active &&
          (game.turnPhase === 'aiming' ||
            game.turnPhase === 'ball_in_hand' ||
            game.turnPhase === 'bot_thinking')
        }
        remainingSec={game.shotTimerRemainingSec}
        limitSec={game.shotTimeLimitSec}
      />
    </div>
  ) : null;

  const pauseButton = (
    <button
      type="button"
      onClick={() => {
        soundEngine.playUiTap();
        setPaused(true);
      }}
      aria-label="Pause match"
      className="press-feedback w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-black/55 hover:bg-black/75 border border-white/16 flex items-center justify-center text-white cursor-pointer shadow-soft shrink-0"
    >
      <Pause className="w-4 h-4 h-large:w-5 h-large:h-5" strokeWidth={1.75} />
    </button>
  );

  const centerActionNode = renderCenterAction();

  return (
    <div
      style={{ background: matchArenaBackground }}
      className="pool-game-screen h-dvh w-dvw bg-[#06080D] flex flex-col gap-1 sm:gap-1.5 safe-area-landscape overflow-hidden select-none relative"
    >
      {/* Compact Single-Row Top HUD Strip ABOVE the Table (never covers felt) */}
      <header className="z-20 w-full min-h-[30px] flex items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          {p1Badge}
        </div>

        <div className="flex items-center justify-center min-w-0 shrink">
          {centerActionNode}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 min-w-0">
          {p2Badge}
          {pauseButton}
        </div>
      </header>

      {/* Main Play Area: Left Thumb Rail | Maximized Pool Table Canvas | Right Thumb Rail */}
      <div className="flex-1 min-h-0 flex items-stretch gap-1.5 sm:gap-2 overflow-hidden">
        {leftHanded && powerColumn}

        <div ref={containerRef} className="z-0 relative flex-1 h-full min-w-0 overflow-hidden">
          {needsPocketCall &&
            game.calledPocketId === null &&
            (game.turnPhase === 'aiming' || game.turnPhase === 'ball_in_hand') &&
            !isPaused && (
              <div
                aria-live="polite"
                className={`pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full border shadow-lg inline-flex items-center gap-2 transition-transform duration-150 ${
                  tapPromptPulse
                    ? 'scale-110 bg-[#F05A1A] border-amber-200 text-white'
                    : 'bg-[#111111]/90 border-amber-300/75 text-white'
                }`}
              >
                <Target
                  className={`w-3.5 h-3.5 shrink-0 ${
                    tapPromptPulse ? 'text-white' : 'text-amber-300'
                  }`}
                  strokeWidth={2.4}
                />
                <span className="text-[12px] font-extrabold tracking-wide uppercase whitespace-nowrap">
                  Tap pocket
                </span>
              </div>
            )}
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              soundEngine.unlock();
              if (isPaused) return;
              if (game.turnPhase !== 'aiming' && game.turnPhase !== 'ball_in_hand') {
                return;
              }
              const pt = clientToTable(e.clientX, e.clientY);
              const cue = ballsRef.current.find((b) => b.id === 0);
              const distToCue =
                cue && !cue.pocketed ? Math.hypot(pt.x - cue.x, pt.y - cue.y) : Infinity;

              if (needsPocketCall) {
                let nearestPocket: (typeof POCKETS)[number] | null = null;
                let nearestPocketDist = Infinity;
                for (const p of POCKETS) {
                  const d = Math.hypot(pt.x - p.x, pt.y - p.y);
                  if (d <= p.visualRadius + 24 && d < nearestPocketDist) {
                    nearestPocket = p;
                    nearestPocketDist = d;
                  }
                }
                if (
                  nearestPocket &&
                  (game.turnPhase !== 'ball_in_hand' || nearestPocketDist <= distToCue)
                ) {
                  manualPocketCallRef.current = true;
                  game.setCalledPocketId(nearestPocket.id);
                  soundEngine.playUiTap();
                  triggerHaptic('light', prog.settings.hapticsEnabled);
                  return;
                }
              }

              const grabbedCue =
                game.turnPhase === 'ball_in_hand' &&
                cue &&
                !cue.pocketed &&
                distToCue <= BALL_RADIUS * 3.0;

              if (grabbedCue && cue) {
                pointerDragModeRef.current = 'move_cue';
                aimPointerRef.current = null;
                cueGrabOffsetRef.current = { x: cue.x - pt.x, y: cue.y - pt.y };
              } else if (e.pointerType === 'mouse') {
                pointerDragModeRef.current = 'aim_absolute';
                aimPointerRef.current = null;
              } else {
                pointerDragModeRef.current = 'aim';
                aimPointerRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  startX: e.clientX,
                  startY: e.clientY,
                  time: performance.now(),
                  moved: false,
                };
              }

              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore if synthetic
              }
              isPointerDraggingRef.current = true;
              if (pointerDragModeRef.current !== 'aim') {
                handleCanvasPointer(e.clientX, e.clientY);
              }
            }}
            onPointerMove={(e) => {
              if (!isPointerDraggingRef.current || isPaused) return;
              handleCanvasPointer(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              // Clean quick tap directly on an object ball aims right at that ball
              if (
                pointerDragModeRef.current === 'aim' &&
                aimPointerRef.current &&
                !aimPointerRef.current.moved
              ) {
                const pt = clientToTable(e.clientX, e.clientY);
                const cue = ballsRef.current.find((b) => b.id === 0 && !b.pocketed);
                if (cue) {
                  let tappedBall: Ball | null = null;
                  let bestDist = BALL_RADIUS * 2.4;
                  for (const b of ballsRef.current) {
                    if (b.id === 0 || b.pocketed) continue;
                    const d = Math.hypot(pt.x - b.x, pt.y - b.y);
                    if (d < bestDist) {
                      bestDist = d;
                      tappedBall = b;
                    }
                  }
                  if (tappedBall) {
                    aimAngleRef.current = Math.atan2(tappedBall.y - cue.y, tappedBall.x - cue.x);
                  }
                }
              }
              finishCueMoveIfInvalid();
              isPointerDraggingRef.current = false;
              pointerDragModeRef.current = null;
              aimPointerRef.current = null;
            }}
            onPointerCancel={() => {
              finishCueMoveIfInvalid();
              isPointerDraggingRef.current = false;
              pointerDragModeRef.current = null;
              aimPointerRef.current = null;
            }}
            className="block w-full h-full touch-none-canvas cursor-crosshair"
          />
        </div>

        {!leftHanded && powerColumn}
      </div>

     {/* Match Pause Modal: hero resume + action tiles */}
{(() => {
  const isTournament = game.playKind === 'tournament';
  const isBot = game.playKind === 'vs_bot';
  const fee = isBot ? entryFee(game.botDifficulty) : 0;
  const restartDisabled =
    isBot &&
    (!isTierUnlocked(prog.coins, game.botDifficulty) || prog.coins < fee);

  const quitLabels: Record<string, string> = {
    tour: 'tours',
    championship: 'championships',
    challenge: 'challenges',
    event: 'events',
  };

  const resume = () => {
    soundEngine.playUiTap();
    setPaused(false);
  };

  const quit = () => {
    soundEngine.playUiTap();
    if (isTournament) {
      prog.forfeitActiveTournamentMatch();
      game.navigate('tournaments');
    } else if (game.playKind === 'tour') {
      game.openTour(game.tourId);
    } else if (game.playKind === 'championship') {
      game.navigate('championships');
    } else if (game.playKind === 'challenge') {
      game.navigate('challenges');
    } else if (game.playKind === 'event') {
      game.navigate('events');
    } else {
      game.navigate('menu');
    }
  };

  const tile =
    'flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-2 ' +
    'text-xs font-semibold transition active:scale-95 ' +
    'disabled:opacity-40 disabled:active:scale-100';
  const neutral = `${tile} bg-neutral-100 text-neutral-900`;

  const icon = (d: string) => (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );

  return (
    <Modal
      open={paused && !orientationBlocked}
      onClose={resume}
      hideHeader
      zLayer="interrupt"
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={resume}
          className="flex min-h-[56px] w-full items-center justify-between rounded-2xl bg-neutral-950 px-4 text-white transition active:scale-[0.98]"
        >
          <span className="text-base font-bold">Resume match</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path d="M7 4l13 8-13 8z" />
            </svg>
          </span>
        </button>

        <div className={`grid gap-2 ${isTournament ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {!isTournament && (
            <button
              type="button"
              className={neutral}
              disabled={restartDisabled}
              onClick={() => {
                soundEngine.playUiTap();
                game.restartCurrentMatch();
              }}
            >
              {icon('M3 12a9 9 0 1 0 3-6.7M3 4v5h5')}
              <span>
                {isBot ? (
                  <>New <span className="text-[#16A34A]">{formatDollar(fee)}</span></>
                ) : (
                  'Restart rack'
                )}
              </span>
            </button>
          )}

          <button
            type="button"
            className={neutral}
            aria-pressed={!prog.settings.muted}
            onClick={() => {
              soundEngine.playUiTap();
              prog.toggleMute();
            }}
          >
            {icon(
              prog.settings.muted
                ? 'M11 5L6 9H3v6h3l5 4zM16 9l6 6M22 9l-6 6'
                : 'M11 5L6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12'
            )}
            <span>{prog.settings.muted ? 'Sound off' : 'Sound on'}</span>
          </button>

          <button type="button" className={`${tile} bg-red-50 text-red-600`} onClick={quit}>
            {icon('M10 4H5v16h5M14 8l4 4-4 4M18 12H9')}
            <span>
              {isTournament ? 'Forfeit & quit' : `Quit to ${quitLabels[game.playKind] ?? 'home'}`}
            </span>
          </button>
        </div>
      </div>
    </Modal>
  );
})()}
    </div>
  );
};
