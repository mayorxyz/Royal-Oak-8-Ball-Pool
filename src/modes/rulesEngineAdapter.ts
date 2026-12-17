import { selectGame } from '../../rules/index.js';
import { BALL_RADIUS, HEAD_STRING_X, TABLE_HEIGHT, TABLE_WIDTH } from '../core/constants';
import { respotBall } from '../core/rack';
import type { Ball, ShotTelemetry } from '../core/types';
import type { PlayerGroup, TurnOutcome } from './types';
import type {
  ChampionshipGameType,
  ChampionshipPocketCallMode,
} from './modesConfig';

export interface RulesConfig {
  [key: string]: unknown;
}

export interface RulesState {
  game: string;
  config: RulesConfig;
  currentPlayer: 0 | 1;
  breaker: 0 | 1;
  groups?: [string | null, string | null];
  openTable?: boolean;
  isBreak: boolean;
  awaitingBreakDecision?: boolean;
  ballInHand: false | 'anywhere' | 'behind_headstring';
  remainingBalls: number[];
  fouls: [number, number];
  shotCount: number;
  gameOver: boolean;
  winner: number | null;
  [key: string]: unknown;
}

export interface PocketedBallEvent {
  ball: number;
  pocket: number | null;
  cushionsBeforePocket?: number;
}

export interface RulesShotEvents {
  firstContactBall?: number | null;
  pocketedBalls?: Array<number | PocketedBallEvent>;
  cushionAfterContact?: boolean;
  cueBallPocketed?: boolean;
  cueBallOffTable?: boolean;
  ballsOffTable?: number[];
  calledBall?: number | null;
  calledPocket?: number | null;
  shotType?: 'normal' | 'break' | 'push_out' | 'safety';
  breakCushionCount?: number;
  breakCueBallCushion?: boolean;
  breakBallsCrossedHeadstring?: number;
  opponentAccepts?: boolean | null;
  incomingChoice?: 'shoot' | 'pass' | null;
  eightOnBreakChoice?: 'rerack' | 'spot' | null;
}

export interface RulesShotResult {
  foul: boolean;
  foulType: string | null;
  ballInHand: false | 'anywhere' | 'behind_headstring';
  spotBalls: number[];
  nextPlayer: number;
  gameOver: boolean;
  winner: number | null;
  message: string;
}

export interface RulesGameModule {
  setup: (options?: { config?: Partial<RulesConfig>; breaker?: 0 | 1 }) => RulesState;
  rack: () => number[];
  resolveShot: (state: RulesState, rawEvents?: RulesShotEvents) => RulesShotResult;
  checkWin: (state: RulesState) => { gameOver: boolean; winner: number | null };
}

export interface RulesEngineAdapterOptions {
  pocketCallMode?: ChampionshipPocketCallMode;
}

export interface RulesTimeoutResult {
  threeFoulLoss: boolean;
  nextPlayer: 0 | 1;
  isBreak: boolean;
  kitchenOnly: boolean;
  consecutiveFouls: [number, number];
}

export interface RulesEngineAdapter {
  gameType: ChampionshipGameType;
  pocketCallMode: ChampionshipPocketCallMode;
  state: RulesState;
  reset: (breaker?: 0 | 1) => void;
  recordTimeoutFoul: (activePlayer?: 0 | 1) => RulesTimeoutResult;
  resolvePushOutDecision: (acceptTable: boolean) => void;
  evaluateShot: (params: {
    balls: Ball[];
    telemetry: ShotTelemetry;
    calledBall: number | null;
    calledPocket: number | null;
    isPushOutShot?: boolean;
  }) => TurnOutcome;
}

function toPlayerGroups(groups?: [string | null, string | null]): [PlayerGroup, PlayerGroup] {
  if (!groups) return [null, null];
  const mapGroup = (g: string | null): PlayerGroup => {
    if (g === 'solids') return 'solid';
    if (g === 'stripes') return 'stripe';
    return null;
  };
  return [mapGroup(groups[0]), mapGroup(groups[1])];
}

function isShootingForEight(state: RulesState): boolean {
  const p = state.currentPlayer;
  const groups = state.groups ?? [null, null];
  const myGroup = groups[p];
  if (!myGroup || state.openTable) return false;
  const ownRemaining = state.remainingBalls.filter((b: number) =>
    myGroup === 'solids' ? b >= 1 && b <= 7 : b >= 9 && b <= 15
  );
  return ownRemaining.length === 0;
}

