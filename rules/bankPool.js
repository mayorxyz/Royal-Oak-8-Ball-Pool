/**
 * Bank Pool Rules Engine (Short Rack 9-Ball or Full Rack 15-Ball)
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
 * Bank Pool rack:
 * - Short rack (config.bank_pool_short_rack = true): 9-ball diamond
 * - Full rack (default): 15-ball triangle
 */
export function rack(configOrOptions = {}) {
  const shortRack = Boolean(
    configOrOptions.bank_pool_short_rack ?? configOrOptions.config?.bank_pool_short_rack ?? false
  );
  return shortRack
    ? Array.from({ length: 9 }, (_, i) => i + 1)
    : Array.from({ length: 15 }, (_, i) => i + 1);
}

export function setup(options = {}) {
  const config = createConfig(options.config);
  const breaker = options.breaker ?? 0;
  const shortRack = Boolean(config.bank_pool_short_rack);
  const ballCount = shortRack ? 9 : 15;
  return {
    game: 'bankPool',
    config,
    currentPlayer: breaker,
    breaker,
    shortRack,
    targetScore: shortRack ? 5 : 8,
    scores: [0, 0],
    fouls: [0, 0],
    remainingBalls: Array.from({ length: ballCount }, (_, i) => i + 1),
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

  if (events.stalemate && config.bank_pool_stalemate_rerack) {
    // TODO verify
    const nextBreaker = opp;
    Object.assign(state, setup({ config, breaker: nextBreaker }));
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: 'behind_headstring',
      spotBalls: [],
      nextPlayer: nextBreaker,
      gameOver: false,
      winner: null,
      message: `Stalemate declared; rack reset.`,
    });
  }

  state.shotCount += 1;
  state.isBreak = false;

  const pocketedIds = events.pocketedBalls.map((e) => e.ball);
  const removedIds = uniqueBalls([...pocketedIds, ...events.ballsOffTable]);
  const cbScratch = events.cueBallPocketed || events.cueBallOffTable;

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
    state.scores[p] += config.bank_pool_foul_penalty; // TODO verify (-1 assumed from one-pocket)

    const foulUpdate = updateFoulCounter(state.fouls, p, true);
    state.fouls = foulUpdate.fouls;

    if (foulUpdate.threeConsecutive) {
      state.gameOver = true;
      state.winner = opp;
      return buildShotResult({
        foul: true,
        foulType: 'three_consecutive_fouls',
        ballInHand: false,
        spotBalls,
        nextPlayer: opp,
        gameOver: true,
        winner: opp,
        message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins!`,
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
      message: `Foul (${foulType}, ${config.bank_pool_foul_penalty} pt). Balls pocketed spot.${warnText}`,
    });
  }

  // Legal shot
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;

  const calledMade =
    events.calledBall !== null &&
    events.calledBall !== undefined &&
    events.calledPocket !== null &&
    events.calledPocket !== undefined &&
    isCalledBallInCalledPocket(events.pocketedBalls, events.calledBall, events.calledPocket);

  const calledEntry = calledMade
    ? events.pocketedBalls.find(
        (e) => e.ball === events.calledBall && e.pocket === events.calledPocket
      )
    : null;

  const cushionsBeforePocket =
    calledEntry?.cushionsBeforePocket ?? events.bankCushionCountBeforePocket ?? 0;

  // Must hit >=1 cushion before pocket; no kicks, no combos/caroms
  const isValidBank =
    calledMade &&
    !events.isKickShot &&
    !events.isComboOrCarom &&
    cushionsBeforePocket >= 1;

  if (isValidBank) {
    state.scores[p] += 1;
    const uncalledOrOff = removedIds.filter((b) => b !== events.calledBall);
    const spotBalls = uniqueBalls(uncalledOrOff);
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);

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
        message: `Player ${p + 1} banked ball ${events.calledBall} to reach ${state.scores[p]} and wins!`,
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
      message: `Valid bank on ball ${events.calledBall} (+1). Player ${p + 1} continues.`,
    });
  }

  // Invalid bank, uncalled pot, kick, combo/carom, or miss: spot any pocketed balls, no foul, turn ends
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
    message:
      removedIds.length > 0
        ? `Invalid bank / uncalled pocket; pocketed balls spotted. Player ${opp + 1} to shoot.`
        : `Missed bank shot. Player ${opp + 1} to shoot.`,
  });
}
