/**
 * 10-Ball Pool Rules Engine (WPA Standard Defaults + Spec Call-Shot Rules)
 */

import { createConfig } from './config.js';
import {
  buildShotResult,
  detectStandardFouls,
  hasBallPocketed,
  isCalledBallInCalledPocket,
  normalizeShotEvents,
  pickMostSevereFoul,
  uniqueBalls,
  updateFoulCounter,
  updateRemainingBalls,
} from './shared.js';

/**
 * Standard 10-ball triangle rack:
 * - 1-ball at apex (index 0)
 * - 10-ball in center (index 4)
 */
export function rack() {
  return [1, 2, 3, 4, 10, 5, 6, 7, 8, 9];
}

export function setup(options = {}) {
  const config = createConfig(options.config);
  const breaker = options.breaker ?? 0;
  return {
    game: 'tenBall',
    config,
    currentPlayer: breaker,
    breaker,
    remainingBalls: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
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
  const tenPocketed = hasBallPocketed(events.pocketedBalls, 10);
  const tenOffTable = events.ballsOffTable.includes(10);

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
    // 10-ball NEVER wins on break; always spots if pocketed/off-table
    const spotBalls = tenPocketed || tenOffTable ? [10] : [];
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
    state.isBreak = false;

    if (didFoul) {
      const foulUpdate = updateFoulCounter(state.fouls, p, true);
      state.fouls = foulUpdate.fouls;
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

    // Legal break (10 spotted if pocketed; breaker continues if any ball was pocketed)
    state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
    const continueTurn = pocketedIds.length > 0;
    const nextPlayer = continueTurn ? p : opp;
    state.currentPlayer = nextPlayer;
    state.pushOutAvailable = Boolean(config.push_out_enabled);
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
        ? `Legal break${tenPocketed ? ' (10-ball spotted)' : ''}. Player ${p + 1} continues (push-out available).`
        : `Legal dry break. Player ${opp + 1} to shoot (push-out available).`,
    });
  }

  // --- PUSH-OUT ---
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
    const spotBalls = tenPocketed || tenOffTable ? [10] : [];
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
    const spotBalls = tenPocketed || tenOffTable ? [10] : [];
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

  // Legal normal shot — call-shot required (no safety call; uncalled shot treated as safety/no-call)
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;

  const hasCall =
    events.calledBall !== null &&
    events.calledBall !== undefined &&
    events.calledPocket !== null &&
    events.calledPocket !== undefined;

  const calledBallMade =
    hasCall &&
    isCalledBallInCalledPocket(events.pocketedBalls, events.calledBall, events.calledPocket);

  // Per spec: 10 wins ONLY if last ball in called pocket (else spots — including break, combo, uncalled, foul, push-out, off table)
  const tenIsLastBall = state.remainingBalls.length === 1 && state.remainingBalls[0] === 10;
  const tenCanWin = tenIsLastBall || Boolean(config.ten_ball_early_combo_wins); // TODO verify

  if (calledBallMade && events.calledBall === 10 && tenCanWin) {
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
      message: `Player ${p + 1} legally pocketed the 10-ball in the called pocket and wins!`,
    });
  }

  // Otherwise if 10 was pocketed (uncalled, wrong pocket, or early combo when disallowed), 10 spots
  const spotBalls = tenPocketed || tenOffTable ? [10] : [];
  state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);

  // If player called a non-10 ball cleanly and made it in called pocket, they continue
  // (Even if 10 also dropped illegally? Wait: if 10 was called early and spotted, turn ends; if non-10 called cleanly, continue)
  const continueTurn = calledBallMade && events.calledBall !== 10;
  const nextPlayer = continueTurn ? p : opp;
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
      ? `Player ${p + 1} made called ball ${events.calledBall} and continues.`
      : `Turn ends${tenPocketed ? ' (10-ball spotted)' : ''}. Player ${opp + 1} shoots as-is.`,
  });
}
