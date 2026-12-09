/**
 * 8-Ball Pool Rules Engine (WPA Standard Defaults)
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

const SOLIDS = [1, 2, 3, 4, 5, 6, 7];
const STRIPES = [9, 10, 11, 12, 13, 14, 15];

function getBallGroup(ballId) {
  if (SOLIDS.includes(ballId)) return 'solids';
  if (STRIPES.includes(ballId)) return 'stripes';
  return null;
}

function getGroupBalls(group) {
  return group === 'solids' ? SOLIDS : group === 'stripes' ? STRIPES : [];
}

/**
 * Standard 15-ball 8-ball triangle rack:
 * - 8-ball in center (index 4)
 * - 1 solid and 1 stripe in back corners (indices 10 and 14)
 */
export function rack() {
  const solids = [...SOLIDS];
  const stripes = [...STRIPES];
  const backLeft = solids.shift(); // 1 (solid)
  const backRight = stripes.pop(); // 15 (stripe)
  const rest = [...solids, ...stripes];

  const slots = new Array(15);
  slots[4] = 8; // center
  slots[10] = backLeft; // back-left corner
  slots[14] = backRight; // back-right corner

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
    game: 'eightBall',
    config,
    currentPlayer: breaker,
    breaker,
    groups: [null, null],
    openTable: true,
    isBreak: true,
    awaitingBreakDecision: false,
    ballInHand: 'behind_headstring',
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

  // Handle decision after an illegal break if provided directly
  if (state.awaitingBreakDecision && events.opponentAccepts === false) {
    Object.assign(state, setup({ config, breaker: opp }));
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: 'behind_headstring',
      spotBalls: [],
      nextPlayer: opp,
      gameOver: false,
      winner: null,
      message: `Player ${p + 1} required a re-rack after illegal break.`,
    });
  }
  state.awaitingBreakDecision = false;
  state.shotCount += 1;

  const pocketedIds = events.pocketedBalls.map((e) => e.ball);
  const removedIds = uniqueBalls([...pocketedIds, ...events.ballsOffTable]);

  // --- BREAK SHOT ---
  if (state.isBreak || events.shotType === 'break') {
    const standardFouls = detectStandardFouls(
      events,
      {
        validFirstBalls: state.remainingBalls,
        requireFirstContact: true,
        requireCushionOrPot: false,
      },
      config
    );

    const eightOffTable = events.ballsOffTable.includes(8);
    if (eightOffTable) {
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
        message: `8-ball knocked off table on break. Player ${opp + 1} wins.`,
      });
    }

    const breakRequirementMet = config.three_ball_break_rule
      ? pocketedIds.length + events.breakBallsCrossedHeadstring >= 3 // TODO verify
      : pocketedIds.length >= 1 || events.breakCushionCount >= 4;

    if (standardFouls.length === 0 && !breakRequirementMet) {
      standardFouls.push('illegal_break');
    }

    const didFoul = standardFouls.length > 0;
    const foulType = pickMostSevereFoul(standardFouls);
    const eightPocketed = hasBallPocketed(events.pocketedBalls, 8);
    const nonEightPocketed = pocketedIds.some((b) => b !== 8);

    // 8-ball pocketed on break
    if (eightPocketed) {
      if (!didFoul) {
        if (config.eight_on_break_wins) {
          // TODO verify (league variant)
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
            message: `8-ball pocketed cleanly on the break. Player ${p + 1} wins!`,
          });
        }

        if (events.eightOnBreakChoice === 'rerack') {
          Object.assign(state, setup({ config, breaker: p }));
          return buildShotResult({
            foul: false,
            foulType: null,
            ballInHand: 'behind_headstring',
            spotBalls: [],
            nextPlayer: p,
            gameOver: false,
            winner: null,
            message: `8-ball pocketed on break; breaker chose re-rack.`,
          });
        }

        // Spot 8-ball and breaker continues (WPA)
        state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
        state.isBreak = false;
        state.openTable = true;
        state.ballInHand = false;
        state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, [8]);
        return buildShotResult({
          foul: false,
          foulType: null,
          ballInHand: false,
          spotBalls: [8],
          nextPlayer: p,
          gameOver: false,
          winner: null,
          message: `8-ball pocketed on break; 8-ball spotted and Player ${p + 1} continues.`,
        });
      }

      // 8-ball pocketed on break WITH foul/scratch
      if (events.eightOnBreakChoice === 'rerack') {
        Object.assign(state, setup({ config, breaker: opp }));
        return buildShotResult({
          foul: true,
          foulType,
          ballInHand: config.bih_8ball_break_foul,
          spotBalls: [],
          nextPlayer: opp,
          gameOver: false,
          winner: null,
          message: `Foul (${foulType}) with 8-ball on break; opponent chose re-rack.`,
        });
      }

      const foulUpdate = updateFoulCounter(state.fouls, p, true);
      state.fouls = foulUpdate.fouls;
      if (foulUpdate.threeConsecutive && config.three_foul_rule_8ball) {
        // TODO verify
        state.gameOver = true;
        state.winner = opp;
        return buildShotResult({
          foul: true,
          foulType: 'three_consecutive_fouls',
          ballInHand: false,
          spotBalls: [8],
          nextPlayer: opp,
          gameOver: true,
          winner: opp,
          message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins.`,
        });
      }

      state.isBreak = false;
      state.openTable = true;
      state.currentPlayer = opp;
      state.ballInHand = config.bih_8ball_break_foul;
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, [8]);
      return buildShotResult({
        foul: true,
        foulType,
        ballInHand: config.bih_8ball_break_foul,
        spotBalls: [8],
        nextPlayer: opp,
        gameOver: false,
        winner: null,
        message: `Foul (${foulType}) with 8-ball on break. 8-ball spotted; ball in hand behind headstring.`,
      });
    }

    // Illegal break (no scratch/standard foul other than illegal_break)
    if (foulType === 'illegal_break') {
      if (events.opponentAccepts === false) {
        Object.assign(state, setup({ config, breaker: opp }));
        return buildShotResult({
          foul: true,
          foulType: 'illegal_break',
          ballInHand: 'behind_headstring',
          spotBalls: [],
          nextPlayer: opp,
          gameOver: false,
          winner: null,
          message: `Illegal break; rack reset for Player ${opp + 1}.`,
        });
      }
      state.isBreak = false;
      state.openTable = true;
      state.awaitingBreakDecision = events.opponentAccepts !== true;
      state.currentPlayer = opp;
      state.ballInHand = false;
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
      return buildShotResult({
        foul: true,
        foulType: 'illegal_break',
        ballInHand: false,
        spotBalls: [],
        nextPlayer: opp,
        gameOver: false,
        winner: null,
        message: `Illegal break. Player ${opp + 1} may accept table or require re-rack.`,
      });
    }

    if (didFoul) {
      const foulUpdate = updateFoulCounter(state.fouls, p, true);
      state.fouls = foulUpdate.fouls;
      state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);

      if (foulUpdate.threeConsecutive && config.three_foul_rule_8ball) {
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
          message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins.`,
        });
      }

      state.isBreak = false;
      state.openTable = true;
      state.currentPlayer = opp;
      state.ballInHand = config.bih_8ball_break_foul; // TODO verify
      return buildShotResult({
        foul: true,
        foulType,
        ballInHand: config.bih_8ball_break_foul,
        spotBalls: [],
        nextPlayer: opp,
        gameOver: false,
        winner: null,
        message: `Break foul (${foulType}). Player ${opp + 1} gets ball in hand behind headstring; table remains open.`,
      });
    }

    // Clean break
    state.fouls = updateFoulCounter(state.fouls, p, false).fouls;
    state.isBreak = false;
    state.openTable = true;
    state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);
    const nextPlayer = nonEightPocketed ? p : opp;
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
      message: nonEightPocketed
        ? `Legal break with pocketed ball; table open. Player ${p + 1} continues.`
        : `Legal dry break; table open. Player ${opp + 1} to shoot.`,
    });
  }

  // --- NORMAL SHOT ---
  const myGroup = state.groups[p];
  const ownGroupRemaining = myGroup
    ? state.remainingBalls.filter((b) => getGroupBalls(myGroup).includes(b))
    : [];
  const shootingForEight = !state.openTable && ownGroupRemaining.length === 0;

  const validFirstBalls = state.openTable
    ? state.remainingBalls.filter((b) => b !== 8)
    : shootingForEight
      ? [8]
      : ownGroupRemaining;

  const standardFouls = detectStandardFouls(
    events,
    {
      validFirstBalls,
      requireFirstContact: true,
      requireCushionOrPot: true,
    },
    config
  );

  // Open table 8-ball in middle of combo check
  if (state.openTable && events.comboContainedEight && !config.open_table_8_combo_allowed) {
    // TODO verify (VNEA allows; WPA forbids)
    standardFouls.push('wrong_first_ball');
  }

  const eightOffTable = events.ballsOffTable.includes(8);
  const eightPocketed = hasBallPocketed(events.pocketedBalls, 8);
  const eightEntry = events.pocketedBalls.find((e) => e.ball === 8);
  const didFoul = standardFouls.length > 0;
  const foulType = pickMostSevereFoul(standardFouls);

  // Update remaining balls (in 8-ball object balls stay down even on foul)
  state.remainingBalls = updateRemainingBalls(state.remainingBalls, removedIds, []);

  // Immediate loss: 8 knocked off table
  if (eightOffTable) {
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
      message: `8-ball knocked off table. Player ${opp + 1} wins.`,
    });
  }

  // 8-ball pocketed on normal shot
  if (eightPocketed) {
    const calledEightProperly =
      config.slop_counts ||
      (events.calledBall === 8 &&
        (events.calledPocket === null ||
          events.calledPocket === undefined ||
          eightEntry?.pocket === events.calledPocket));

    if (!shootingForEight) {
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
        message: `8-ball pocketed before group was cleared. Player ${opp + 1} wins.`,
      });
    }

    if (didFoul) {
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
        message: `Foul (${foulType}) while pocketing the 8-ball. Player ${opp + 1} wins.`,
      });
    }

    if (!calledEightProperly) {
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
        message: `8-ball pocketed in uncalled/wrong pocket. Player ${opp + 1} wins.`,
      });
    }

    // Clean win!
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
      message: `Player ${p + 1} legally pocketed the 8-ball and wins!`,
    });
  }

  // Optional league rule: scratch on 8-ball shot loses even if 8 stays up
  if (
    shootingForEight &&
    config.scratch_on_8_loses &&
    (events.cueBallPocketed || events.cueBallOffTable)
  ) {
    // TODO verify (league variant)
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
      message: `Scratch on 8-ball shot. Player ${opp + 1} wins.`,
    });
  }

  // Standard foul (8-ball still on table)
  if (didFoul) {
    const foulUpdate = updateFoulCounter(state.fouls, p, true);
    state.fouls = foulUpdate.fouls;

    if (foulUpdate.threeConsecutive && config.three_foul_rule_8ball) {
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
        message: `Player ${p + 1} committed 3 consecutive fouls. Player ${opp + 1} wins.`,
      });
    }

    state.currentPlayer = opp;
    state.ballInHand = 'anywhere';
    const warnText =
      foulUpdate.warning && config.three_foul_rule_8ball ? ' Warning: 2 consecutive fouls.' : '';
    return buildShotResult({
      foul: true,
      foulType,
      ballInHand: 'anywhere',
      spotBalls: [],
      nextPlayer: opp,
      gameOver: false,
      winner: null,
      message: `Foul (${foulType}). Player ${opp + 1} gets ball in hand anywhere.${warnText}`,
    });
  }

  // Legal shot (no 8-ball pocketed)
  state.fouls = updateFoulCounter(state.fouls, p, false).fouls;

  if (state.openTable) {
    let claimedGroup = null;
    if (config.slop_counts) {
      const firstLegalNonEight = pocketedIds.find((b) => b !== 8);
      claimedGroup = firstLegalNonEight ? getBallGroup(firstLegalNonEight) : null;
    } else if (
      events.calledBall &&
      events.calledBall !== 8 &&
      isCalledBallInCalledPocket(events.pocketedBalls, events.calledBall, events.calledPocket)
    ) {
      claimedGroup = getBallGroup(events.calledBall);
    }

    if (claimedGroup) {
      state.groups[p] = claimedGroup;
      state.groups[opp] = claimedGroup === 'solids' ? 'stripes' : 'solids';
      state.openTable = false;
      state.ballInHand = false;
      state.currentPlayer = p;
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

    state.currentPlayer = opp;
    state.ballInHand = false;
    return buildShotResult({
      foul: false,
      foulType: null,
      ballInHand: false,
      spotBalls: [],
      nextPlayer: opp,
      gameOver: false,
      winner: null,
      message: `Table remains open. Player ${opp + 1} to shoot.`,
    });
  }

  // Closed table legal shot
  let continueTurn = false;
  if (config.slop_counts) {
    continueTurn = pocketedIds.some((b) => getBallGroup(b) === myGroup);
  } else if (
    events.calledBall &&
    getBallGroup(events.calledBall) === myGroup &&
    isCalledBallInCalledPocket(events.pocketedBalls, events.calledBall, events.calledPocket)
  ) {
    continueTurn = true;
  }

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
      ? `Player ${p + 1} legally pocketed a ball and continues.`
      : `Player ${opp + 1} to shoot.`,
  });
}
