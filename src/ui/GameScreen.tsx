import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Hand,
  Pause,
  RotateCcw,
  Target,
} from 'lucide-react';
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
  respotBall,
} from '../core/rack';
import { stepShotTimer } from '../core/shotTimer';
import { Ball, ShotTelemetry } from '../core/types';
import { getBallSetSkin, getCueSkin, getTableSkin } from '../data/skins';
import { getWorldTableSkin } from '../data/worldTables';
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
  championshipBotPlaceCueBall,
  computeChampionshipBotShot,
  computeChampionshipDifficulty,
  computeChampionshipStars,
  countOpponentRemainingBalls,
  getChampionshipById,
  mapDifficultyToAIProfile,
} from '../modes/championships';
import { getLiveEventById } from '../modes/events';
import {
  computeTournamentBotShotAsync,
  getRoundLabel,
  getTournamentById,
  tournamentBotDecidePushOutAccept,
  tournamentBotPlaceCueBall,
} from '../modes/tournaments';
import {
  type RulesEngineAdapter,
  createRulesEngineAdapter,
} from '../modes/rulesEngineAdapter';
import { PlayerGroup } from '../modes/types';
import { renderPoolTable } from '../render/canvasRenderer';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { triggerHaptic } from '../utils/haptics';
import { BallTray } from './BallTray';
import { Button, Chip, Modal } from './components';
import { FineAimControl } from './FineAimControl';
import { PowerSlider } from './PowerSlider';
import { SpinSelector } from './SpinSelector';

