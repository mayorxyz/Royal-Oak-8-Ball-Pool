/**
 * 14.1 Straight Pool Rules Engine (WPA Standard Defaults)
 */

import { createConfig } from './config.js';
import {
  buildShotResult,
  detectStandardFouls,
  isCalledBallInCalledPocket,
  normalizeShotEvents,
  pickMostSevereFoul,
  uniqueBalls,
  updateFoulCounter,
  updateRemainingBalls,
} from './shared.js';

/**
 * Standard 14.1 Straight Pool 15-ball triangle rack:
 * - 1-ball at back-right corner (index 14)
 * - 5-ball at back-left corner (index 10)
 */
export function rack() {
  const slots = new Array(15);
  slots[10] = 5; // back-left corner
  slots[14] = 1; // back-right corner
  const rest = [2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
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
  const targetScore = options.targetScore ?? config.straight_pool_target_score ?? 125;
  return {
    game: 'straightPool',
    config,
    currentPlayer: breaker,
    breaker,
    targetScore,
    scores: [0, 0],
    fouls: [0, 0],
    remainingBalls: Array.from({ length: 15 }, (_, i) => i + 1),
    isOpeningBreak: true,
    awaitingBreakDecision: false,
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
  if (state.scores[0] >= state.targetScore) return { gameOver: true, winner: 0 };
  if (state.scores[1] >= state.targetScore) return { gameOver: true, winner: 1 };
  return { gameOver: false, winner: null };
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

  // Handle re-break option after opening break foul
  if (state.awaitingBreakDecision && events.opponentAccepts === false) {
    state.remainingBalls = Array.from({ length: 15 }, (_, i) => i + 1);
    state.isOpeningBreak = true;
    state.awaitingBreakDecision = false;
    state.ballInHand = 'behind_headstring';
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: 'behind_headstring',
      spotBalls: [],
      nextPlayer: p,
      gameOver: false,
      winner: null,
      message: `Re-break requested after opening break foul.`,
    });
  }
  state.awaitingBreakDecision = false;
  state.shotCount += 1;

  const pocketedIds = events.pocketedBalls.map((e) => e.ball);
  const removedIds = uniqueBalls([...pocketedIds, ...events.ballsOffTable]);
  const cbScratch = events.cueBallPocketed || events.cueBallOffTable;

  // --- OPENING BREAK ---
  if (state.isOpeningBreak || events.shotType === 'break') {
    const fouls = detectStandardFouls(
      events,
      {
        validFirstBalls: state.remainingBalls,
        requireFirstContact: true,
        requireCushionOrPot: false,
      },
      config
    );

    const calledMade =
      events.calledBall !== null &&
      events.calledBall !== undefined &&
      isCalledBallInCalledPocket(events.pocketedBalls, events.calledBall, events.calledPocket);

    const openingCushionMet =
      calledMade || (events.breakCueBallCushion && events.breakCushionCount >= 2);

    if (fouls.length === 0 && !openingCushionMet) {
      fouls.push('no_cushion');
    }

    const didFoul = fouls.length > 0;
    const foulType = pickMostSevereFoul(fouls);

    if (didFoul) {
      // Opening break foul: -2 points, pocketed balls spot
      state.scores[p] -= 2;
      const spotBalls = removedIds;
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);

      const foulUpdate = updateFoulCounter(state.fouls, p, true);
      state.fouls = foulUpdate.fouls;

      if (foulUpdate.threeConsecutive) {
        state.scores[p] -= 15;
        state.fouls[p] = 0;
        state.remainingBalls = Array.from({ length: 15 }, (_, i) => i + 1);
        state.isOpeningBreak = true;
        state.currentPlayer = opp;
        state.ballInHand = 'behind_headstring';
        return buildShotResult({
          foul: true,
          foulType: 'three_consecutive_fouls',
          ballInHand: 'behind_headstring',
          spotBalls,
          nextPlayer: opp,
          gameOver: false,
          winner: null,
          message: `Opening break foul + 3 consecutive fouls (-17 total on break). Rack reset.`,
        });
      }

      if (config.straight_pool_opening_break_foul_rebreak && events.opponentAccepts === false) {
        state.remainingBalls = Array.from({ length: 15 }, (_, i) => i + 1);
        state.isOpeningBreak = true;
        state.currentPlayer = p;
        state.ballInHand = 'behind_headstring';
        return buildShotResult({
          foul: true,
          foulType,
          ballInHand: 'behind_headstring',
          spotBalls,
          nextPlayer: p,
          gameOver: false,
          winner: null,
          message: `Opening break foul (${foulType}, -2 pts). Re-break required.`,
        });
      }

      state.isOpeningBreak = false;
      state.awaitingBreakDecision = Boolean(
        config.straight_pool_opening_break_foul_rebreak && events.opponentAccepts !== true
      );
      state.currentPlayer = opp;
      state.ballInHand = cbScratch ? 'behind_headstring' : false;
      return buildShotResult({
        foul: true,
        foulType,
        ballInHand: state.ballInHand,
        spotBalls,
        nextPlayer: opp,
        gameOver: false,
        winner: null,
        message: `Opening break foul (${foulType}, -2 pts). Player ${opp + 1} may accept or request re-break.`,
      });
    }

    // Legal opening break
    state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
    state.isOpeningBreak = false;

    if (calledMade) {
      state.scores[p] += 1;
      const spotBalls = config.straight_pool_spot_uncalled
        ? uniqueBalls(removedIds.filter((b) => b !== events.calledBall))
        : [];
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
      if (state.remainingBalls.length === 1) {
        state.remainingBalls = Array.from({ length: 15 }, (_, i) => i + 1);
      }
      if (state.scores[p] >= state.targetScore) {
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
          message: `Player ${p + 1} reached ${state.targetScore} points and wins!`,
        });
      }
      state.ballInHand = false;
      return buildShotResult({
        foul: false,
        foulType: null,
        ballInHand: false,
        spotBalls,
        nextPlayer: p,
        gameOver: false,
        winner: null,
        message: `Legal break; called ball ${events.calledBall} scored (+1). Player ${p + 1} continues.`,
      });
    }

    // Legal safety break (any uncalled pocketed balls stay down unless flag spots them)
    const spotBalls = config.straight_pool_spot_uncalled ? removedIds : [];
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
    state.currentPlayer = opp;
    state.ballInHand = false;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls,
      nextPlayer: opp,
      gameOver: false,
      winner: null,
      message: `Legal opening break. Player ${opp + 1} to shoot.`,
    });
  }

  // --- NORMAL SHOT ---
  const fouls = detectStandardFouls(
    events,
    {
      validFirstBalls: state.remainingBalls,
      requireFirstContact: true,
      requireCushionOrPot: true,
    },
    config
  );

  if (fouls.length > 0) {
    const foulType = pickMostSevereFoul(fouls);
    const spotBalls = removedIds;
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
    state.scores[p] -= 1;

    const foulUpdate = updateFoulCounter(state.fouls, p, true);
    state.fouls = foulUpdate.fouls;

    if (foulUpdate.threeConsecutive) {
      // 3 consecutive fouls = extra -15 points (-16 total), clears streak, re-rack
      state.scores[p] -= 15;
      state.fouls[p] = 0;
      state.remainingBalls = Array.from({ length: 15 }, (_, i) => i + 1);
      state.isOpeningBreak = true;
      state.currentPlayer = opp;
      state.ballInHand = 'behind_headstring';
      return buildShotResult({
        foul: true,
        foulType: 'three_consecutive_fouls',
        ballInHand: 'behind_headstring',
        spotBalls,
        nextPlayer: opp,
        gameOver: false,
        winner: null,
        message: `Player ${p + 1} committed 3 consecutive fouls (-16 pts total). Streak cleared and balls re-racked.`,
      });
    }

    const ballInHand = cbScratch ? 'behind_headstring' : false;
    state.currentPlayer = opp;
    state.ballInHand = ballInHand;
    const warnText = foulUpdate.warning ? ' Warning: 2 consecutive fouls.' : '';
    return buildShotResult({
      foul: true,
      foulType,
      ballInHand,
      spotBalls,
      nextPlayer: opp,
      gameOver: false,
      winner: null,
      message: `Foul (${foulType}, -1 pt). Player ${opp + 1} to shoot.${warnText}`,
    });
  }

  // Legal normal shot
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;

  // Called safety: spot any pocketed balls and end turn
  if (events.shotType === 'safety') {
    const spotBalls = removedIds;
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
    state.currentPlayer = opp;
    state.ballInHand = false;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls,
      nextPlayer: opp,
      gameOver: false,
      winner: null,
      message: `Called safety by Player ${p + 1}. Player ${opp + 1} to shoot.`,
    });
  }

  const calledMade =
    events.calledBall !== null &&
    events.calledBall !== undefined &&
    isCalledBallInCalledPocket(events.pocketedBalls, events.calledBall, events.calledPocket);

  const uncalledBalls = calledMade
    ? removedIds.filter((b) => b !== events.calledBall)
    : removedIds;
  const spotBalls = config.straight_pool_spot_uncalled ? uniqueBalls(uncalledBalls) : []; // TODO verify
  state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);

  // Re-rack when 1 object ball remains (14 balls pocketed)
  let reracked = false;
  if (state.remainingBalls.length === 1) {
    state.remainingBalls = Array.from({ length: 15 }, (_, i) => i + 1);
    reracked = true;
  }

  if (calledMade) {
    state.scores[p] += 1;
    if (state.scores[p] >= state.targetScore) {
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
        message: `Player ${p + 1} reached ${state.scores[p]} points and wins!`,
      });
    }

    state.ballInHand = false;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls,
      nextPlayer: p,
      gameOver: false,
      winner: null,
      message: `Player ${p + 1} scored called ball ${events.calledBall} (+1)${reracked ? ' and re-racked 14 balls' : ''}. Continues.`,
    });
  }

  state.currentPlayer = opp;
  state.ballInHand = false;
  return buildShotResult({
    foul: false,
    foulType: null,
    ballInHand: false,
    spotBalls,
    nextPlayer: opp,
    gameOver: false,
    winner: null,
    message: `Missed called shot. Player ${opp + 1} to shoot.`,
  });
}
