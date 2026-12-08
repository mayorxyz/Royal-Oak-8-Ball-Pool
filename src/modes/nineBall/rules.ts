import { inspectPrimitiveFouls } from '../../core/foulPrimitives';
import { respotBall } from '../../core/rack';
import { Ball } from '../../core/types';
import {
  PlayerGroup,
  RuleSet,
  StageDef,
  StageWinCondition,
  TurnContext,
  TurnOutcome,
} from '../types';
import { getLowestNineBall } from './bot';

export function requiresNineBallPocketCall(
  balls: Ball[],
  _playerGroup: PlayerGroup,
  isBreak: boolean,
  ruleSet: RuleSet,
  winCondition?: StageWinCondition
): boolean {
  if (isBreak) return false;
  if (winCondition && winCondition.type !== 'match') return false;
  if (ruleSet.callEveryShot) return true;
  if (ruleSet.callNine) {
    const lowest = getLowestNineBall(balls);
    return lowest?.id === 9;
  }
  return false;
}

export function evaluateNineBallTurn(ctx: TurnContext): TurnOutcome {
  const {
    playKind,
    balls,
    telemetry,
    currentPlayer,
    isBreak,
    isPushOutShot,
    calledPocketId,
    shotsTaken,
    consecutiveFouls,
    bankDoneInStage,
    comboDoneInStage,
    orderedIndex,
    ruleSet,
    stageWinCondition,
  } = ctx;

  const opponent: 0 | 1 = currentPlayer === 0 ? 1 : 0;
  const groups: [PlayerGroup, PlayerGroup] = [null, null];
  const nextConsec: [number, number] = [consecutiveFouls[0], consecutiveFouls[1]];
  const primitives = inspectPrimitiveFouls(telemetry);

  const bankDoneAfterShot =
    bankDoneInStage ||
    (telemetry.cushionHitsTotal > 0 && telemetry.pocketedBallIds.length > 0);
  const comboDoneAfterShot =
    comboDoneInStage ||
    (telemetry.firstContactBallId !== null &&
      telemetry.pocketedBallIds.some((id) => id !== telemetry.firstContactBallId));

  // ================= PRACTICE MODE =================
  if (playKind === 'practice') {
    const remaining = balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking);
    return {
      foul: primitives.scratch,
      foulReason: primitives.scratch ? 'Scratch' : null,
      ballInHand: primitives.scratch,
      kitchenOnly: false,
      nextPlayer: 0,
      continueTurn: true,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: false,
      rackWinner: null,
      winReason: null,
      statusMessage: primitives.scratch
        ? 'Scratch · Place cue ball anywhere'
        : remaining.length === 0
        ? '9-ball rack cleared! Re-rack anytime'
        : '9-Ball Free Practice',
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // ================= TOUR SKILL STAGES =================
  if (stageWinCondition && stageWinCondition.type !== 'match') {
    const remaining = balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking);
    const ninePocketed = telemetry.pocketedBallIds.includes(9);

    if (stageWinCondition.type === 'nine_on_combo') {
      const hitLowest =
        telemetry.firstContactBallId !== null &&
        (!balls.some((b) => b.id > 0 && b.id < telemetry.firstContactBallId! && !b.pocketed) ||
          telemetry.firstContactBallId === 1);
      if (primitives.scratch || primitives.ballOffTable) {
        return {
          foul: true,
          foulReason: 'Scratch · Combo failed',
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: 'Cue ball fouled during the 9-ball combo challenge.',
          statusMessage: 'Combo failed · Scratch',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      if (ninePocketed && hitLowest && comboDoneAfterShot) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 0,
          winReason: `Sank the 9-ball combo in ${shotsTaken} shot${shotsTaken === 1 ? '' : 's'}!`,
          statusMessage: '9-ball combo complete',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      if (ninePocketed && !comboDoneAfterShot) {
        respotBall(balls, 9);
      }
      if (shotsTaken >= stageWinCondition.maxShots || remaining.length === 0) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: 'Missed the 9-ball combo within the shot limit.',
          statusMessage: 'Combo challenge failed',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      const left = stageWinCondition.maxShots - shotsTaken;
      return {
        foul: false,
        foulReason: null,
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: 0,
        continueTurn: true,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: false,
        rackWinner: null,
        winReason: null,
        statusMessage: `Carom 9-ball · ${left} shot${left === 1 ? '' : 's'} left`,
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    if (stageWinCondition.type === 'run_out') {
      const order = stageWinCondition.targetOrder;
      if (primitives.scratch || primitives.ballOffTable) {
        return {
          foul: true,
          foulReason: 'Scratch · Run failed',
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: 'Cue ball fouled during the rotation run-out.',
          statusMessage: 'Run failed · Scratch',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      let cursor = orderedIndex;
      for (const id of telemetry.pocketedBallIds) {
        if (id !== order[cursor]) {
          return {
            foul: true,
            foulReason: `Out of order · Needed #${order[cursor]}`,
            ballInHand: false,
            kitchenOnly: false,
            nextPlayer: 0,
            continueTurn: false,
            assignedGroups: groups,
            consecutiveFouls: nextConsec,
            rackOver: true,
            rackWinner: 1,
            winReason: `Pocketed #${id} before #${order[cursor]}.`,
            statusMessage: `Wrong ball #${id}`,
            nextOrderedIndex: cursor,
            bankDoneAfterShot,
            comboDoneAfterShot,
          };
        }
        cursor += 1;
      }
      if (cursor >= order.length || remaining.length === 0) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 0,
          winReason: `Completed rotation run-out in ${shotsTaken} shots.`,
          statusMessage: 'Rotation run-out complete',
          nextOrderedIndex: cursor,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      if (shotsTaken >= stageWinCondition.maxShots) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: `Out of shots (${stageWinCondition.maxShots} max).`,
          statusMessage: 'Out of shots',
          nextOrderedIndex: cursor,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      return {
        foul: false,
        foulReason: null,
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: 0,
        continueTurn: true,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: false,
        rackWinner: null,
        winReason: null,
        statusMessage: `Next #${order[cursor]} · ${stageWinCondition.maxShots - shotsTaken} left`,
        nextOrderedIndex: cursor,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    if (stageWinCondition.type === 'safety_stage') {
      const foulReason = primitives.scratch
        ? 'Scratch'
        : primitives.ballOffTable
        ? 'Ball left table'
        : primitives.noContact
        ? 'No object ball hit'
        : primitives.noCushionAfterContact
        ? 'No cushion after contact'
        : null;
      if (foulReason) {
        return {
          foul: true,
          foulReason,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: `${foulReason}. Zero fouls allowed on this safety drill.`,
          statusMessage: 'Safety failed',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      if (remaining.length === 0) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 0,
          winReason: `Zero-foul 9-ball clearance in ${shotsTaken} shots.`,
          statusMessage: 'Safety clear complete',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      if (shotsTaken >= stageWinCondition.maxShots) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: `Out of shots (${stageWinCondition.maxShots} max).`,
          statusMessage: 'Out of shots',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      return {
        foul: false,
        foulReason: null,
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: 0,
        continueTurn: true,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: false,
        rackWinner: null,
        winReason: null,
        statusMessage: `${remaining.length} left · ${stageWinCondition.maxShots - shotsTaken} left`,
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    // clear_shots / bank_shot / combo_kick
    if (primitives.scratch || primitives.ballOffTable) {
      return {
        foul: true,
        foulReason: 'Scratch · Challenge failed',
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: 0,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: true,
        rackWinner: 1,
        winReason: 'Scratched during the stage challenge.',
        statusMessage: 'Challenge failed',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }
    if (remaining.length === 0) {
      if (stageWinCondition.type === 'bank_shot' && !bankDoneAfterShot) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: 'Cleared without completing a cushion bank pot.',
          statusMessage: 'Bank shot required',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      if (stageWinCondition.type === 'combo_kick' && !comboDoneAfterShot && !bankDoneAfterShot) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: 'Cleared without completing a combo or kick pot.',
          statusMessage: 'Combo or kick required',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      return {
        foul: false,
        foulReason: null,
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: 0,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: true,
        rackWinner: 0,
        winReason: `Cleared all target balls in ${shotsTaken} shots.`,
        statusMessage: 'Challenge cleared',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }
    const maxS = 'maxShots' in stageWinCondition ? stageWinCondition.maxShots : 8;
    if (shotsTaken >= maxS) {
      return {
        foul: false,
        foulReason: null,
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: 0,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: true,
        rackWinner: 1,
        winReason: `Out of shots (${maxS} max).`,
        statusMessage: 'Out of shots',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }
    return {
      foul: false,
      foulReason: null,
      ballInHand: false,
      kitchenOnly: false,
      nextPlayer: 0,
      continueTurn: true,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: false,
      rackWinner: null,
      winReason: null,
      statusMessage: `${remaining.length} left · ${maxS - shotsTaken} shot${
        maxS - shotsTaken === 1 ? '' : 's'
      } left`,
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // ================= STANDARD 9-BALL RACK RULES =================
  const ninePocketed = telemetry.pocketedBallIds.includes(9);

  // Determine lowest ball that was on table BEFORE this shot (active balls + balls potted this shot)
  const candidatesForLowest = balls.filter(
    (b) =>
      b.id >= 1 &&
      b.id <= 9 &&
      ((!b.pocketed && !b.sinking) || telemetry.pocketedBallIds.includes(b.id))
  );
  candidatesForLowest.sort((a, b) => a.id - b.id);
  const lowestBeforeShot = candidatesForLowest[0] ?? null;

  // Push-out shot (legal in L2+ right after break)
  if (isPushOutShot) {
    if (ninePocketed) {
      respotBall(balls, 9);
    }
    if (primitives.scratch || primitives.ballOffTable) {
      nextConsec[currentPlayer] += 1;
      if (ruleSet.threeFoulsLoss && nextConsec[currentPlayer] >= 3) {
        return {
          foul: true,
          foulReason: '3 consecutive fouls',
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: opponent,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: opponent,
          winReason: 'Committed 3 consecutive fouls.',
          statusMessage: '3 consecutive fouls · Loss',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      return {
        foul: true,
        foulReason: 'Scratch on push-out',
        ballInHand: true,
        kitchenOnly: false,
        nextPlayer: opponent,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: false,
        rackWinner: null,
        winReason: null,
        statusMessage: 'Scratch on push-out · Ball in hand',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    nextConsec[currentPlayer] = 0;
    return {
      foul: false,
      foulReason: null,
      ballInHand: false,
      kitchenOnly: false,
      nextPlayer: opponent,
      continueTurn: false,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: false,
      rackWinner: null,
      winReason: null,
      statusMessage: 'Push-out played · Opponent decides',
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
      pushOutRespondPending: true,
    };
  }

  // Evaluate fouls (always BIH anywhere in 9-ball, 9 respotted on foul)
  let foulReason: string | null = null;
  if (primitives.scratch) {
    foulReason = 'Scratch · Cue ball pocketed';
  } else if (primitives.ballOffTable) {
    foulReason = 'Foul · Ball left the table';
  } else if (primitives.noContact) {
    foulReason = 'Foul · Hit no object ball';
  } else if (lowestBeforeShot && telemetry.firstContactBallId !== lowestBeforeShot.id) {
    foulReason = `Foul · Must hit #${lowestBeforeShot.id} first`;
  } else if (ruleSet.cushionRequired && !isBreak && primitives.noCushionAfterContact) {
    foulReason = 'Foul · No cushion after contact';
  }

  if (foulReason !== null) {
    if (ninePocketed) {
      respotBall(balls, 9);
    }
    nextConsec[currentPlayer] += 1;
    if (ruleSet.threeFoulsLoss && nextConsec[currentPlayer] >= 3) {
      return {
        foul: true,
        foulReason: '3 consecutive fouls',
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: opponent,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: true,
        rackWinner: opponent,
        winReason: 'Committed 3 consecutive fouls (L3+ rule).',
        statusMessage: '3 consecutive fouls · Rack lost',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    return {
      foul: true,
      foulReason,
      ballInHand: true,
      kitchenOnly: false,
      nextPlayer: opponent,
      continueTurn: false,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: false,
      rackWinner: null,
      winReason: null,
      statusMessage: `${foulReason} · Ball in hand anywhere${
        ruleSet.threeFoulsLoss && nextConsec[currentPlayer] === 2 ? ' (2 fouls!)' : ''
      }`,
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // Legal shot resets consecutive fouls
  nextConsec[currentPlayer] = 0;

  // Check legal 9-ball pot (break, combo, or direct)
  if (ninePocketed) {
    const ninePocket = telemetry.pocketedBallPockets[9];
    const mustCallNine = !isBreak && Boolean(ruleSet.callNine || ruleSet.callEveryShot);
    if (mustCallNine && (calledPocketId === null || ninePocket !== calledPocketId)) {
      respotBall(balls, 9);
      return {
        foul: false,
        foulReason: null,
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: opponent,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: false,
        rackWinner: null,
        winReason: null,
        statusMessage: 'Uncalled 9-ball respotted · Turn passes',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    return {
      foul: false,
      foulReason: null,
      ballInHand: false,
      kitchenOnly: false,
      nextPlayer: currentPlayer,
      continueTurn: false,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: true,
      rackWinner: currentPlayer,
      winReason: isBreak
        ? '9-ball on the break!'
        : lowestBeforeShot && lowestBeforeShot.id !== 9
        ? 'Legal 9-ball combo wins the rack!'
        : 'Legally pocketed the 9-ball!',
      statusMessage: '9-Ball pocketed · Rack won',
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // Non-9 balls pocketed legally
  const potted = telemetry.pocketedBallIds.filter((id) => id !== 9);
  if (potted.length > 0) {
    if (!isBreak && ruleSet.callEveryShot) {
      const calledHit = potted.some(
        (id) => calledPocketId !== null && telemetry.pocketedBallPockets[id] === calledPocketId
      );
      if (!calledHit) {
        return {
          foul: false,
          foulReason: null,
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: opponent,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: false,
          rackWinner: null,
          winReason: null,
          statusMessage: 'Slop pot · Turn passes',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
          offerPushOut: isBreak && Boolean(ruleSet.pushOutAfterBreak),
        };
      }
    }

    const nextLowest = getLowestNineBall(balls);
    return {
      foul: false,
      foulReason: null,
      ballInHand: false,
      kitchenOnly: false,
      nextPlayer: currentPlayer,
      continueTurn: true,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: false,
      rackWinner: null,
      winReason: null,
      statusMessage: isBreak
        ? `Break pot · Shoot #${nextLowest?.id ?? 9}`
        : `Clean pot · Shoot #${nextLowest?.id ?? 9}`,
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
      offerPushOut: isBreak && Boolean(ruleSet.pushOutAfterBreak),
    };
  }

  const nextLowest = getLowestNineBall(balls);
  return {
    foul: false,
    foulReason: null,
    ballInHand: false,
    kitchenOnly: false,
    nextPlayer: opponent,
    continueTurn: false,
    assignedGroups: groups,
    consecutiveFouls: nextConsec,
    rackOver: false,
    rackWinner: null,
    winReason: null,
    statusMessage: `Turn passes · Shoot #${nextLowest?.id ?? 9}`,
    nextOrderedIndex: orderedIndex,
    bankDoneAfterShot,
    comboDoneAfterShot,
    offerPushOut: isBreak && Boolean(ruleSet.pushOutAfterBreak),
  };
}

export function computeNineBallStars(params: {
  won: boolean;
  stage: StageDef;
  balls: Ball[];
  shotsTaken: number;
  foulsCommitted: number;
  avgShotRatioUsed: number;
}): number {
  if (!params.won) return 0;
  let stars = 1;
  const wc = params.stage.winCondition;

  if (wc.type === 'match') {
    const activeCount = params.balls.filter((b) => b.id !== 0 && !b.pocketed).length;
    if (params.shotsTaken <= 12 || params.avgShotRatioUsed <= 0.65 || activeCount >= 2) {
      stars += 1;
    }
    if (params.foulsCommitted === 0) stars += 1;
    return Math.min(3, stars);
  }

  const maxS = 'maxShots' in wc ? wc.maxShots : 6;
  const totalBalls = params.balls.filter((b) => b.id !== 0).length;
  if (params.shotsTaken < maxS || params.shotsTaken <= totalBalls) stars += 1;
  if (params.foulsCommitted === 0 && (params.shotsTaken < maxS || params.avgShotRatioUsed <= 0.7)) {
    stars += 1;
  }
  return Math.min(3, stars);
}
