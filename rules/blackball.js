/**
 * Blackball (WPA / English 8-Ball) Rules Engine
 * Ball IDs: 1-7 = Reds, 9-15 = Yellows, 8 = Black
 */

import { createConfig } from './config.js';
import {
  buildShotResult,
  detectStandardFouls,
  hasBallPocketed,
  normalizeShotEvents,
  pickMostSevereFoul,
  uniqueBalls,
  updateFoulCounter,
  updateRemainingBalls,
} from './shared.js';

const REDS = [1, 2, 3, 4, 5, 6, 7];
const YELLOWS = [9, 10, 11, 12, 13, 14, 15];

export function getBallColor(ballId) {
  if (REDS.includes(ballId)) return 'reds';
  if (YELLOWS.includes(ballId)) return 'yellows';
  if (ballId === 8) return 'black';
  return null;
}

function getGroupBalls(group) {
  return group === 'reds' ? REDS : group === 'yellows' ? YELLOWS : [];
}

/**
 * Standard 15-ball Blackball triangle rack:
 * - Black 8 in center (index 4)
 * - Balanced red/yellow back corners (indices 10 and 14)
 */
export function rack() {
  const reds = [...REDS];
  const yellows = [...YELLOWS];
  const slots = new Array(15);
  slots[4] = 8;
  slots[10] = reds.shift();
  slots[14] = yellows.pop();
  const rest = [...reds, ...yellows];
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
    game: 'blackball',
    config,
    currentPlayer: breaker,
    breaker,
    groups: [null, null], // 'reds' | 'yellows'
    openTable: true,
    isBreak: true,
    remainingVisits: 1,
    freeShot: false,
    remainingBalls: Array.from({ length: 15 }, (_, i) => i + 1),
    fouls: [0, 0],
    shotCount: 0,
    gameOver: false,
    winner: null,
  };
}

