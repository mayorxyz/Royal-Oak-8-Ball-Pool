import { selectGame } from '../../rules/index.js';
import { BALL_RADIUS, HEAD_STRING_X, TABLE_HEIGHT, TABLE_WIDTH } from '../core/constants';
import { respotBall } from '../core/rack';
import type { Ball, ShotTelemetry } from '../core/types';
import type { PlayerGroup, TurnOutcome } from './types';
import type { ChampionshipGameType } from './modesConfig';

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

export interface RulesEngineAdapter {
  gameType: ChampionshipGameType;
  state: RulesState;
  reset: (breaker?: 0 | 1) => void;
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

function inferCalledBallForShot(
  gameType: ChampionshipGameType,
  state: RulesState,
  balls: Ball[],
  telemetry: ShotTelemetry
): number | null {
  if (gameType === 'nineBall') {
    const lowest = state.remainingBalls[0] ?? 9;
    if (telemetry.pocketedBallIds.includes(9)) return 9;
    return lowest;
  }

  const p = state.currentPlayer;
  const groups = state.groups ?? [null, null];
  const myGroup = groups[p];
  const ownRemaining = myGroup
    ? state.remainingBalls.filter((b: number) =>
        myGroup === 'solids' ? b >= 1 && b <= 7 : b >= 9 && b <= 15
      )
    : [];
  const shootingForEight = !state.openTable && ownRemaining.length === 0;

  if (shootingForEight) return 8;

  if (telemetry.pocketedBallIds.length > 0) {
    if (state.openTable) {
      const nonEight = telemetry.pocketedBallIds.find((id) => id !== 8);
      if (nonEight !== undefined) return nonEight;
    } else if (myGroup) {
      const match = telemetry.pocketedBallIds.find((id) =>
        myGroup === 'solids' ? id >= 1 && id <= 7 : id >= 9 && id <= 15
      );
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
  breaker: 0 | 1 = 0
): RulesEngineAdapter {
  const mod = selectGame(gameType) as unknown as RulesGameModule;
  let state = mod.setup({ breaker });
  // Championship matches keep slop_counts off on 8-ball & follow WPA rules (with clean open break cushion check)
  if (state.config) {
    state.config.slop_counts = gameType === 'nineBall';
    state.config.bih_8ball_break_foul = 'anywhere';
  }

  return {
    gameType,
    get state() {
      return state;
    },
    reset(nextBreaker: 0 | 1 = 0) {
      state = mod.setup({ breaker: nextBreaker });
      if (state.config) {
        state.config.slop_counts = gameType === 'nineBall';
        state.config.bih_8ball_break_foul = 'anywhere';
      }
    },
    evaluateShot({ balls, telemetry, calledBall, calledPocket, isPushOutShot }) {
      const pocketedBalls = telemetry.pocketedBallIds.map((ballId) => ({
        ball: ballId,
        pocket: telemetry.pocketedBallPockets[ballId] ?? null,
      }));

      const inferredBall =
        calledBall ?? inferCalledBallForShot(gameType, state, balls, telemetry);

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
        calledPocket,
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

      const nextPlayer = (res.nextPlayer === 1 ? 1 : 0) as 0 | 1;
      const previousPlayer = shotEvents.shotType === 'break' ? state.breaker : nextPlayer;
      const ballInHand = Boolean(res.ballInHand);
      const kitchenOnly = res.ballInHand === 'behind_headstring';

      return {
        foul: res.foul,
        foulReason: res.foul ? res.message : null,
        ballInHand,
        kitchenOnly,
        nextPlayer,
        continueTurn: !res.foul && nextPlayer === previousPlayer && !res.gameOver,
        assignedGroups: toPlayerGroups(state.groups),
        consecutiveFouls: [state.fouls[0] ?? 0, state.fouls[1] ?? 0],
        rackOver: res.gameOver,
        rackWinner: res.winner === 0 ? 0 : res.winner === 1 ? 1 : null,
        winReason: res.gameOver ? res.message : null,
        statusMessage: res.message,
        nextOrderedIndex: 0,
        bankDoneAfterShot: false,
        comboDoneAfterShot: false,
        offerPushOut: Boolean((state as { pushOutAvailable?: boolean }).pushOutAvailable),
        pushOutRespondPending: Boolean((state as { awaitingPushOutDecision?: boolean }).awaitingPushOutDecision),
      };
    },
  };
}
