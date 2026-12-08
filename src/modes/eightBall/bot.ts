import {
  chooseBotCuePlacement,
  findBankShotCandidates,
  findDirectPotCandidates,
  findSafetyCandidate,
  isSegmentClear,
} from '../../core/aiming';
import { BALL_RADIUS } from '../../core/constants';
import { Ball, ShotInput } from '../../core/types';
import { BotTier, PlayerGroup, RuleSet } from '../types';
import { EIGHT_BALL_CONFIG } from './config';

export function getEightBallGroup(id: number): 'cue' | 'solid' | 'stripe' | 'eight' {
  if (id === 0) return 'cue';
  if (id === 8) return 'eight';
  if (id >= 1 && id <= 7) return 'solid';
  return 'stripe';
}

export function getEightBallLegalTargets(
  balls: Ball[],
  playerGroup: PlayerGroup
): Ball[] {
  const active = balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking);
  if (playerGroup === null) {
    return active.filter((b) => b.id !== 8);
  }
  const groupBalls = active.filter((b) => getEightBallGroup(b.id) === playerGroup);
  if (groupBalls.length === 0) {
    return active.filter((b) => b.id === 8);
  }
  return groupBalls;
}

export function computeEightBallBotShot(params: {
  balls: Ball[];
  botGroup: PlayerGroup;
  difficulty: BotTier;
  isBreak: boolean;
  errorScale: number;
  safetyEnabled?: boolean;
  snookerEnabled?: boolean;
  ruleSet?: RuleSet;
}): { shot: ShotInput; calledPocketId: number | null } {
  const {
    balls,
    botGroup,
    difficulty,
    isBreak,
    errorScale,
    safetyEnabled = difficulty === 'hard' || difficulty === 'pro',
    snookerEnabled = difficulty === 'pro',
  } = params;

  const cue = balls.find((b) => b.id === 0);
  if (!cue || cue.pocketed) {
    return { shot: { angle: 0, power: 0.7, spinX: 0, spinY: 0 }, calledPocketId: 2 };
  }

  if (isBreak) {
    const apex = balls.find((b) => !b.pocketed && b.id !== 0);
    const baseAngle = apex ? Math.atan2(apex.y - cue.y, apex.x - cue.x) : 0;
    const jitter =
      (difficulty === 'easy' ? 0.09 : difficulty === 'medium' ? 0.04 : 0.015) * errorScale;
    return {
      shot: {
        angle: baseAngle + (Math.random() * 2 - 1) * jitter,
        power: difficulty === 'easy' ? 0.78 : 0.94,
        spinX: 0,
        spinY: difficulty === 'pro' ? -0.25 : 0,
      },
      calledPocketId: null,
    };
  }

  const legalTargets = getEightBallLegalTargets(balls, botGroup);
  if (legalTargets.length === 0) {
    return { shot: { angle: 0, power: 0.5, spinX: 0, spinY: 0 }, calledPocketId: null };
  }

  const direct = findDirectPotCandidates(cue, legalTargets, balls, {
    avoidScratch: difficulty !== 'easy',
    highAccuracy: difficulty === 'hard' || difficulty === 'pro',
  });

  let candidates = [...direct];

  // Safety / Snooker decision when no high-percentage direct pot exists
  const bestDirectScore = direct[0]?.score ?? -999;
  if (safetyEnabled && bestDirectScore < 32) {
    const safety = findSafetyCandidate(cue, legalTargets, balls, snookerEnabled);
    if (safety && (direct.length === 0 || bestDirectScore < 18)) {
      candidates = [safety, ...candidates];
    }
  }

  // Bank shots if still no strong candidate
  if (candidates.length === 0 || bestDirectScore < 20) {
    const banks = findBankShotCandidates(cue, legalTargets, balls);
    candidates.push(...banks);
  }

  // Last-resort legal contact hit
  if (candidates.length === 0) {
    for (const target of legalTargets) {
      const dx = target.x - cue.x;
      const dy = target.y - cue.y;
      const dist = Math.hypot(dx, dy);
      const clear = isSegmentClear(
        cue.x,
        cue.y,
        target.x,
        target.y,
        balls,
        [0, target.id],
        BALL_RADIUS * 1.75
      );
      candidates.push({
        targetId: target.id,
        pocketId: null,
        angle: Math.atan2(dy, dx),
        power: 0.52,
        spinX: 0,
        spinY: 0,
        score: (clear ? 10 : -50) - dist * 0.02,
        alignment: 1,
        kind: 'safety',
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  let chosen = candidates[0];
  if (difficulty === 'easy' && candidates.length > 1) {
    const pool = candidates.slice(0, Math.min(3, candidates.length));
    chosen = pool[Math.floor(Math.random() * pool.length)];
  } else if (difficulty === 'medium' && candidates.length > 1 && Math.random() < 0.25) {
    chosen = candidates[1];
  }

  const err = EIGHT_BALL_CONFIG.tierBaseError[difficulty];
  const finalAngle = chosen.angle + (Math.random() * 2 - 1) * err.angle * errorScale;
  const finalPower = Math.max(
    0.22,
    Math.min(0.96, chosen.power + (Math.random() * 2 - 1) * err.power * errorScale)
  );

  return {
    shot: {
      angle: finalAngle,
      power: finalPower,
      spinX: chosen.spinX,
      spinY: chosen.spinY,
    },
    calledPocketId: chosen.pocketId ?? 2,
  };
}

export function eightBallBotPlaceCueBall(
  balls: Ball[],
  botGroup: PlayerGroup,
  kitchenOnly: boolean
): { x: number; y: number } {
  const legalTargets = getEightBallLegalTargets(balls, botGroup);
  return chooseBotCuePlacement(balls, legalTargets, kitchenOnly);
}
