/**
 * Cutthroat Pool Rules Engine (3 Players: 1-5, 6-10, 11-15)
 * Note: Cutthroat has no single governing standard; variants are flagged // TODO verify.
 */

import { createConfig } from './config.js';
import {
  buildShotResult,
  detectStandardFouls,
  getNextPlayerIndex,
  normalizeShotEvents,
  pickMostSevereFoul,
  uniqueBalls,
  updateFoulCounter,
  updateRemainingBalls,
} from './shared.js';

const PLAYER_GROUPS = [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15],
];

/**
 * Cutthroat 15-ball triangle rack:
 * - 1-ball at apex (index 0)
 * - 6-ball and 11-ball at back corners (indices 10 and 14)
 */
export function rack() {
  const slots = new Array(15);
  slots[0] = 1;
  slots[10] = 6;
  slots[14] = 11;
  const rest = [2, 3, 4, 5, 7, 8, 9, 10, 12, 13, 14, 15];
  let idx = 0;
  for (let i = 0; i < 15; i += 1) {
    if (slots[i] === undefined) {
      slots[i] = rest[idx++];
    }
  }
  return slots;
}

export function setup(options = {}) {
  const config = createConfig(options.config);
  const breaker = options.breaker ?? 0;
  return {
    game: 'cutthroat',
    config,
    playerCount: 3,
    currentPlayer: breaker,
    breaker,
    groups: PLAYER_GROUPS.map((g) => [...g]),
    eliminated: [false, false, false],
    fouls: [0, 0, 0],
    remainingBalls: Array.from({ length: 15 }, (_, i) => i + 1),
    isBreak: true,
    ballInHand: 'behind_headstring',
    shotCount: 0,
    gameOver: false,
    winner: null,
  };
}

export function checkWin(state) {
  if (state.gameOver) {
    return { gameOver: true, winner: state.winner ?? null };
  }
  const active = [0, 1, 2].filter((i) => !state.eliminated[i]);
  if (active.length === 1) {
    return { gameOver: true, winner: active[0] };
  }
  return { gameOver: false, winner: null };
}

function updateEliminations(state) {
  const remainingSet = new Set(state.remainingBalls);
  for (let i = 0; i < 3; i += 1) {
    if (!state.eliminated[i]) {
      const hasAny = state.groups[i].some((b) => remainingSet.has(b));
      if (!hasAny) {
        state.eliminated[i] = true;
      }
    }
  }
}

export function resolveShot(state, rawEvents = {}) {
  if (state.gameOver) {
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: [],
      nextPlayer: state.currentPlayer,
      gameOver: true,
      winner: state.winner,
      message: `Game already over. Player ${state.winner + 1} won.`,
    });
  }

  const config = state.config || createConfig();
  const events = normalizeShotEvents(rawEvents);
  const p = state.currentPlayer;
  state.shotCount += 1;

  const isBreakShot = state.isBreak || events.shotType === 'break';
  state.isBreak = false;

  const pocketedIds = events.pocketedBalls.map((e) => e.ball);
  const removedIds = uniqueBalls([...pocketedIds, ...events.ballsOffTable]);

  const fouls = detectStandardFouls(
    events,
    {
      validFirstBalls: state.remainingBalls,
      requireFirstContact: true,
      requireCushionOrPot: !isBreakShot,
    },
    config
  );

  if (isBreakShot && fouls.length === 0) {
    const breakOk = pocketedIds.length >= 1 || events.breakCushionCount >= 4;
    if (!breakOk) {
      fouls.push('no_cushion');
    }
  }

  const didFoul = fouls.length > 0;
  const foulType = pickMostSevereFoul(fouls);

  // Own balls pocketed stay down by default // TODO verify
  const spotBalls =
    didFoul && config.cutthroat_foul_mode === 'spot_on_foul'
      ? removedIds
      : uniqueBalls(events.ballsOffTable);

  state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
  updateEliminations(state);

  if (didFoul) {
    const foulUpdate = updateFoulCounter(state.fouls, p, true);
    state.fouls = foulUpdate.fouls;

    if (foulUpdate.threeConsecutive && config.cutthroat_three_foul_eliminates) {
      // TODO verify (no governing standard)
      state.eliminated[p] = true;
    }

    const activeAfterFoul = [0, 1, 2].filter((i) => !state.eliminated[i]);
    if (activeAfterFoul.length === 1) {
      const winner = activeAfterFoul[0];
      state.gameOver = true;
      state.winner = winner;
      return buildShotResult({
        foul: true,
        foulType:
          foulUpdate.threeConsecutive && config.cutthroat_three_foul_eliminates
            ? 'three_consecutive_fouls'
            : foulType,
        ballInHand: false,
        spotBalls,
        nextPlayer: winner,
        gameOver: true,
        winner,
        message: `Player ${winner + 1} is the last player standing and wins!`,
      });
    }

    const nextPlayer = getNextPlayerIndex(p, 3, state.eliminated);
    const ballInHand =
      config.cutthroat_foul_mode === 'bih_behind_headstring'
        ? 'behind_headstring'
        : 'anywhere'; // TODO verify
    state.currentPlayer = nextPlayer;
    state.ballInHand = ballInHand;

    const effectiveFoulType =
      foulUpdate.threeConsecutive && config.cutthroat_three_foul_eliminates
        ? 'three_consecutive_fouls'
        : foulType;

    return buildShotResult({
      foul: true,
      foulType: effectiveFoulType,
      ballInHand,
      spotBalls,
      nextPlayer,
      gameOver: false,
      winner: null,
      message: `Foul (${effectiveFoulType}). Player ${nextPlayer + 1} gets ball in hand.`,
    });
  }

  // Legal shot
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;

  const activePlayers = [0, 1, 2].filter((i) => !state.eliminated[i]);
  if (activePlayers.length === 1) {
    const winner = activePlayers[0];
    state.gameOver = true;
    state.winner = winner;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls,
      nextPlayer: winner,
      gameOver: true,
      winner,
      message: `Player ${winner + 1} is the last surviving player and wins!`,
    });
  }

  if (activePlayers.length === 0) {
    state.gameOver = true;
    state.winner = p;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls,
      nextPlayer: p,
      gameOver: true,
      winner: p,
      message: `All remaining balls cleared legally; Player ${p + 1} wins!`,
    });
  }

  const continueTurn = pocketedIds.length > 0 && !state.eliminated[p];
  const nextPlayer = continueTurn ? p : getNextPlayerIndex(p, 3, state.eliminated);
  state.currentPlayer = nextPlayer;
  state.ballInHand = false;

  return buildShotResult({
    foul: false,
    foulType: null,
    ballInHand: false,
    spotBalls,
    nextPlayer,
    gameOver: false,
    winner: null,
    message: continueTurn
      ? `Player ${p + 1} pocketed a ball and continues.`
      : `Player ${nextPlayer + 1} to shoot.`,
  });
}