function inferCalledBallForShot(
  gameType: ChampionshipGameType,
  state: RulesState,
  balls: Ball[],
  telemetry: ShotTelemetry,
  calledPocket: number | null
): number | null {
  if (gameType === 'nineBall') {
    const lowest = state.remainingBalls[0] ?? 9;
    if (telemetry.pocketedBallIds.includes(9)) return 9;
    return lowest;
  }

  const p = state.currentPlayer;
  const groups = state.groups ?? [null, null];
  const myGroup = groups[p];
  if (isShootingForEight(state)) return 8;

  if (telemetry.pocketedBallIds.length > 0) {
    const matchesCalledPocket = (id: number) =>
      calledPocket !== null &&
      calledPocket !== undefined &&
      telemetry.pocketedBallPockets[id] === calledPocket;

    if (state.openTable) {
      const nonEightCalled = telemetry.pocketedBallIds.find(
        (id) => id !== 8 && matchesCalledPocket(id)
      );
      if (nonEightCalled !== undefined) return nonEightCalled;
      const nonEight = telemetry.pocketedBallIds.find((id) => id !== 8);
      if (nonEight !== undefined) return nonEight;
    } else if (myGroup) {
      const isMyGroup = (id: number) =>
        myGroup === 'solids' ? id >= 1 && id <= 7 : id >= 9 && id <= 15;
      const matchCalled = telemetry.pocketedBallIds.find(
        (id) => isMyGroup(id) && matchesCalledPocket(id)
      );
      if (matchCalled !== undefined) return matchCalled;
      const match = telemetry.pocketedBallIds.find(isMyGroup);
      if (match !== undefined) return match;
    }
    return telemetry.pocketedBallIds[0];
  }

  if (telemetry.firstContactBallId !== null) return telemetry.firstContactBallId;
  const fallback = balls.find((b) => b.id !== 0 && !b.pocketed && !b.sinking);
  return fallback ? fallback.id : null;
}

function countBreakCushions(balls: Ball[], telemetry: ShotTelemetry): number {
  const touchedRailBalls = new Set<number>();
  for (const ev of telemetry.events) {
    if (ev.type === 'cushion_hit' && ev.ballA !== 0) {
      touchedRailBalls.add(ev.ballA);
    }
  }
  const crossedHeadstring = balls.filter(
    (b) => b.id !== 0 && !b.pocketed && b.x < HEAD_STRING_X
  ).length;
  return Math.max(touchedRailBalls.size, crossedHeadstring >= 4 ? 4 : 0);
}

function countBallsCrossedHeadstring(balls: Ball[]): number {
  return balls.filter((b) => b.id !== 0 && !b.pocketed && b.x < HEAD_STRING_X).length;
}

function detectBallsOffTable(balls: Ball[], telemetry: ShotTelemetry): number[] {
  const off: number[] = [];
  if (telemetry.ballOffTable) {
    for (const b of balls) {
      if (
        !b.pocketed &&
        !b.sinking &&
        (b.x < BALL_RADIUS - 2 ||
          b.x > TABLE_WIDTH - BALL_RADIUS + 2 ||
          b.y < BALL_RADIUS - 2 ||
          b.y > TABLE_HEIGHT - BALL_RADIUS + 2)
      ) {
        off.push(b.id);
      }
    }
  }
  return off;
}

