/**
 * Rotation Pool Rules Engine (120 Total Points, First to 61 Wins)
 */

import { createConfig } from './config.js';
import {
  buildShotResult,
  detectStandardFouls,
  normalizeShotEvents,
  pickMostSevereFoul,
  uniqueBalls,
  updateFoulCounter,
  updateRemainingBalls,
} from './shared.js';

/**
 * Standard 15-ball Rotation triangle rack:
 * - 1-ball at apex (index 0)
 * - 15-ball in center (index 4)
 * - 2-ball and 3-ball at back corners (indices 10 and 14)
 */
export function rack() {
  const slots = new Array(15);
  slots[0] = 1;
  slots[4] = 15;
  slots[10] = 2;
  slots[14] = 3;
  const rest = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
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
    game: 'rotation',
    config,
    currentPlayer: breaker,
    breaker,
    targetScore: 61,
    scores: [0, 0],
    fouls: [0, 0],
    remainingBalls: Array.from({ length: 15 }, (_, i) => i + 1),
    lastLegalPotter: null,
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
  state.shotCount += 1;

  const lowestBall = state.remainingBalls.length > 0 ? Math.min(...state.remainingBalls) : null;
  const pocketedIds = events.pocketedBalls.map((e) => e.ball);
  const removedIds = uniqueBalls([...pocketedIds, ...events.ballsOffTable]);
  const cbScratch = events.cueBallPocketed || events.cueBallOffTable;
  const isBreakShot = state.isBreak || events.shotType === 'break';

  const fouls = detectStandardFouls(
    events,
    {
      validFirstBalls: lowestBall !== null ? [lowestBall] : [],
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

  state.isBreak = false;

  if (fouls.length > 0) {
    const foulType = pickMostSevereFoul(fouls);
    const spotBalls = removedIds;
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);

    // No point penalty on fouls in Rotation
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

    let ballInHand = cbScratch ? 'behind_headstring' : false;
    if (!ballInHand && config.rotation_filipino_option && events.filipinoOptionChoice === 'headstring') {
      // TODO verify (Filipino style option)
      ballInHand = 'behind_headstring';
    }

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
      message: `Foul (${foulType}). No point penalty; pocketed balls spot.${warnText}`,
    });
  }

  // Legal shot
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;

  // Score face value of pocketed balls; balls knocked off table spot without scoring
  const spotBalls = uniqueBalls(events.ballsOffTable);
  const scoredBalls = pocketedIds.filter((b) => !spotBalls.includes(b));
  let gained = 0;
  for (const b of scoredBalls) {
    gained += b;
  }
  state.scores[p] += gained;
  if (scoredBalls.length > 0) {
    state.lastLegalPotter = p;
  }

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
      message: `Player ${p + 1} reached ${state.scores[p]} points and wins!`,
    });
  }

  // Handle 60-60 tie when all 15 balls are pocketed
  if (state.remainingBalls.length === 0 && state.scores[0] === 60 && state.scores[1] === 60) {
    if (config.rotation_tie_bonus && state.lastLegalPotter !== null) {
      // TODO verify
      state.scores[state.lastLegalPotter] += 1;
      state.gameOver = true;
      state.winner = state.lastLegalPotter;
      return buildShotResult({
        foul: false,
        foulType: null,
        ballInHand: false,
        spotBalls,
        nextPlayer: state.lastLegalPotter,
        gameOver: true,
        winner: state.lastLegalPotter,
        message: `60-60 tie! Bonus point awarded to last legal potter (Player ${state.lastLegalPotter + 1}), winning 61-60.`,
      });
    }
  }

  const continueTurn = scoredBalls.length > 0;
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
      ? `Player ${p + 1} scored +${gained} (${state.scores[p]} total) and continues.`
      : `Player ${opp + 1} to shoot.`,
  });
}
