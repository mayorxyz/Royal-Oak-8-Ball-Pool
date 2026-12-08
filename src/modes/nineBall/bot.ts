import {
  chooseBotCuePlacement,
  findBankShotCandidates,
  findComboCandidates,
  findDirectPotCandidates,
  findSafetyCandidate,
  isSegmentClear,
} from '../../core/aiming';
import { BALL_RADIUS, CENTER_Y, TABLE_WIDTH } from '../../core/constants';
import { Ball, ShotInput } from '../../core/types';
import { BotTier, PlayerGroup, RuleSet } from '../types';
import { NINE_BALL_CONFIG } from './config';

export function getLowestNineBall(balls: Ball[]): Ball | null {
  let lowest: Ball | null = null;
  for (const b of balls) {
    if (b.id < 1 || b.id > 9 || b.pocketed || b.sinking) continue;
    if (!lowest || b.id < lowest.id) {
      lowest = b;
    }
  }
  return lowest;
}

export function getNineBallLegalTargetIds(
  balls: Ball[],
  _playerGroup: PlayerGroup,
  _isBreak: boolean
): number[] {
  const lowest = getLowestNineBall(balls);
  return lowest ? [lowest.id] : [];
}

export function computeNineBallBotShot(params: {
  balls: Ball[];
  botGroup: PlayerGroup;
  difficulty: BotTier;
  isBreak: boolean;
  errorScale: number;
  safetyEnabled?: boolean;
  snookerEnabled?: boolean;
  ruleSet?: RuleSet;
  pushOutAvailable?: boolean;
}): { shot: ShotInput; calledPocketId: number | null; isPushOut?: boolean } {
  const {
    balls,
    difficulty,
    isBreak,
    errorScale,
    safetyEnabled = difficulty === 'hard' || difficulty === 'pro',
    snookerEnabled = difficulty === 'pro',
    pushOutAvailable = false,
  } = params;

  const cue = balls.find((b) => b.id === 0);
  const lowest = getLowestNineBall(balls);
  if (!cue || cue.pocketed || !lowest) {
    return { shot: { angle: 0, power: 0.7, spinX: 0, spinY: 0 }, calledPocketId: 2 };
  }

  if (isBreak) {
    const baseAngle = Math.atan2(lowest.y - cue.y, lowest.x - cue.x);
    const jitter =
      (difficulty === 'easy' ? 0.08 : difficulty === 'medium' ? 0.035 : 0.014) * errorScale;
    return {
      shot: {
        angle: baseAngle + (Math.random() * 2 - 1) * jitter,
        power: difficulty === 'easy' ? 0.8 : 0.94,
        spinX: 0,
        spinY: difficulty === 'pro' ? -0.2 : 0,
      },
      calledPocketId: null,
    };
  }

  const legalTargets = [lowest];
  const direct = findDirectPotCandidates(cue, legalTargets, balls, {
    avoidScratch: difficulty !== 'easy',
    highAccuracy: difficulty === 'hard' || difficulty === 'pro',
  });

  const nineBall = balls.find((b) => b.id === 9 && !b.pocketed && !b.sinking);
  const combos =
    nineBall && nineBall.id !== lowest.id
      ? findComboCandidates(cue, [lowest], [nineBall], balls)
      : [];

  let candidates = [...direct, ...combos];
  const bestDirectScore = direct[0]?.score ?? -999;

  // Consider push-out if no realistic shot on lowest ball right after break
  if (
    pushOutAvailable &&
    bestDirectScore < 10 &&
    combos.length === 0 &&
    (difficulty === 'hard' || difficulty === 'pro')
  ) {
    const pushAngle = Math.atan2(CENTER_Y - cue.y, TABLE_WIDTH * 0.55 - cue.x);
    return {
      shot: { angle: pushAngle, power: 0.42, spinX: 0, spinY: 0 },
      calledPocketId: null,
      isPushOut: true,
    };
  }

  if (safetyEnabled && bestDirectScore < 32 && (combos[0]?.score ?? -999) < 42) {
    const safety = findSafetyCandidate(cue, legalTargets, balls, snookerEnabled);
    if (safety && (candidates.length === 0 || bestDirectScore < 20)) {
      candidates = [safety, ...candidates];
    }
  }

  if (candidates.length === 0 || bestDirectScore < 18) {
    candidates.push(...findBankShotCandidates(cue, legalTargets, balls));
  }

  if (candidates.length === 0) {
    const dx = lowest.x - cue.x;
    const dy = lowest.y - cue.y;
    const clear = isSegmentClear(
      cue.x,
      cue.y,
      lowest.x,
      lowest.y,
      balls,
      [0, lowest.id],
      BALL_RADIUS * 1.75
    );
    candidates.push({
      targetId: lowest.id,
      pocketId: null,
      angle: Math.atan2(dy, dx),
      power: 0.55,
      spinX: 0,
      spinY: 0,
      score: clear ? 10 : -40,
      alignment: 1,
      kind: 'safety',
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  let chosen = candidates[0];
  if (difficulty === 'easy' && candidates.length > 1) {
    const pool = candidates.slice(0, Math.min(3, candidates.length));
    chosen = pool[Math.floor(Math.random() * pool.length)];
  } else if (difficulty === 'medium' && candidates.length > 1 && Math.random() < 0.25) {
    chosen = candidates[1];
  }

  const err = NINE_BALL_CONFIG.tierBaseError[difficulty];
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

export function botDecideNineBallPushOutAccept(balls: Ball[], difficulty: BotTier): boolean {
  const cue = balls.find((b) => b.id === 0);
  const lowest = getLowestNineBall(balls);
  if (!cue || !lowest) return true;
  const direct = findDirectPotCandidates(cue, [lowest], balls, {
    avoidScratch: difficulty !== 'easy',
    highAccuracy: difficulty === 'hard' || difficulty === 'pro',
  });
  return (direct[0]?.score ?? -999) >= 24;
}

export function nineBallBotPlaceCueBall(
  balls: Ball[],
  _botGroup: PlayerGroup,
  _kitchenOnly: boolean
): { x: number; y: number } {
  const lowest = getLowestNineBall(balls);
  return chooseBotCuePlacement(balls, lowest ? [lowest] : [], false);
}