export function createRulesEngineAdapter(
  gameType: ChampionshipGameType,
  breaker: 0 | 1 = 0,
  options: RulesEngineAdapterOptions = {}
): RulesEngineAdapter {
  const pocketCallMode: ChampionshipPocketCallMode = options.pocketCallMode ?? 'none';
  const mod = selectGame(gameType) as unknown as RulesGameModule;
  let state = mod.setup({ breaker });
  if (state.config) {
    state.config.slop_counts = pocketCallMode !== 'every_shot';
    state.config.bih_8ball_break_foul = 'anywhere';
  }

  return {
    gameType,
    pocketCallMode,
    get state() {
      return state;
    },
    reset(nextBreaker: 0 | 1 = 0) {
      state = mod.setup({ breaker: nextBreaker });
      if (state.config) {
        state.config.slop_counts = pocketCallMode !== 'every_shot';
        state.config.bih_8ball_break_foul = 'anywhere';
      }
    },
    recordTimeoutFoul(activePlayer?: 0 | 1) {
      const p: 0 | 1 = activePlayer ?? (state.currentPlayer === 1 ? 1 : 0);
      const opp: 0 | 1 = p === 0 ? 1 : 0;
      const nextFouls: [number, number] = [state.fouls[0] ?? 0, state.fouls[1] ?? 0];
      nextFouls[p] += 1;
      state.fouls = nextFouls;

      const threeFoulApplies =
        gameType === 'nineBall' || Boolean(state.config?.three_foul_rule_8ball);
      const threeFoulLoss = threeFoulApplies && nextFouls[p] >= 3;

      if (threeFoulLoss) {
        state.gameOver = true;
        state.winner = opp;
        state.currentPlayer = opp;
        state.ballInHand = false;
        return {
          threeFoulLoss: true,
          nextPlayer: opp,
          isBreak: false,
          kitchenOnly: false,
          consecutiveFouls: nextFouls,
        };
      }

      const stillBreak = Boolean(state.isBreak);
      state.currentPlayer = opp;
      state.isBreak = stillBreak;
      state.ballInHand = stillBreak ? 'behind_headstring' : 'anywhere';
      if ('pushOutAvailable' in state) state.pushOutAvailable = false;
      if ('awaitingPushOutDecision' in state) state.awaitingPushOutDecision = false;
      if ('pushOutMaker' in state) state.pushOutMaker = null;

      return {
        threeFoulLoss: false,
        nextPlayer: opp,
        isBreak: stillBreak,
        kitchenOnly: stillBreak,
        consecutiveFouls: nextFouls,
      };
    },
    resolvePushOutDecision(acceptTable: boolean) {
      const responder: 0 | 1 = state.currentPlayer === 1 ? 1 : 0;
      const pushMakerRaw = state.pushOutMaker;
      const pushMaker: 0 | 1 =
        pushMakerRaw === 0 || pushMakerRaw === 1
          ? pushMakerRaw
          : responder === 0
          ? 1
          : 0;
      state.currentPlayer = acceptTable ? responder : pushMaker;
      if ('awaitingPushOutDecision' in state) state.awaitingPushOutDecision = false;
      if ('pushOutMaker' in state) state.pushOutMaker = null;
      if ('pushOutAvailable' in state) state.pushOutAvailable = false;
      state.ballInHand = false;
    },
    evaluateShot({ balls, telemetry, calledBall, calledPocket, isPushOutShot }) {
      const pocketedBalls = telemetry.pocketedBallIds.map((ballId) => ({
        ball: ballId,
        pocket: telemetry.pocketedBallPockets[ballId] ?? null,
      }));

      const prevIsBreak = Boolean(state.isBreak);
      const previousPlayer = state.currentPlayer;
      const opp = (previousPlayer === 0 ? 1 : 0) as 0 | 1;

      const shootingForLastBefore =
        gameType === 'eightBall'
          ? isShootingForEight(state)
          : (state.remainingBalls[0] ?? 9) === 9;

      const callRequiredForShot =
        !prevIsBreak &&
        !isPushOutShot &&
        (pocketCallMode === 'every_shot' ||
          (pocketCallMode === 'last_ball' && shootingForLastBefore));

      if (state.config) {
        state.config.slop_counts = !callRequiredForShot;
      }

      // Pass -1 when a pocket call is required but missing so rules/eightBall never treats null as a free pass
      const effectiveCalledPocket = callRequiredForShot
        ? calledPocket ?? -1
        : calledPocket;

      const inferredBall =
        calledBall ??
        inferCalledBallForShot(gameType, state, balls, telemetry, effectiveCalledPocket);

      const breakCushionCount = state.isBreak ? countBreakCushions(balls, telemetry) : 0;
      const breakBallsCrossedHeadstring = state.isBreak
        ? countBallsCrossedHeadstring(balls)
        : 0;

      // On break shots in 2D physics, soft/medium breaks sometimes contact only 2-3 rails;
      // pass opponentAccepts: true so illegal breaks keep flow moving without halting on a modal.
      const shotEvents: RulesShotEvents = {
        firstContactBall: telemetry.firstContactBallId,
        pocketedBalls,
        cushionAfterContact: telemetry.railHitAfterContact || telemetry.pocketedBallIds.length > 0,
        cueBallPocketed: telemetry.cueScratched,
        ballsOffTable: detectBallsOffTable(balls, telemetry),
        calledBall: inferredBall,
        calledPocket: effectiveCalledPocket,
        shotType: state.isBreak ? 'break' : isPushOutShot ? 'push_out' : 'normal',
        breakCushionCount,
        breakBallsCrossedHeadstring,
        opponentAccepts: true,
        eightOnBreakChoice: 'spot',
      };

      const res = mod.resolveShot(state, shotEvents);

      if (res.spotBalls && res.spotBalls.length > 0) {
        for (const spotId of res.spotBalls) {
          respotBall(balls, spotId);
        }
      }

      let foul = res.foul;
      let foulReason = res.foul ? res.message : null;
      let nextPlayer = (res.nextPlayer === 1 ? 1 : 0) as 0 | 1;
      let ballInHand = Boolean(res.ballInHand);
      let kitchenOnly = res.ballInHand === 'behind_headstring';
      let rackOver = res.gameOver;
      let rackWinner: 0 | 1 | null =
        res.winner === 0 ? 0 : res.winner === 1 ? 1 : null;
      let winReason = res.gameOver ? res.message : null;
      let statusMessage = res.message;

      // Enforce called pocket on 9-Ball championship rules when pocketCallMode is active
      if (gameType === 'nineBall' && callRequiredForShot && !foul) {
        const nineEntry = pocketedBalls.find((pb) => pb.ball === 9);
        if (nineEntry) {
          const hitCalledPocket =
            effectiveCalledPocket !== null &&
            effectiveCalledPocket !== -1 &&
            nineEntry.pocket === effectiveCalledPocket;
          if (!hitCalledPocket) {
            if (shootingForLastBefore) {
              state.gameOver = true;
              state.winner = opp;
              foul = true;
              foulReason = '9-ball pocketed in wrong pocket';
              nextPlayer = opp;
              ballInHand = false;
              kitchenOnly = false;
              rackOver = true;
              rackWinner = opp;
              winReason = '9-ball pocketed in uncalled/wrong pocket. Opponent wins.';
              statusMessage = '9-ball in wrong pocket · Opponent wins';
            } else {
              respotBall(balls, 9);
              if (!state.remainingBalls.includes(9)) {
                state.remainingBalls = [...state.remainingBalls, 9].sort((a, b) => a - b);
              }
              state.gameOver = false;
              state.winner = null;
              state.currentPlayer = opp;
              nextPlayer = opp;
              rackOver = false;
              rackWinner = null;
              winReason = null;
              statusMessage = 'Uncalled pocket · 9-ball spotted, opponent shoots';
            }
          }
        } else if (!rackOver && pocketedBalls.length > 0) {
          const anyInCalledPocket =
            effectiveCalledPocket !== null &&
            effectiveCalledPocket !== -1 &&
            pocketedBalls.some((pb) => pb.pocket === effectiveCalledPocket);
          if (!anyInCalledPocket) {
            state.currentPlayer = opp;
            nextPlayer = opp;
            statusMessage = 'Uncalled pocket · Opponent to shoot';
          }
        }
      }

      if (
        gameType === 'eightBall' &&
        callRequiredForShot &&
        !foul &&
        !rackOver &&
        pocketedBalls.length > 0 &&
        nextPlayer !== previousPlayer
      ) {
        statusMessage = 'Uncalled pocket · Opponent to shoot';
      }

      return {
        foul,
        foulReason,
        ballInHand,
        kitchenOnly,
        nextPlayer,
        continueTurn: !foul && nextPlayer === previousPlayer && !rackOver,
        assignedGroups: toPlayerGroups(state.groups),
        consecutiveFouls: [state.fouls[0] ?? 0, state.fouls[1] ?? 0],
        rackOver,
        rackWinner,
        winReason,
        statusMessage,
        nextOrderedIndex: 0,
        bankDoneAfterShot: false,
        comboDoneAfterShot: false,
        offerPushOut: Boolean((state as { pushOutAvailable?: boolean }).pushOutAvailable),
        pushOutRespondPending: Boolean(
          (state as { awaitingPushOutDecision?: boolean }).awaitingPushOutDecision
        ),
      };
    },
  };
}
