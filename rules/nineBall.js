/**
 * 9-Ball Pool Rules Engine (WPA Standard Defaults)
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

/**
 * Standard 9-ball diamond rack:
 * - 1-ball at apex (index 0)
 * - 9-ball in center (index 4)
 */
export function rack() {
  return [1, 2, 3, 4, 9, 5, 6, 7, 8];
}

export function setup(options = {}) {
  const config = createConfig(options.config);
  const breaker = options.breaker ?? 0;
  return {
    game: 'nineBall',
    config,
    currentPlayer: breaker,
    breaker,
    remainingBalls: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    fouls: [0, 0],
    shotCount: 0,
    isBreak: true,
    pushOutAvailable: false,
    awaitingPushOutDecision: false,
    pushOutMaker: null,
    ballInHand: 'behind_headstring',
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

  // Handle incoming player choosing to pass back after a legal push-out
  if (state.awaitingPushOutDecision && events.incomingChoice === 'pass') {
    const maker = state.pushOutMaker ?? opp;
    state.awaitingPushOutDecision = false;
    state.pushOutMaker = null;
    state.currentPlayer = maker;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: [],
      nextPlayer: maker,
      gameOver: false,
      winner: null,
      message: `Player ${p + 1} passed the push-out back to Player ${maker + 1}.`,
    });
  }
  state.awaitingPushOutDecision = false;
  state.pushOutMaker = null;

  state.shotCount += 1;
  const lowestBall = state.remainingBalls.length > 0 ? Math.min(...state.remainingBalls) : null;
  const pocketedIds = events.pocketedBalls.map((e) => e.ball);
  const removedIds = uniqueBalls([...pocketedIds, ...events.ballsOffTable]);
  const ninePocketed = hasBallPocketed(events.pocketedBalls, 9);
  const nineOffTable = events.ballsOffTable.includes(9);

  // --- BREAK SHOT ---
  if (state.isBreak || events.shotType === 'break') {
    const fouls = detectStandardFouls(
      events,
      {
        validFirstBalls: lowestBall !== null ? [lowestBall] : [],
        requireFirstContact: true,
        requireCushionOrPot: false,
      },
      config
    );

    const breakRequirementMet = config.three_ball_break_rule
      ? pocketedIds.length + events.breakBallsCrossedHeadstring >= 3 // TODO verify
      : pocketedIds.length >= 1 || events.breakCushionCount >= 4;

    if (fouls.length === 0 && !breakRequirementMet) {
      fouls.push('no_cushion');
    }

    const didFoul = fouls.length > 0;
    const foulType = pickMostSevereFoul(fouls);

    if (didFoul) {
      const spotBalls = ninePocketed || nineOffTable ? [9] : [];
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
      const foulUpdate = updateFoulCounter(state.fouls, p, true);
      state.fouls = foulUpdate.fouls;
      state.isBreak = false;
      state.pushOutAvailable = false;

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
          message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins.`,
        });
      }

      state.currentPlayer = opp;
      state.ballInHand = config.bih_9ball_break_foul; // TODO verify
      return buildShotResult({
        foul: true,
        foulType,
        ballInHand: config.bih_9ball_break_foul,
        spotBalls,
        nextPlayer: opp,
        gameOver: false,
        winner: null,
        message: `Break foul (${foulType}). Player ${opp + 1} gets ball in hand.`,
      });
    }

    // Legal break
    state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
    state.isBreak = false;

    if (ninePocketed) {
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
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
        message: `9-ball pocketed on legal break! Player ${p + 1} wins!`,
      });
    }

    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
    const nextPlayer = pocketedIds.length > 0 ? p : opp;
    state.currentPlayer = nextPlayer;
    state.pushOutAvailable = Boolean(config.push_out_enabled);
    state.ballInHand = false;

    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: [],
      nextPlayer,
      gameOver: false,
      winner: null,
      message:
        pocketedIds.length > 0
          ? `Legal break. Player ${p + 1} continues (push-out available).`
          : `Legal dry break. Player ${opp + 1} to shoot (push-out available).`,
    });
  }

  // --- PUSH-OUT (shot 2 after legal non-scratch break) ---
  if (events.shotType === 'push_out' && state.pushOutAvailable && config.push_out_enabled) {
    const fouls = detectStandardFouls(
      events,
      {
        validFirstBalls: null,
        requireFirstContact: false,
        requireCushionOrPot: false,
      },
      config
    );
    state.pushOutAvailable = false;
    const spotBalls = ninePocketed || nineOffTable ? [9] : [];
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);

    if (fouls.length > 0) {
      const foulType = pickMostSevereFoul(fouls);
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
          message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins.`,
        });
      }

      state.currentPlayer = opp;
      state.ballInHand = 'anywhere';
      return buildShotResult({
        foul: true,
        foulType,
        ballInHand: 'anywhere',
        spotBalls,
        nextPlayer: opp,
        gameOver: false,
        winner: null,
        message: `Foul (${foulType}) on push-out. Player ${opp + 1} gets ball in hand.`,
      });
    }

    // Legal push-out
    state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
    const passedBack = events.incomingChoice === 'pass';
    const nextPlayer = passedBack ? p : opp;
    state.awaitingPushOutDecision = !passedBack && events.incomingChoice !== 'shoot';
    state.pushOutMaker = state.awaitingPushOutDecision ? p : null;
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
      message: passedBack
        ? `Legal push-out; Player ${opp + 1} passed shot back to Player ${p + 1}.`
        : `Legal push-out. Player ${opp + 1} chooses to shoot or pass back.`,
    });
  }

  // --- NORMAL SHOT ---
  state.pushOutAvailable = false;
  const fouls = detectStandardFouls(
    events,
    {
      validFirstBalls: lowestBall !== null ? [lowestBall] : [],
      requireFirstContact: true,
      requireCushionOrPot: true,
    },
    config
  );

  const didFoul = fouls.length > 0;
  const foulType = pickMostSevereFoul(fouls);

  if (didFoul) {
    const spotBalls = ninePocketed || nineOffTable ? [9] : [];
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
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
        message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins.`,
      });
    }

    state.currentPlayer = opp;
    state.ballInHand = 'anywhere';
    const warnText = foulUpdate.warning ? ' Warning: 2 consecutive fouls.' : '';
    return buildShotResult({
      foul: true,
      foulType,
      ballInHand: 'anywhere',
      spotBalls,
      nextPlayer: opp,
      gameOver: false,
      winner: null,
      message: `Foul (${foulType}). Player ${opp + 1} gets ball in hand anywhere.${warnText}`,
    });
  }

  // Legal normal shot
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;

  if (ninePocketed) {
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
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
      message: `Player ${p + 1} legally pocketed the 9-ball and wins!`,
    });
  }

  state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
  const continueTurn = pocketedIds.length > 0;
  const nextPlayer = continueTurn ? p : opp;
  state.currentPlayer = nextPlayer;
  state.ballInHand = false;

  return buildShotResult({
    foul: false,
    foulType: null,
    ballInHand: false,
    spotBalls: [],
    nextPlayer,
    gameOver: false,
    winner: null,
    message: continueTurn
      ? `Player ${p + 1} pocketed a ball and continues.`
      : `Player ${opp + 1} to shoot.`,
  });
}
