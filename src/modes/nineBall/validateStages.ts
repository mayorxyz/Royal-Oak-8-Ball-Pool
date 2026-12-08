import {
  chooseBotCuePlacement,
  findBankShotCandidates,
  findComboCandidates,
  findDirectPotCandidates,
  findSafetyCandidate,
  inferRealisticCalledPocket,
  isSegmentClear,
} from '../../core/aiming';
import { BALL_RADIUS } from '../../core/constants';
import { createEmptyTelemetry, stepPhysicsFrame, strikeCueBall } from '../../core/physics';
import { findSafeCueSpawn, seededRng } from '../../core/rack';
import { Ball } from '../../core/types';
import { PlayerGroup, StageDef } from '../types';
import {
  botDecideNineBallPushOutAccept,
  computeNineBallBotShot,
  getLowestNineBall,
  nineBallBotPlaceCueBall,
} from './bot';
import { evaluateNineBallTurn } from './rules';
import { NINE_BALL_STAGES, createNineBallStageRack } from './stages';

const RUNS_PER_STAGE = 50;

function simulateShot(balls: Ball[], shot: { angle: number; power: number; spinX: number; spinY: number }) {
  const telemetry = createEmptyTelemetry();
  strikeCueBall(balls, shot, 1, 1);
  let safety = 0;
  while (safety++ < 2200) {
    const res = stepPhysicsFrame(balls, telemetry);
    if (!res.active) break;
  }
  return telemetry;
}

function chooseMidSkillNineBallHumanShot(params: {
  stage: StageDef;
  balls: Ball[];
  isBreak: boolean;
  orderedIndex: number;
  bankDone: boolean;
  comboDone: boolean;
  rng: () => number;
}) {
  const { stage, balls, isBreak, orderedIndex, bankDone, comboDone, rng } = params;
  const wc = stage.winCondition;
  const cue = balls.find((b) => b.id === 0);
  const lowest = getLowestNineBall(balls);
  if (!cue || cue.pocketed || !lowest) {
    return { shot: { angle: 0, power: 0.7, spinX: 0, spinY: 0 }, calledPocketId: 2, isPushOut: false };
  }

  if (isBreak) {
    const baseAngle = Math.atan2(lowest.y - cue.y, lowest.x - cue.x);
    return {
      shot: { angle: baseAngle + (rng() * 2 - 1) * 0.015, power: 0.94, spinX: 0, spinY: 0 },
      calledPocketId: null as number | null,
      isPushOut: false,
    };
  }

  const active = balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking);
  let legalTargets: Ball[] = [lowest];

  if (wc.type === 'run_out') {
    const nextId = wc.targetOrder[orderedIndex];
    const t = active.find((b) => b.id === nextId);
    legalTargets = t ? [t] : [lowest];
  }

  let best = null as ReturnType<typeof findDirectPotCandidates>[number] | null;

  if (wc.type === 'nine_on_combo') {
    const nine = active.find((b) => b.id === 9);
    if (nine && nine.id !== lowest.id) {
      const combos = findComboCandidates(cue, [lowest], [nine], balls);
      best = combos[0] ?? null;
    }
  } else if (wc.type === 'bank_shot' && !bankDone) {
    const banks = findBankShotCandidates(cue, legalTargets, balls);
    best = banks[0] ?? null;
  } else if (wc.type === 'combo_kick' && !comboDone && !bankDone) {
    const combos = findComboCandidates(cue, legalTargets, active, balls);
    const banks = findBankShotCandidates(cue, legalTargets, balls);
    best = combos[0] ?? banks[0] ?? null;
  }

  if (!best) {
    const direct = findDirectPotCandidates(cue, legalTargets, balls, {
      avoidScratch: true,
      highAccuracy: true,
    });
    best = direct[0] ?? null;
  }

  if (!best && wc.type === 'match') {
    const nine = active.find((b) => b.id === 9);
    if (nine && nine.id !== lowest.id) {
      const combos = findComboCandidates(cue, [lowest], [nine], balls);
      best = combos[0] ?? null;
    }
  }

  if (!best) {
    const banks = findBankShotCandidates(cue, legalTargets, balls);
    best = banks[0] ?? null;
  }

  if (!best && wc.type === 'match') {
    best = findSafetyCandidate(cue, legalTargets, balls, false);
  }

  if (!best && legalTargets.length > 0) {
    const t = legalTargets[0];
    const clear = isSegmentClear(cue.x, cue.y, t.x, t.y, balls, [0, t.id], BALL_RADIUS * 1.8);
    best = {
      targetId: t.id,
      pocketId: null,
      angle: Math.atan2(t.y - cue.y, t.x - cue.x),
      power: clear && wc.type !== 'match' ? 0.85 : 0.62,
      spinX: 0,
      spinY: 0,
      score: 0,
      alignment: 1,
      kind: 'safety',
    };
  }

  const guidePrecision = stage.guideDisabled
    ? 0.012
    : stage.firstContactGuideOnly
    ? 0.009
    : 0.004 + (1 - stage.guideMultiplier) * 0.006;

  const errAngle = wc.type === 'match' ? 0.021 : guidePrecision;
  const errPower = wc.type === 'match' ? 0.048 : 0.03;
  const basePower =
    best?.kind === 'direct'
      ? Math.min(0.68, Math.max(0.36, best.power * 0.84))
      : best?.power ?? 0.55;

  const finalAngle = (best?.angle ?? 0) + (rng() * 2 - 1) * errAngle;
  const finalPower = Math.max(0.24, Math.min(0.95, basePower + (rng() * 2 - 1) * errPower));
  const legalIds = legalTargets.map((b) => b.id);
  const calledPocketId =
    best?.pocketId ?? inferRealisticCalledPocket(cue, balls, finalAngle, legalIds) ?? 2;

  return {
    shot: { angle: finalAngle, power: finalPower, spinX: best?.spinX ?? 0, spinY: best?.spinY ?? 0 },
    calledPocketId,
    isPushOut: false,
  };
}