export function checkWin(state) {
  return {
    gameOver: Boolean(state.gameOver),
    winner: state.winner ?? null,
  };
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
  const opp = p === 0 ? 1 : 0;
  const twoVisits = config.blackball_two_visits ? 2 : 1; // TODO verify
  state.shotCount += 1;

  const pocketedIds = events.pocketedBalls.map((e) => e.ball);
  const removedIds = uniqueBalls([...pocketedIds, ...events.ballsOffTable]);

  // --- BREAK SHOT ---
  if (state.isBreak || events.shotType === 'break') {
    const blackOffTable = events.ballsOffTable.includes(8);
    if (blackOffTable) {
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
      state.gameOver = true;
      state.winner = opp;
      return buildShotResult({
        foul: true,
        foulType: 'loss_of_game',
        ballInHand: false,
        spotBalls: [],
        nextPlayer: opp,
        gameOver: true,
        winner: opp,
        message: `Black 8-ball knocked off table on break. Player ${opp + 1} wins frame.`,
      });
    }

    const fouls = detectStandardFouls(
      events,
      {
        validFirstBalls: state.remainingBalls,
        requireFirstContact: true,
        requireCushionOrPot: false,
        shotClockLimitSec: config.blackball_shot_clock_sec,
      },
      config
    );

    const breakFair = pocketedIds.length >= 1 || events.breakCushionCount >= 4;
    if (fouls.length === 0 && !breakFair) {
      fouls.push('illegal_break');
    }

    const blackPocketed = hasBallPocketed(events.pocketedBalls, 8);
    // Black potted on break -> re-rack (if no foul) // TODO verify
    if (blackPocketed && fouls.length === 0) {
      Object.assign(state, setup({ config, breaker: p }));
      return buildShotResult({
        foul: false,
        foulType: null,
        ballInHand: 'behind_headstring',
        spotBalls: [],
        nextPlayer: p,
        gameOver: false,
        winner: null,
        message: `Black 8-ball potted on break; frame re-racked.`,
      });
    }

    if (fouls.length > 0) {
      const foulType = pickMostSevereFoul(fouls);
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
      const foulUpdate = updateFoulCounter(state.fouls, p, true);
      state.fouls = foulUpdate.fouls;

      if (foulUpdate.threeConsecutive && config.blackball_three_foul_loss) {
        // TODO verify
        state.gameOver = true;
        state.winner = opp;
        return buildShotResult({
          foul: true,
          foulType: 'three_consecutive_fouls',
          ballInHand: false,
          spotBalls: [],
          nextPlayer: opp,
          gameOver: true,
          winner: opp,
          message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins frame.`,
        });
      }

      if (foulType === 'illegal_break' && events.opponentAccepts === false) {
        Object.assign(state, setup({ config, breaker: opp }));
        return buildShotResult({
          foul: true,
          foulType: 'illegal_break',
          ballInHand: 'behind_headstring',
          spotBalls: [],
          nextPlayer: opp,
          gameOver: false,
          winner: null,
          message: `Unfair break; re-rack requested by Player ${opp + 1}.`,
        });
      }

      state.isBreak = false;
      state.openTable = true;
      state.currentPlayer = opp;
      state.remainingVisits = twoVisits;
      state.freeShot = Boolean(config.blackball_two_visits);
      state.ballInHand = 'behind_headstring';

      return buildShotResult({
        foul: true,
        foulType,
        ballInHand: 'behind_headstring',
        spotBalls: [],
        nextPlayer: opp,
        gameOver: false,
        winner: null,
        message: `Break foul (${foulType}). Player ${opp + 1} gets ${twoVisits} visits behind headstring.`,
      });
    }

    // Legal break
    state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
    state.isBreak = false;
    state.openTable = true;
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
    const continueTurn = pocketedIds.some((b) => b !== 8);
    state.currentPlayer = continueTurn ? p : opp;
    state.remainingVisits = 1;
    state.freeShot = false;
    state.ballInHand = false;

    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: [],
      nextPlayer: state.currentPlayer,
      gameOver: false,
      winner: null,
      message: continueTurn
        ? `Fair break with pot; table open. Player ${p + 1} continues.`
        : `Fair dry break; table open. Player ${opp + 1} to shoot.`,
    });
  }

  // --- NORMAL SHOT ---
  const myGroup = state.groups[p];
  const ownGroupRemaining = myGroup
    ? state.remainingBalls.filter((b) => getGroupBalls(myGroup).includes(b))
    : [];
  const shootingForBlack = !state.openTable && ownGroupRemaining.length === 0;

  let validFirstBalls;
  if (state.freeShot) {
    // TODO verify (WPA Blackball free shot allows hitting any ball first)
    validFirstBalls = state.remainingBalls;
  } else if (state.openTable) {
    validFirstBalls = state.remainingBalls.filter((b) => b !== 8);
  } else if (shootingForBlack) {
    validFirstBalls = [8];
  } else {
    validFirstBalls = ownGroupRemaining;
  }

  const fouls = detectStandardFouls(
    events,
    {
      validFirstBalls,
      requireFirstContact: true,
      requireCushionOrPot: true,
      shotClockLimitSec: config.blackball_shot_clock_sec,
    },
    config
  );

  const didFoul = fouls.length > 0;
  const foulType = pickMostSevereFoul(fouls);
  const blackOffTable = events.ballsOffTable.includes(8);
  const blackPocketed = hasBallPocketed(events.pocketedBalls, 8);

  state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);

  if (blackOffTable) {
    state.gameOver = true;
    state.winner = opp;
    return buildShotResult({
      foul: true,
      foulType: 'loss_of_game',
      ballInHand: false,
      spotBalls: [],
      nextPlayer: opp,
      gameOver: true,
      winner: opp,
      message: `Black 8-ball knocked off table. Player ${opp + 1} wins frame.`,
    });
  }

  if (blackPocketed) {
    if (!shootingForBlack || didFoul) {
      state.gameOver = true;
      state.winner = opp;
      return buildShotResult({
        foul: true,
        foulType: 'loss_of_game',
        ballInHand: false,
        spotBalls: [],
        nextPlayer: opp,
        gameOver: true,
        winner: opp,
        message: didFoul
          ? `Black 8-ball potted with foul (${foulType}). Player ${opp + 1} wins frame.`
          : `Black 8-ball potted early. Player ${opp + 1} wins frame.`,
      });
    }

    state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
    state.gameOver = true;
    state.winner = p;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: [],
      nextPlayer: p,
      gameOver: true,
      winner: p,
      message: `Player ${p + 1} legally potted the black 8-ball and wins frame!`,
    });
  }

  // Standard foul (black still on table)
  if (didFoul) {
    const foulUpdate = updateFoulCounter(state.fouls, p, true);
    state.fouls = foulUpdate.fouls;

    if (foulUpdate.threeConsecutive && config.blackball_three_foul_loss) {
      // TODO verify
      state.gameOver = true;
      state.winner = opp;
      return buildShotResult({
        foul: true,
        foulType: 'three_consecutive_fouls',
        ballInHand: false,
        spotBalls: [],
        nextPlayer: opp,
        gameOver: true,
        winner: opp,
        message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins frame.`,
      });
    }

    state.currentPlayer = opp;
    state.remainingVisits = twoVisits;
    state.freeShot = Boolean(config.blackball_two_visits);
    state.ballInHand = 'behind_headstring';
    return buildShotResult({
      foul: true,
      foulType,
      ballInHand: 'behind_headstring',
      spotBalls: [],
      nextPlayer: opp,
      gameOver: false,
      winner: null,
      message: `Foul (${foulType}). Player ${opp + 1} gets ${twoVisits} visits with ball in hand behind headstring.`,
    });
  }

  // Legal shot (no foul, no black potted)
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
  const wasFreeShot = state.freeShot;
  state.freeShot = false;
  state.ballInHand = false;

  if (state.openTable) {
    const nonBlackPots = pocketedIds.filter((b) => b !== 8);
    if (nonBlackPots.length > 0) {
      const chosenBall =
        events.calledBall && nonBlackPots.includes(events.calledBall)
          ? events.calledBall
          : nonBlackPots[0];
      const claimedGroup = getBallColor(chosenBall);
      state.groups[p] = claimedGroup;
      state.groups[opp] = claimedGroup === 'reds' ? 'yellows' : 'reds';
      state.openTable = false;
      return buildShotResult({
        foul: false,
        foulType: null,
        ballInHand: false,
        spotBalls: [],
        nextPlayer: p,
        gameOver: false,
        winner: null,
        message: `Player ${p + 1} claimed ${claimedGroup} and continues.`,
      });
    }
  }

  const pottedOwnOrOn = state.openTable
    ? false
    : wasFreeShot
      ? pocketedIds.some((b) => b !== 8)
      : pocketedIds.some((b) => getBallColor(b) === myGroup);

  if (pottedOwnOrOn) {
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: [],
      nextPlayer: p,
      gameOver: false,
      winner: null,
      message: `Player ${p + 1} legally potted an on ball and continues.`,
    });
  }

  // Visit ended without potting an on ball
  if (state.remainingVisits > 1) {
    state.remainingVisits -= 1;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: [],
      nextPlayer: p,
      gameOver: false,
      winner: null,
      message: `Visit 1 ended. Player ${p + 1} has ${state.remainingVisits} visit remaining.`,
    });
  }

  state.currentPlayer = opp;
  state.remainingVisits = 1;
  return buildShotResult({
    foul: false,
    foulType: null,
    ballInHand: false,
    spotBalls: [],
    nextPlayer: opp,
    gameOver: false,
    winner: null,
    message: `Player ${opp + 1} to shoot.`,
  });
}