interface PlayerAvatarTimerProps {
  label: string;
  isActive: boolean;
  showTimer: boolean;
  remainingSec: number;
  limitSec: number;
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
            stroke="#ECECEE"
            strokeWidth="2.5"
          />
          <circle
            cx="16"
            cy="16"
            r={radius}
            fill="none"
            stroke={urgent ? '#F05A1A' : '#111111'}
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
            : 'bg-[#F4F4F6] text-[#111111]'
        }`}
      >
        {label}
      </div>
    </div>
  );
};

export const GameScreen: React.FC = () => {
  const game = useGameStore();
  const prog = useProgressionStore();
  const paused = game.paused;
  const setPaused = game.setPaused;
  const [isPortrait, setIsPortrait] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth
  );

  useEffect(() => {
    const syncOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    syncOrientation();
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
    };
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
        ? generateChallenge(game.activeChallengeLevel)
        : undefined,
    [game.playKind, game.activeChallengeLevel]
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
    ? getWorldTableSkin(stage.tableSkinId)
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
  const pointerDragModeRef = useRef<'aim' | 'move_cue' | null>(null);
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
      championshipAdapterRef.current = createRulesEngineAdapter(championship.gameType, 0);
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
    bankDoneInStageRef.current = false;
    comboDoneInStageRef.current = false;
    userCommittedFoulRef.current = false;
    opponentTookTurnRef.current = false;
    practiceRewardedInRackRef.current = false;
    ballInHandValidRef.current = true;
    manualPocketCallRef.current = false;
    lastAutoPocketRef.current = null;

    const initialClock = useGameStore.getState().shotTimeLimitSec;
    shotRemainingRef.current = initialClock;
    lastShownTimerSecRef.current = Math.ceil(initialClock);
    lastTickedSecRef.current = null;
    timeoutLockRef.current = false;
    shotRatioAccumRef.current = 0;
    shotRatioCountRef.current = 0;

    setPaused(false);
    pointCueTowardRack(initialBalls);

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      if (pushOutTimerRef.current) window.clearTimeout(pushOutTimerRef.current);
      if (resultTimerRef.current) window.clearTimeout(resultTimerRef.current);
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

  const needsPocketCall =
    !isBotTurn(game.currentPlayer) &&
    game.playKind !== 'practice' &&
    game.playKind !== 'challenge' &&
    (championship
      ? !game.isBreak && championship.gameType === 'eightBall'
      : mode.requiresPocketCall(
          ballsRef.current,
          game.playerGroups[game.currentPlayer],
          game.isBreak,
          ruleSet,
          stage?.winCondition
        ));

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

      if (ts.turnPhase === 'ball_in_hand') {
        const cue = ballsRef.current.find((b) => b.id === 0);
        const behindHeadstring =
          ts.playKind !== 'practice' && ts.isBreak && ts.shotsTaken === 0;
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
          (championship
            ? !ts.isBreak && championship.gameType === 'eightBall'
            : mode.requiresPocketCall(
                ballsRef.current,
                ts.playerGroups[ts.currentPlayer],
                ts.isBreak,
                ruleSet,
                stage?.winCondition
              ));
        if (requiresCall && store.calledPocketId === null && progStore.settings.autoCallPocket) {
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
    [cueSkin.power, cueSkin.spin, isBotTurn, mode, ruleSet, stage, championship]
  );

  // Bot turn orchestration (think delay calibrated to mode; Tournament AI runs non-blocking async)
  useEffect(() => {
    if (paused) return;
    if (game.turnPhase !== 'bot_thinking') return;

    const currentBalls = ballsRef.current;
    const botGroup = game.playerGroups[1];

    const cue = currentBalls.find((b) => b.id === 0);
    if (cue && (cue.pocketed || game.foulMessage)) {
      const pos = tournament
        ? tournamentBotPlaceCueBall(
            currentBalls,
            game.poolVariant,
            botGroup,
            game.kitchenOnly
          )
        : championship
        ? championshipBotPlaceCueBall(
            currentBalls,
            championship.gameType,
            botGroup,
            game.kitchenOnly
          )
        : mode.botPlaceCueBall(currentBalls, botGroup, game.kitchenOnly);
      cue.pocketed = false;
      cue.sinking = false;
      cue.sinkProgress = 0;
      cue.sinkPocketId = null;
      cue.x = pos.x;
      cue.y = pos.y;
      cue.vx = 0;
      cue.vy = 0;
    }

    if (tournament) {
      const abortCtrl = new AbortController();
      const startedAt = Date.now();
      let cancelled = false;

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
        signal: abortCtrl.signal,
      }).then((botShotResult) => {
        if (cancelled || abortCtrl.signal.aborted) return;
        const store = useGameStore.getState();
        if (botShotResult.calledPocketId !== null) {
          store.setCalledPocketId(botShotResult.calledPocketId);
        }
        if (botShotResult.isPushOut && game.pushOutAvailable && !store.isPushOutShot) {
          store.togglePushOutShot();
        }
        aimAngleRef.current = botShotResult.shot.angle;
        pullBackRef.current = botShotResult.shot.power * 0.65;

        const elapsed = Date.now() - startedAt;
        const waitMs = Math.max(120, botShotResult.thinkDelayMs - elapsed);
        botTimerRef.current = window.setTimeout(() => {
          if (cancelled || abortCtrl.signal.aborted) return;
          fireShot(
            botShotResult.shot.power,
            botShotResult.shot.angle,
            botShotResult.shot.spinX,
            botShotResult.shot.spinY
          );
        }, waitMs);
      });

      return () => {
        cancelled = true;
        abortCtrl.abort();
        if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      };
    }

    let botShotResult: { shot: { angle: number; power: number; spinX: number; spinY: number }; calledPocketId: number | null; isPushOut?: boolean };
    let thinkDelayMs = 1000 + Math.random() * 1400;

    if (championship) {
      const aiProfile = mapDifficultyToAIProfile(championshipDifficultyRef.current);
      botShotResult = computeChampionshipBotShot({
        balls: currentBalls,
        gameType: championship.gameType,
        botGroup,
        aiProfile,
        isBreak: game.isBreak,
        pushOutAvailable: game.pushOutAvailable,
      });
      thinkDelayMs =
        aiProfile.thinkTimeMinMs +
        Math.random() * Math.max(0, aiProfile.thinkTimeMaxMs - aiProfile.thinkTimeMinMs);
    } else {
      botShotResult = mode.computeBotShot({
        balls: currentBalls,
        botGroup,
        difficulty: game.botDifficulty,
        isBreak: game.isBreak,
        errorScale: stage ? stage.botErrorScale : 1,
        safetyEnabled: stage
          ? stage.safetyEnabled
          : game.botDifficulty === 'hard' || game.botDifficulty === 'pro',
        snookerEnabled: stage ? stage.snookerEnabled : game.botDifficulty === 'pro',
        ruleSet,
        pushOutAvailable: game.pushOutAvailable,
      });
    }

    const store = useGameStore.getState();
    if (botShotResult.calledPocketId !== null) {
      store.setCalledPocketId(botShotResult.calledPocketId);
    }
    if (botShotResult.isPushOut && game.pushOutAvailable && !store.isPushOutShot) {
      store.togglePushOutShot();
    }

    aimAngleRef.current = botShotResult.shot.angle;
    pullBackRef.current = botShotResult.shot.power * 0.65;

    botTimerRef.current = window.setTimeout(() => {
      fireShot(
        botShotResult.shot.power,
        botShotResult.shot.angle,
        botShotResult.shot.spinX,
        botShotResult.shot.spinY
      );
    }, thinkDelayMs);

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, [
    game.turnPhase,
    game.playerGroups,
    game.botDifficulty,
    game.isBreak,
    game.foulMessage,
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
    mode,
    ruleSet,
    paused,
    fireShot,
  ]);

  // Bot decision when player played a 9-Ball push-out
  useEffect(() => {
    if (paused) return;
    if (game.turnPhase !== 'push_out_decision') return;
    if (!isBotTurn(game.currentPlayer)) return;

    pushOutTimerRef.current = window.setTimeout(() => {
      const accept = tournament
        ? tournamentBotDecidePushOutAccept(ballsRef.current, game.activeTournamentBotStyle)
        : mode.botDecidePushOutAccept?.(ballsRef.current, game.botDifficulty) ?? true;
      useGameStore.getState().resolvePushOutDecision(accept);
    }, 950);

    return () => {
      if (pushOutTimerRef.current) window.clearTimeout(pushOutTimerRef.current);
    };
  }, [
    paused,
    game.turnPhase,
    game.currentPlayer,
    game.botDifficulty,
    game.activeTournamentBotStyle,
    tournament,
    isBotTurn,
    mode,
  ]);

  const triggerShotTimeout = useCallback(() => {
    if (timeoutLockRef.current) return;
    const store = useGameStore.getState();
    if (
      store.playKind === 'practice' ||
      (store.turnPhase !== 'aiming' && store.turnPhase !== 'ball_in_hand')
    ) {
      return;
    }
    timeoutLockRef.current = true;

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

    // Standard match / Tour match timeout -> Foul, opponent gets ball-in-hand
    const nextConsec: [number, number] = [
      store.consecutiveFouls[0],
      store.consecutiveFouls[1],
    ];
    nextConsec[activePlayer] += 1;

    if (ruleSet.threeFoulsLoss && nextConsec[activePlayer] >= 3) {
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

    const kitchenOnly = false;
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
    store.setSpin(0, 0);
    store.syncAfterShot({
      currentPlayer: opponent,
      playerGroups: store.playerGroups,
      isBreak: false,
      turnPhase: nextBot ? 'bot_thinking' : 'ball_in_hand',
      shotsTaken: store.shotsTaken,
      userPocketedCount: store.userPocketedCount,
      currentStreak: 0,
      maxStreak: store.maxStreak,
      pocketedIds,
      statusMessage: `${store.playerNames[activePlayer]} timed out · Ball in hand`,
      foulMessage: 'Shot clock foul · Ball in hand',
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
      if (tel.cueScratched) {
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
          statusMessage = `Rack cleared · +${pracRes.awarded} coins (${pracRes.remainingToday}/${ECONOMY_CONFIG.practiceDailyCap} left)`;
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
    const nextPhase = evalRes.pushOutRespondPending
      ? 'push_out_decision'
      : nextBot
      ? 'bot_thinking'
      : evalRes.ballInHand
      ? 'ball_in_hand'
      : 'aiming';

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

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(200, rect.width);
      height = Math.max(150, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const ts = turnStateRef.current;

      if (!paused) {
        // Always-on shot clock (active while human is aiming or placing cue ball)
        const isClockPaused =
          ts.playKind === 'practice' ||
          (ts.turnPhase !== 'aiming' && ts.turnPhase !== 'ball_in_hand');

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
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        if (stage?.winCondition.type === 'run_out') {
          targetBallId = stage.winCondition.targetOrder[curTs.orderedIndex] ?? null;
        } else if (curTs.poolVariant === 'nineBall' && !curTs.isBreak) {
          targetBallId = legalTargetIds?.[0] ?? null;
        }

        const needsCallNow =
          !isBotTurn(curTs.currentPlayer) &&
          curTs.playKind !== 'practice' &&
          curTs.playKind !== 'challenge' &&
          (championship
            ? !curTs.isBreak && championship.gameType === 'eightBall'
            : mode.requiresPocketCall(
                ballsRef.current,
                curTs.playerGroups[curTs.currentPlayer],
                curTs.isBreak,
                ruleSet,
                stage?.winCondition
              ));

        const cueBall = ballsRef.current.find((b) => b.id === 0);
        if (
          needsCallNow &&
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
          curTs.turnPhase === 'bot_thinking' ||
          strikeAnimRef.current > 0.05;

        const isStartBreakKitchen =
          curTs.playKind !== 'practice' && curTs.isBreak && curTs.shotsTaken === 0;

        const tr = renderPoolTable(ctx, width, height, {
          balls: ballsRef.current,
          tableSkin,
          ballSkin,
          cueSkin,
          targetBallId,
          legalTargetIds,
          forbiddenBallIds: challenge?.forbiddenBallIds ?? null,
          challengeTargetZone: challenge?.targetZone ?? null,
          showPocketCallRings:
            needsCallNow &&
            (canAimPhase || curTs.turnPhase === 'shooting'),
          calledPocketId: manualPocketCallRef.current
            ? useGameStore.getState().calledPocketId
            : null,
          firstContactOnly: Boolean(stage?.firstContactGuideOnly),
          showCushionBounce,
          hideCueBallPathGuide: Boolean(tournament?.twist.hideCueBallPathGuide),
          isAiming: canAimPhase,
          showCueAndGuide,
          aimAngle: aimAngleRef.current,
          pullBackPower: pullBackRef.current,
          strikeAnimOffset: strikeAnimRef.current,
          spinX: curTs.spinX,
          spinY: curTs.spinY,
          maxGuideDistance,
          deflectionLength,
          isBreak: curTs.isBreak,
          ballInHand: curTs.turnPhase === 'ball_in_hand' && pullBackRef.current < 0.03,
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
    paused,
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
      if (paused || (phase !== 'aiming' && phase !== 'ball_in_hand')) return;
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
  }, [paused, prog.settings.fineAimSensitivity, fireShot]);

  const clientToTable = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const pad = 8;
    const availW = Math.max(100, rect.width - pad * 2);
    const availH = Math.max(100, rect.height - pad * 2);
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
        ts.playKind !== 'practice' && ts.isBreak && ts.shotsTaken === 0;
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

    if (ts.turnPhase === 'aiming' || ts.turnPhase === 'ball_in_hand') {
      const dx = pt.x - cue.x;
      const dy = pt.y - cue.y;
      if (Math.hypot(dx, dy) > 4) {
        aimAngleRef.current = Math.atan2(dy, dx);
      }
    }
  };

  const finishCueMoveIfInvalid = () => {
    const ts = turnStateRef.current;
    if (ts.turnPhase !== 'ball_in_hand' || pointerDragModeRef.current !== 'move_cue') return;
    const cue = ballsRef.current.find((b) => b.id === 0);
    if (!cue) return;
    const behindHeadstring =
      ts.playKind !== 'practice' && ts.isBreak && ts.shotsTaken === 0;
    if (!isValidCuePlacement(cue.x, cue.y, ballsRef.current, behindHeadstring)) {
      const safe = findNearestValidCueSpot(cue.x, cue.y, ballsRef.current, behindHeadstring);
      cue.x = safe.x;
      cue.y = safe.y;
    }
    ballInHandValidRef.current = true;
  };

  const controlsDisabled =
    (game.turnPhase !== 'aiming' && game.turnPhase !== 'ball_in_hand') || paused;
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
    game.playKind !== 'practice' && game.isBreak && game.shotsTaken === 0;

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
    if (game.turnPhase === 'ball_in_hand' && !paused && game.playKind !== 'practice') {
      return (
        <div className="px-2 py-0.5 h-large:px-2.5 h-large:py-1 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/35 text-[10px] h-large:text-[11px] font-semibold text-[#F05A1A] inline-flex items-center gap-1 h-large:gap-1.5 whitespace-nowrap max-w-[170px] h-large:max-w-[280px]">
          <Hand className="w-3 h-3 h-large:w-3.5 h-large:h-3.5 shrink-0" strokeWidth={2} />
          <span className="truncate">
            {behindKitchenLine ? 'Break behind line · Drag cue or aim' : game.foulMessage ?? 'Ball in hand · Drag cue or aim'}
          </span>
        </div>
      );
    }

    if (game.turnPhase === 'push_out_decision' && !isBotTurn(game.currentPlayer) && !paused) {
      return (
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              game.resolvePushOutDecision(true);
            }}
            className="press-feedback min-h-[38px] hit-expand px-3 rounded-full bg-[#F05A1A] text-white font-semibold text-[12px] cursor-pointer whitespace-nowrap shadow-soft"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              game.resolvePushOutDecision(false);
            }}
            className="press-feedback min-h-[38px] hit-expand px-3 rounded-full bg-white border border-[#ECECEE] text-[#111111] font-semibold text-[12px] cursor-pointer whitespace-nowrap shadow-soft"
          >
            Pass
          </button>
        </div>
      );
    }

    if (game.playKind === 'practice') {
      return (
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              game.setTurnPhase('ball_in_hand');
            }}
            className="press-feedback min-h-[38px] hit-expand px-3 rounded-full bg-white border border-[#ECECEE] text-[#111111] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-soft"
          >
            <Hand className="w-3.5 h-3.5" strokeWidth={1.75} />
            Move cue
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              game.restartCurrentMatch();
            }}
            className="press-feedback min-h-[38px] hit-expand px-3 rounded-full bg-white border border-[#ECECEE] text-[#111111] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-soft"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
            Re-rack
          </button>
        </div>
      );
    }

    if (
      game.pushOutAvailable &&
      (game.turnPhase === 'aiming' || game.turnPhase === 'ball_in_hand') &&
      !isBotTurn(game.currentPlayer) &&
      !paused
    ) {
      return (
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            game.togglePushOutShot();
          }}
          className={`press-feedback min-h-[38px] hit-expand px-3 rounded-full text-[12px] font-semibold shadow-soft whitespace-nowrap cursor-pointer border transition-colors ${
            game.isPushOutShot
              ? 'bg-[#F05A1A] border-[#F05A1A] text-white'
              : 'bg-white border-[#ECECEE] text-[#111111]'
          }`}
        >
          {game.isPushOutShot ? 'Push-out on' : 'Push-out'}
        </button>
      );
    }

    if (game.foulMessage) {
      return (
        <div className="px-2.5 py-1 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/35 text-[11px] font-semibold text-[#F05A1A] truncate max-w-[170px] sm:max-w-[240px]">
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
              ? 'bg-[#FFF1EA] border-[#F05A1A]/35 text-[#F05A1A]'
              : 'bg-white border-[#ECECEE] text-[#111111]'
          }`}
        >
          <Target className="w-3 h-3 shrink-0" strokeWidth={2} />
          <span className="truncate max-w-[120px]">
            {game.calledPocketId !== null
              ? POCKETS[game.calledPocketId]?.name ?? 'Called'
              : 'Tap pocket'}
          </span>
        </div>
      );
    }

    if ((stage || tournament) && game.raceTo > 1) {
      return (
        <div className="px-2.5 py-1 rounded-full bg-[#111111] text-white text-[11px] font-semibold font-num whitespace-nowrap">
          Race {game.rackScore[0]}–{game.rackScore[1]} / {game.raceTo}
        </div>
      );
    }

    if (stage?.winCondition.type === 'run_out') {
      return (
        <div className="px-2.5 py-1 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/35 text-[11px] font-semibold font-num text-[#F05A1A] whitespace-nowrap">
          Next #{stage.winCondition.targetOrder[game.orderedIndex] ?? '—'}
        </div>
      );
    }

    if (challenge) {
      return (
        <div className="px-2.5 py-1 rounded-full bg-white border border-[#ECECEE] text-[11px] font-semibold text-[#111111] truncate max-w-[180px] sm:max-w-[260px]">
          Lv.{challenge.level} · {challenge.goalText}
        </div>
      );
    }

    return null;
  };

  const pauseSubtitle = stage
    ? `${mode.shortLabel} · ${stage.title}`
    : tournament
    ? `${tournament.name} · ${getRoundLabel(
        game.activeTournamentTotalRounds,
        game.activeTournamentRoundIndex
      )} vs ${game.playerNames[1]}`
    : championship
    ? `${championship.name} · ${championship.tableSkin.name}`
    : liveEvent
    ? `${liveEvent.title} · ${liveEvent.cadenceLabel}`
    : activeClub
    ? `[${activeClub.tag}] ${activeClub.name}`
    : challenge
    ? `Level ${challenge.level} · ${challenge.goalText}`
    : `${game.playerNames[0]} vs ${game.playerNames[1]}`;

  const p1Badge = (
    <div
      className={`flex items-center gap-1 px-1.5 py-0.5 h-large:gap-1.5 h-large:px-2 h-large:py-1 rounded-full bg-white/95 shadow-soft min-w-0 transition-colors ${
        p1Active ? 'border-[1.5px] border-[#F05A1A]' : 'border border-[#ECECEE]'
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
      <span className="text-[11px] h-large:text-[12px] font-semibold text-[#111111] truncate max-w-[48px] h-large:max-w-[82px] leading-none">
        {game.playerNames[0]}
      </span>
      {showShotClock && p1Active && (
        <span
          className={`text-[11px] h-large:text-[12px] font-semibold font-num leading-none shrink-0 ${
            clockUrgent ? 'text-[#F05A1A]' : 'text-[#8A8A8E]'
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
      className={`flex items-center gap-1 px-1.5 py-0.5 h-large:gap-1.5 h-large:px-2 h-large:py-1 rounded-full bg-white/95 shadow-soft min-w-0 transition-colors ${
        p2Active ? 'border-[1.5px] border-[#F05A1A]' : 'border border-[#ECECEE]'
      }`}
    >
      {!isPortrait && (
        <div className="flex">
          <BallTray
            group={game.playerGroups[1]}
            pocketedIds={game.pocketedIds}
            ballSkin={ballSkin}
            poolVariant={game.poolVariant}
            isActivePlayer={p2Active}
          />
        </div>
      )}
      {showShotClock && p2Active && !isBotTurn(1) && (
        <span
          className={`text-[11px] h-large:text-[12px] font-semibold font-num leading-none shrink-0 ${
            clockUrgent ? 'text-[#F05A1A]' : 'text-[#8A8A8E]'
          }`}
        >
          {Math.max(0, Math.ceil(game.shotTimerRemainingSec))}s
        </span>
      )}
      <span className="text-[11px] h-large:text-[12px] font-semibold text-[#111111] truncate max-w-[48px] h-large:max-w-[82px] leading-none">
        {game.playerNames[1]}
      </span>
      <PlayerAvatarTimer
        label={game.playKind === 'local_2p' ? 'P2' : 'AI'}
        isActive={p2Active}
        showTimer={
          showShotClock &&
          p2Active &&
          !isBotTurn(1) &&
          (game.turnPhase === 'aiming' || game.turnPhase === 'ball_in_hand')
        }
        remainingSec={game.shotTimerRemainingSec}
        limitSec={game.shotTimeLimitSec}
      />
      {isPortrait && (
        <div className="flex">
          <BallTray
            group={game.playerGroups[1]}
            pocketedIds={game.pocketedIds}
            ballSkin={ballSkin}
            poolVariant={game.poolVariant}
            isActivePlayer={p2Active}
          />
        </div>
      )}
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
      className="press-feedback w-9 h-9 h-large:w-11 h-large:h-11 rounded-full bg-white border border-[#ECECEE] flex items-center justify-center text-[#111111] cursor-pointer shadow-soft shrink-0"
    >
      <Pause className="w-4 h-4 h-large:w-5 h-large:h-5" strokeWidth={1.75} />
    </button>
  );

  const centerActionNode = renderCenterAction();

  return (
    <div
      style={tournament ? { background: tournament.theme.arenaBackground } : undefined}
      className="pool-game-screen h-dvh w-dvw bg-[#F2F2F4] flex flex-col gap-1.5 safe-area-landscape overflow-hidden select-none relative"
    >
      {isPortrait ? (
        /* Portrait HUD (Two compact rows, zero crowding on 320-430px widths) */
        <header className="z-20 w-full flex flex-col gap-1.5 shrink-0">
          <div className="w-full flex items-center justify-between gap-2 min-h-[44px]">
            <div className="flex-1 min-w-0 flex items-center">{p1Badge}</div>
            {!isOpponentMatch && centerActionNode && (
              <div className="shrink-0">{centerActionNode}</div>
            )}
            {pauseButton}
          </div>

          {isOpponentMatch && (
            <div className="w-full flex items-center justify-between gap-2 min-h-[38px]">
              <div className="min-w-0 flex items-center">{p2Badge}</div>
              {centerActionNode && (
                <div className="shrink-0 flex items-center justify-end">{centerActionNode}</div>
              )}
            </div>
          )}
        </header>
      ) : (
        /* Landscape Compact Single-Row Top Strip ABOVE the Table */
        <header className="z-20 w-full min-h-[36px] h-large:min-h-[44px] flex items-center justify-between gap-1 h-large:gap-2 shrink-0">
          <div className="flex items-center min-w-0">{p1Badge}</div>

          <div className="flex items-center justify-center min-w-0 shrink">
            {centerActionNode}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
            {p2Badge}
            {pauseButton}
          </div>
        </header>
      )}

      {/* Table Canvas Row */}
      <div className="flex-1 min-h-0 flex items-stretch gap-1.5 sm:gap-2 overflow-hidden">
        {!isPortrait && !leftHanded && powerColumn}

        <div ref={containerRef} className="z-0 relative flex-1 h-full min-w-0 overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              soundEngine.unlock();
              if (paused) return;
              if (game.turnPhase !== 'aiming' && game.turnPhase !== 'ball_in_hand') {
                return;
              }
              const pt = clientToTable(e.clientX, e.clientY);
              const cue = ballsRef.current.find((b) => b.id === 0);
              const grabbedCue =
                game.turnPhase === 'ball_in_hand' &&
                cue &&
                !cue.pocketed &&
                Math.hypot(pt.x - cue.x, pt.y - cue.y) <= BALL_RADIUS * 3.0;

              if (grabbedCue && cue) {
                pointerDragModeRef.current = 'move_cue';
                cueGrabOffsetRef.current = { x: cue.x - pt.x, y: cue.y - pt.y };
              } else {
                if (needsPocketCall) {
                  const tappedPocket = POCKETS.find(
                    (p) => Math.hypot(pt.x - p.x, pt.y - p.y) <= p.visualRadius + 18
                  );
                  if (tappedPocket) {
                    manualPocketCallRef.current = true;
                    game.setCalledPocketId(tappedPocket.id);
                    soundEngine.playUiTap();
                    return;
                  }
                }
                pointerDragModeRef.current = 'aim';
              }

              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore if synthetic
              }
              isPointerDraggingRef.current = true;
              handleCanvasPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!isPointerDraggingRef.current || paused) return;
              handleCanvasPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              finishCueMoveIfInvalid();
              isPointerDraggingRef.current = false;
              pointerDragModeRef.current = null;
            }}
            onPointerCancel={() => {
              finishCueMoveIfInvalid();
              isPointerDraggingRef.current = false;
              pointerDragModeRef.current = null;
            }}
            className="block w-full h-full touch-none-canvas cursor-crosshair"
          />
        </div>

        {!isPortrait && leftHanded && powerColumn}
      </div>

      {/* Portrait Bottom Thumb Control Deck */}
      {isPortrait && (
        <div className="z-10 shrink-0 rounded-[20px] bg-white/95 border border-[#ECECEE] p-2.5 shadow-soft flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <FineAimControl
              orientation="horizontal"
              disabled={controlsDisabled}
              sensitivity={prog.settings.fineAimSensitivity}
              onAdjustAngle={(d) => {
                aimAngleRef.current += d;
              }}
            />

          </div>

          <PowerSlider
            orientation="horizontal"
            disabled={controlsDisabled}
            cueSkin={cueSkin}
            onPowerChange={(p) => {
              pullBackRef.current = p;
            }}
            onReleaseShot={(p) => {
              fireShot(p);
            }}
          />

          <div className="flex justify-center">
            <SpinSelector
              spinX={game.spinX}
              spinY={game.spinY}
              ballSkin={ballSkin}
              disabled={controlsDisabled}
              onChange={(x, y) => game.setSpin(x, y)}
            />
          </div>
        </div>
      )}

      {/* Unified Match Pause Modal */}
      <Modal
        open={paused}
        onClose={() => {
          soundEngine.playUiTap();
          setPaused(false);
        }}
        title="Match paused"
        subtitle={pauseSubtitle}
        headerBadge={<Chip variant="neutral">{game.shotsTaken} shots</Chip>}
        zLayer="interrupt"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-2.5">
          <Button
            variant="primary"
            fullWidth
            onClick={() => {
              soundEngine.playUiTap();
              setPaused(false);
            }}
          >
            Resume match
          </Button>
          {game.playKind !== 'tournament' && (
            <Button
              variant="secondary"
              fullWidth
              disabled={
                game.playKind === 'vs_bot' &&
                (!isTierUnlocked(prog.coins, game.botDifficulty) ||
                  prog.coins < entryFee(game.botDifficulty))
              }
              onClick={() => {
                soundEngine.playUiTap();
                game.restartCurrentMatch();
              }}
            >
              {game.playKind === 'vs_bot'
                ? `New match · ${entryFee(game.botDifficulty)} coins`
                : 'Restart rack'}
            </Button>
          )}
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              soundEngine.playUiTap();
              prog.toggleMute();
            }}
          >
            {prog.settings.muted
              ? 'Sound: Off '
              : 'Sound: On '}
          </Button>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              soundEngine.playUiTap();
              if (game.playKind === 'tournament') {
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
            }}
          >
            {game.playKind === 'tournament'
              ? 'Forfeit match & quit (counts as loss)'
              : `Quit to ${
                  game.playKind === 'tour'
                    ? 'tours'
                    : game.playKind === 'championship'
                    ? 'championships'
                    : game.playKind === 'challenge'
                    ? 'challenges'
                    : game.playKind === 'event'
                    ? 'events'
                    : 'home'
                }`}
          </Button>
        </div>
      </Modal>
    </div>
  );
};