function simulateSingleStage(stage: StageDef, runIndex: number): boolean {
  const rng = seededRng(stage.numericId * 1307 + runIndex * 409 + 11);
  const wc = stage.winCondition;
  const raceTo = wc.type === 'match' ? wc.raceTo : 1;
  const rackWins: [number, number] = [0, 0];

  while (rackWins[0] < raceTo && rackWins[1] < raceTo) {
    const balls = createNineBallStageRack(stage);
    const totalRacks = rackWins[0] + rackWins[1];
    let currentPlayer: 0 | 1 =
      wc.type !== 'match'
        ? 0
        : stage.breakOwner === 'alternate'
        ? ((totalRacks % 2) as 0 | 1)
        : stage.breakOwner === 'bot_on_boss'
        ? stage.ruleSet.alternatingBreak
          ? totalRacks % 2 === 0
            ? 1
            : 0
          : 1
        : 0;

    let isBreak = wc.type === 'match' || wc.type === 'break_and_run';
    let shotsTaken = 0;
    let consecutiveFouls: [number, number] = [0, 0];
    let bankDone = false;
    let comboDone = false;
    let orderedIndex = 0;
    let ballInHand = false;
    let pushOutAvailable = false;
    let guard = 0;

    while (guard++ < 120) {
      const cue = balls.find((b) => b.id === 0);
      if (cue && (cue.pocketed || ballInHand)) {
        const lowest = getLowestNineBall(balls);
        const pos =
          currentPlayer === 1
            ? nineBallBotPlaceCueBall(balls, null, false)
            : chooseBotCuePlacement(balls, lowest ? [lowest] : [], false);
        const safe = pos ?? findSafeCueSpawn(balls, false);
        cue.pocketed = false;
        cue.sinking = false;
        cue.sinkProgress = 0;
        cue.x = safe.x;
        cue.y = safe.y;
        cue.vx = 0;
        cue.vy = 0;
        ballInHand = false;
      }

      const shotChoice =
        currentPlayer === 1
          ? computeNineBallBotShot({
              balls,
              botGroup: null,
              difficulty: stage.botTier,
              isBreak,
              errorScale: stage.botErrorScale,
              safetyEnabled: stage.safetyEnabled,
              snookerEnabled: stage.snookerEnabled,
              ruleSet: stage.ruleSet,
              pushOutAvailable,
            })
          : chooseMidSkillNineBallHumanShot({
              stage,
              balls,
              isBreak,
              orderedIndex,
              bankDone,
              comboDone,
              rng,
            });

      const telemetry = simulateShot(balls, shotChoice.shot);
      shotsTaken += 1;

      const evalRes = evaluateNineBallTurn({
        playKind: 'tour',
        balls,
        telemetry,
        currentPlayer,
        playerGroups: [null, null] as [PlayerGroup, PlayerGroup],
        isBreak,
        isPushOutShot: Boolean(shotChoice.isPushOut),
        calledPocketId: shotChoice.calledPocketId,
        shotsTaken,
        consecutiveFouls,
        foulsCommitted: 0,
        bankDoneInStage: bankDone,
        comboDoneInStage: comboDone,
        orderedIndex,
        ruleSet: stage.ruleSet,
        stageWinCondition: wc,
      });

      bankDone = evalRes.bankDoneAfterShot;
      comboDone = evalRes.comboDoneAfterShot;
      orderedIndex = evalRes.nextOrderedIndex;
      consecutiveFouls = evalRes.consecutiveFouls;
      ballInHand = evalRes.ballInHand;
      isBreak = false;
      pushOutAvailable = Boolean(evalRes.offerPushOut);

      if (evalRes.rackOver) {
        if (evalRes.rackWinner === 0) rackWins[0] += 1;
        else rackWins[1] += 1;
        break;
      }

      if (evalRes.pushOutRespondPending) {
        const responder = evalRes.nextPlayer;
        const accept =
          responder === 1
            ? botDecideNineBallPushOutAccept(balls, stage.botTier)
            : true;
        currentPlayer = accept ? responder : currentPlayer;
      } else {
        currentPlayer = evalRes.nextPlayer;
      }
    }

    if (guard >= 120) {
      rackWins[1] += 1;
    }
  }

  return rackWins[0] >= raceTo;
}

