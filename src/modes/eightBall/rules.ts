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
import { getEightBallGroup, getEightBallLegalTargets } from './bot';

export function getEightBallLegalTargetIds(
  balls: Ball[],
  playerGroup: PlayerGroup,
  isBreak: boolean
): number[] {
  if (isBreak) {
    return balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking).map((b) => b.id);
  }
  return getEightBallLegalTargets(balls, playerGroup).map((b) => b.id);
}

export function requiresEightBallPocketCall(
  balls: Ball[],
  playerGroup: PlayerGroup,
  isBreak: boolean,
  ruleSet: RuleSet,
  winCondition?: StageWinCondition
): boolean {
  if (isBreak) return false;
  if (winCondition && winCondition.type !== 'match') return false;
  if (ruleSet.callEveryShot) return true;
  if (ruleSet.callEight) {
    const targets = getEightBallLegalTargets(balls, playerGroup);
    return targets.length === 1 && targets[0].id === 8;
  }
  return false;
}

export function evaluateEightBallTurn(ctx: TurnContext): TurnOutcome {
  const {
    playKind,
    balls,
    telemetry,
    currentPlayer,
    playerGroups,
    isBreak,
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
  const groups: [PlayerGroup, PlayerGroup] = [playerGroups[0], playerGroups[1]];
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
    const msg = primitives.scratch
      ? 'Scratch · Place cue ball anywhere'
      : telemetry.pocketedBallIds.length > 0
      ? `Pocketed ${telemetry.pocketedBallIds.length} ball${telemetry.pocketedBallIds.length > 1 ? 's' : ''}`
      : remaining.length === 0
      ? 'Table cleared! Re-rack anytime'
      : 'Free Practice';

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
      statusMessage: msg,
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // ================= TOUR SKILL STAGES =================
  if (stageWinCondition && stageWinCondition.type !== 'match') {
    const remaining = balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking);

    // Run out (ordered sequence)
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
          winReason: 'Cue ball fouled during the run-out.',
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
            winReason: `Pocketed #${id} out of order (expected #${order[cursor]}).`,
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
          winReason: `Ran out all ${order.length} balls in order in ${shotsTaken} shots.`,
          statusMessage: 'Run-out complete',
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
          winReason: `Out of shots (${stageWinCondition.maxShots} max) with ${order.length - cursor} left.`,
          statusMessage: 'Out of shots',
          nextOrderedIndex: cursor,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }

      const shotsLeft = stageWinCondition.maxShots - shotsTaken;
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
        statusMessage: `Next #${order[cursor]} · ${shotsLeft} shot${shotsLeft === 1 ? '' : 's'} left`,
        nextOrderedIndex: cursor,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    // Break & Run
    if (stageWinCondition.type === 'break_and_run') {
      if (primitives.scratch || primitives.ballOffTable) {
        return {
          foul: true,
          foulReason: 'Scratch on break-and-run',
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: 0,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: 1,
          winReason: 'Cue ball scratched during the break-and-run.',
          statusMessage: 'Run ended · Scratch',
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
          winReason: `Break & run cleared in ${shotsTaken} consecutive shots.`,
          statusMessage: 'Break & run complete',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      if (telemetry.pocketedBallIds.length === 0) {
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
          winReason: isBreak
            ? 'Dry break — must sink a ball on the break.'
            : 'Missed pot — break-and-run ended.',
          statusMessage: isBreak ? 'Dry break' : 'Missed pot',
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
        statusMessage: `${remaining.length} left · Keep running`,
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    // Safety stage: zero-foul clear (must contact object ball and hit rail or pot every shot)
    if (stageWinCondition.type === 'safety_stage') {
      const foulReason = primitives.scratch
        ? 'Scratch · Cue ball pocketed'
        : primitives.ballOffTable
        ? 'Foul · Ball left the table'
        : primitives.noContact
        ? 'Foul · Hit no object ball'
        : primitives.noCushionAfterContact
        ? 'Foul · No cushion after contact'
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
          winReason: `${foulReason}. Zero fouls allowed on this safety clear.`,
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
          winReason: `Clean zero-foul clearance in ${shotsTaken} shots.`,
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
        statusMessage: `${remaining.length} left · ${left} shot${left === 1 ? '' : 's'} · No fouls`,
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
          winReason: 'Cleared the table without completing a cushion bank pot.',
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
        winReason: `Cleared all target balls in ${shotsTaken} shot${shotsTaken === 1 ? '' : 's'}.`,
        statusMessage: 'Challenge cleared',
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
        winReason: `Out of shots (${stageWinCondition.maxShots} max) with ${remaining.length} left.`,
        statusMessage: 'Out of shots',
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
      statusMessage: `${remaining.length} left · ${left} shot${left === 1 ? '' : 's'} left`,
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // ================= STANDARD 8-BALL RACK RULES =================
  const eightPocketed = telemetry.pocketedBallIds.includes(8);
  const nonEightPocketed = telemetry.pocketedBallIds.filter((id) => id !== 8);

  // 1. Break shot
  if (isBreak) {
    if (eightPocketed) {
      if (primitives.scratch || primitives.ballOffTable) {
        return {
          foul: true,
          foulReason: 'Scratched with 8-ball on break',
          ballInHand: false,
          kitchenOnly: false,
          nextPlayer: opponent,
          continueTurn: false,
          assignedGroups: groups,
          consecutiveFouls: nextConsec,
          rackOver: true,
          rackWinner: opponent,
          winReason: 'Cue ball scratched when 8-ball dropped on the break.',
          statusMessage: 'Loss · Scratch on 8-ball break',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
      respotBall(balls, 8);
    }

    if (primitives.scratch || primitives.ballOffTable) {
      nextConsec[currentPlayer] += 1;
      return {
        foul: true,
        foulReason: 'Scratch on break',
        ballInHand: true,
        kitchenOnly: !ruleSet.ballInHandAnywhere,
        nextPlayer: opponent,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: false,
        rackWinner: null,
        winReason: null,
        statusMessage: ruleSet.ballInHandAnywhere
          ? 'Foul on break · Ball in hand anywhere'
          : 'Foul on break · Place behind head string',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    nextConsec[currentPlayer] = 0;
    if (nonEightPocketed.length > 0) {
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
        statusMessage: 'Pocketed on break · Table is open',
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
      nextPlayer: opponent,
      continueTurn: false,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: false,
      rackWinner: null,
      winReason: null,
      statusMessage: 'Table open · Turn passes',
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // 2. Determine target group before shot
  const myGroup = groups[currentPlayer];
  const remainingMyGroup =
    myGroup === null
      ? 7
      : balls.filter((b) => !b.pocketed && !b.sinking && getEightBallGroup(b.id) === myGroup).length;
  const shootingForEight = myGroup !== null && remainingMyGroup === 0;

  let foulReason: string | null = null;
  if (primitives.scratch) {
    foulReason = 'Scratch · Cue ball pocketed';
  } else if (primitives.ballOffTable) {
    foulReason = 'Foul · Ball jumped off table';
  } else if (primitives.noContact) {
    foulReason = 'Foul · Hit no object ball';
  } else {
    const firstGroup = getEightBallGroup(telemetry.firstContactBallId!);
    if (myGroup === null && firstGroup === 'eight') {
      foulReason = 'Foul · Hit 8-ball first on open table';
    } else if (myGroup === 'solid' && !shootingForEight && firstGroup !== 'solid') {
      foulReason = 'Foul · Must strike a Solid first';
    } else if (myGroup === 'stripe' && !shootingForEight && firstGroup !== 'stripe') {
      foulReason = 'Foul · Must strike a Stripe first';
    } else if (shootingForEight && firstGroup !== 'eight') {
      foulReason = 'Foul · Must strike the 8-ball first';
    } else if (ruleSet.cushionRequired && primitives.noCushionAfterContact) {
      foulReason = 'Foul · No cushion after contact';
    }
  }

  const isFoul = foulReason !== null;

  // 3. Always: potting 8 early or off-table = loss; L6 scratch on 8 = loss
  if (eightPocketed) {
    if (!shootingForEight || isFoul) {
      const lossReason = !shootingForEight
        ? 'Pocketed the 8-ball before clearing their group.'
        : foulReason || 'Fouled while pocketing the 8-ball.';
      return {
        foul: true,
        foulReason: lossReason,
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: opponent,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: true,
        rackWinner: opponent,
        winReason: lossReason,
        statusMessage: '8-Ball Foul · Rack lost',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    const eightPocket = telemetry.pocketedBallPockets[8];
    const mustCallEight = Boolean(ruleSet.callEight || ruleSet.callEveryShot);
    if (mustCallEight && (calledPocketId === null || eightPocket !== calledPocketId)) {
      return {
        foul: false,
        foulReason: 'Uncalled 8-ball pocket',
        ballInHand: false,
        kitchenOnly: false,
        nextPlayer: opponent,
        continueTurn: false,
        assignedGroups: groups,
        consecutiveFouls: nextConsec,
        rackOver: true,
        rackWinner: opponent,
        winReason:
          calledPocketId === null
            ? 'Pocketed the 8-ball without calling a pocket.'
            : 'Pocketed the 8-ball into an uncalled pocket.',
        statusMessage: 'Wrong pocket · 8-ball lost',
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
      winReason: 'Legally pocketed the 8-ball!',
      statusMessage: '8-Ball pocketed · Rack won',
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // L6: Scratch while shooting for the 8-ball = immediate loss
  if (ruleSet.scratchOnEightLoss && shootingForEight && primitives.scratch) {
    return {
      foul: true,
      foulReason: 'Scratch on the 8-ball',
      ballInHand: false,
      kitchenOnly: false,
      nextPlayer: opponent,
      continueTurn: false,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: true,
      rackWinner: opponent,
      winReason: 'Scratched while playing on the 8-ball (L6 rule).',
      statusMessage: 'Scratch on 8 · Rack lost',
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // 4. Non-8 foul handling + L6 3 consecutive fouls check
  if (isFoul) {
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
        winReason: 'Committed 3 consecutive fouls (L6 rule).',
        statusMessage: '3 consecutive fouls · Loss',
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }

    const kitchenOnly = !ruleSet.ballInHandAnywhere && primitives.scratch;
    // In L1/L2, non-scratch fouls still grant ball-in-hand behind head string unless L3+ anywhere
    const giveBih = ruleSet.ballInHandAnywhere || primitives.scratch || ruleSet.level >= 2;
    return {
      foul: true,
      foulReason,
      ballInHand: giveBih,
      kitchenOnly: !ruleSet.ballInHandAnywhere,
      nextPlayer: opponent,
      continueTurn: false,
      assignedGroups: groups,
      consecutiveFouls: nextConsec,
      rackOver: false,
      rackWinner: null,
      winReason: null,
      statusMessage: `${foulReason} · ${
        !ruleSet.ballInHandAnywhere ? 'Behind line' : 'Ball in hand'
      }${ruleSet.threeFoulsLoss && nextConsec[currentPlayer] === 2 ? ' (2 fouls!)' : ''}`,
      nextOrderedIndex: orderedIndex,
      bankDoneAfterShot,
      comboDoneAfterShot,
    };
  }

  // Legal shot resets consecutive fouls
  nextConsec[currentPlayer] = 0;

  // 5. Open table group assignment (L4 callEveryShot checks called pocket)
  if (groups[0] === null && nonEightPocketed.length > 0) {
    let validPotted = nonEightPocketed;
    if (ruleSet.callEveryShot) {
      validPotted = nonEightPocketed.filter(
        (id) => calledPocketId !== null && telemetry.pocketedBallPockets[id] === calledPocketId
      );
      if (validPotted.length === 0) {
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
          statusMessage: 'Slop pot — Table stays open, turn passes',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
    }

    const firstGroup = getEightBallGroup(validPotted[0]);
    if (firstGroup === 'solid' || firstGroup === 'stripe') {
      groups[currentPlayer] = firstGroup;
      groups[opponent] = firstGroup === 'solid' ? 'stripe' : 'solid';
      const label = firstGroup === 'solid' ? 'Solids (1–7)' : 'Stripes (9–15)';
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
        statusMessage: `Claimed ${label}`,
        nextOrderedIndex: orderedIndex,
        bankDoneAfterShot,
        comboDoneAfterShot,
      };
    }
  }

  // 6. Groups already assigned
  const ownPotted =
    myGroup !== null
      ? nonEightPocketed.filter((id) => getEightBallGroup(id) === myGroup)
      : [];

  if (ownPotted.length > 0) {
    if (ruleSet.callEveryShot) {
      const calledHit = ownPotted.some(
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
          statusMessage: 'Slop pot — Turn passes',
          nextOrderedIndex: orderedIndex,
          bankDoneAfterShot,
          comboDoneAfterShot,
        };
      }
    }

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
      statusMessage: 'Clean pot · Shoot again',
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
    nextPlayer: opponent,
    continueTurn: false,
    assignedGroups: groups,
    consecutiveFouls: nextConsec,
    rackOver: false,
    rackWinner: null,
    winReason: null,
    statusMessage: 'Turn passes',
    nextOrderedIndex: orderedIndex,
    bankDoneAfterShot,
    comboDoneAfterShot,
  };
}

export function computeEightBallStars(params: {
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
    const activeNonEight = params.balls.filter((b) => b.id !== 0 && b.id !== 8 && !b.pocketed).length;
    const efficient =
      params.shotsTaken <= 15 || params.avgShotRatioUsed <= 0.65 || activeNonEight >= 3;
    if (efficient) stars += 1;
    if (params.foulsCommitted === 0) stars += 1;
    return Math.min(3, stars);
  }

  if (wc.type === 'break_and_run') {
    const count = Math.max(2, wc.ballCount);
    if (params.shotsTaken <= count + 1) stars += 1;
    if (params.foulsCommitted === 0) stars += 1;
    return Math.min(3, stars);
  }

  const maxS = 'maxShots' in wc ? wc.maxShots : 8;
  const ballTotal = params.balls.filter((b) => b.id !== 0).length;
  if (params.shotsTaken < maxS || params.shotsTaken <= ballTotal) stars += 1;
  if (params.foulsCommitted === 0 && (params.shotsTaken < maxS || params.avgShotRatioUsed <= 0.7)) {
    stars += 1;
  }
  return Math.min(3, stars);
}
