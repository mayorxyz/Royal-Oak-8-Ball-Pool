/**
 * One Pocket Rules Engine (WPA / OnePocket.org Configurable)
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
 * Standard 15-ball triangle rack.
 */
export function rack() {
  return Array.from({ length: 15 }, (_, i) => i + 1);
}

export function setup(options = {}) {
  const config = createConfig(options.config);
  const breaker = options.breaker ?? 0;
  const playerPockets = options.playerPockets ?? [0, 5]; // two distinct corner pockets
  return {
    game: 'onePocket',
    config,
    currentPlayer: breaker,
    breaker,
    playerPockets,
    targetScore: 8,
    scores: [0, 0],
    fouls: [0, 0],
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

  if (events.stalemate && config.one_pocket_stalemate_rerack) {
    // TODO verify
    const nextBreaker = opp;
    Object.assign(state, setup({ config, breaker: nextBreaker, playerPockets: state.playerPockets }));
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
  const wasBreak = state.isBreak || events.shotType === 'break';
  state.isBreak = false;

  const pocketedIds = events.pocketedBalls.map((e) => e.ball);
  const removedIds = uniqueBalls([...pocketedIds, ...events.ballsOffTable]);
  const cbScratch = events.cueBallPocketed || events.cueBallOffTable;

  // Break is treated as a normal shot in One Pocket
  const fouls = detectStandardFouls(
    events,
    {
      validFirstBalls: state.remainingBalls,
      requireFirstContact: true,
      requireCushionOrPot: true,
      jumpFoulExempt: Boolean(config.one_pocket_jump_foul_exempt), // TODO verify
    },
    config
  );

  if (fouls.length > 0) {
    const foulType = pickMostSevereFoul(fouls);
    const spotBalls = removedIds;
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, spotBalls);
    state.scores[p] -= 1; // owes if <= 0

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
      message: `Foul (${foulType}, -1 pt). Balls pocketed spot.${warnText}`,
    });
  }

  // Legal shot
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;

  // Optional break variant: re-rack if any ball pocketed on break
  if (wasBreak && config.one_pocket_rerack_if_any_ball_pocketed && events.pocketedBalls.length > 0) {
    // TODO verify
    Object.assign(state, setup({ config, breaker: p, playerPockets: state.playerPockets }));
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: 'behind_headstring',
      spotBalls: [],
      nextPlayer: p,
      gameOver: false,
      winner: null,
      message: `Ball pocketed on break; optional re-rack triggered.`,
    });
  }

  const myPocket = state.playerPockets[p];
  const oppPocket = state.playerPockets[opp];
  const spotBalls = [...events.ballsOffTable];
  let scoredOwn = false;

  for (const entry of events.pocketedBalls) {
    if (entry.pocket === myPocket) {
      state.scores[p] += 1;
      scoredOwn = true;
    } else if (entry.pocket === oppPocket) {
      state.scores[opp] += 1;
    } else {
      spotBalls.push(entry.ball);
    }
  }

  const uniqueSpot = uniqueBalls(spotBalls);
  state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, uniqueSpot);

  if (state.scores[p] >= state.targetScore) {
    state.gameOver = true;
    state.winner = p;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: uniqueSpot,
      nextPlayer: p,
      gameOver: true,
      winner: p,
      message: `Player ${p + 1} reached ${state.scores[p]} balls in own pocket and wins!`,
    });
  }

  if (state.scores[opp] >= state.targetScore) {
    state.gameOver = true;
    state.winner = opp;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: uniqueSpot,
      nextPlayer: opp,
      gameOver: true,
      winner: opp,
      message: `Player ${opp + 1} reached ${state.scores[opp]} balls and wins!`,
    });
  }

  const nextPlayer = scoredOwn ? p : opp;
  state.currentPlayer = nextPlayer;
  state.ballInHand = false;

  return buildShotResult({
    foul: false,
    foulType: null,
    ballInHand: false,
    spotBalls: uniqueSpot,
    nextPlayer,
    gameOver: false,
    winner: null,
    message: scoredOwn
      ? `Player ${p + 1} scored in own pocket and continues.`
      : `Player ${opp + 1} to shoot.`,
  });
}