function parseWorldsArg(): Set<number> | null {
  const arg = process.argv.find((a) => a.startsWith('--worlds='));
  if (!arg) return null;
  const nums = arg
    .slice('--worlds='.length)
    .split(',')
    .map((n) => Number(n.trim()))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 10);
  return nums.length > 0 ? new Set(nums) : null;
}

function main() {
  const worldFilter = parseWorldsArg();
  const stages = worldFilter
    ? NINE_BALL_STAGES.filter((s) => worldFilter.has(s.world))
    : NINE_BALL_STAGES;

  let prevRate: number | null = null;
  const failures: string[] = [];

  for (const stage of stages) {
    let wins = 0;
    for (let r = 0; r < RUNS_PER_STAGE; r++) {
      if (simulateSingleStage(stage, r)) wins += 1;
    }
    const rate = wins / RUNS_PER_STAGE;
    const drop = prevRate !== null ? prevRate - rate : 0;
    const flag =
      rate < 0.25 ? 'LOW_WIN_RATE' : drop > 0.15 && prevRate !== null ? `DROP_${Math.round(drop * 100)}%` : 'OK';
    console.log(
      `9-Ball W${stage.world} S${stage.numericId.toString().padStart(3, '0')} [${stage.winCondition.type}]: ${wins}/${RUNS_PER_STAGE} (${Math.round(rate * 100)}%) · ${flag}`
    );
    if (rate < 0.25) {
      failures.push(`Stage ${stage.id} (${stage.title}): ${Math.round(rate * 100)}% < 25%`);
    }
    prevRate = rate;
  }

  if (failures.length > 0) {
    console.error('\nFailed stages (<25%):');
    for (const f of failures) console.error(' -', f);
    process.exitCode = 1;
  } else {
    console.log('\nAll tested 9-Ball stages passed >= 25% win rate.');
  }
}

main();
