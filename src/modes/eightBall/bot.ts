import {
  AimCandidate,
  chooseBotCuePlacement,
  findBankShotCandidates,
  findDirectPotCandidates,
  findSafetyCandidate,
  isSegmentClear,
} from '../../core/aiming';
import { BALL_RADIUS } from '../../core/constants';
import { createEmptyTelemetry, stepPhysicsFrame, strikeCueBall } from '../../core/physics';
import { Ball, ShotInput } from '../../core/types';
import { humanNoise, SKILL } from '../skill';
import { BotTier, PlayerGroup, RuleSet } from '../types';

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

/** Plays the shot on a copy of the table and rates the result. */
export function rateShot(balls: Ball[], group: PlayerGroup, shot: ShotInput): number {
  const sim = balls.map((b) => ({ ...b, orientation: undefined as unknown as Ball['orientation'] }));
  const legal = getEightBallLegalTargets(sim, group).map((b) => b.id);
  const telemetry = createEmptyTelemetry();
  if (!strikeCueBall(sim, shot)) return -999;
  for (let frame = 0; frame < 1500; frame++) {
    if (!stepPhysicsFrame(sim, telemetry).active) break;
  }

  const first = telemetry.firstContactBallId;
  const foul = telemetry.cueScratched || first === null || !legal.includes(first);
  const potted = telemetry.pocketedBallIds;

  if (potted.includes(8)) {
    return !foul && legal.includes(8) ? 1000 : -1000;
  }
  const own = potted.filter((id) => legal.includes(id)).length;
  let score = (foul ? -200 : 0) + (own > 0 ? 100 + own * 15 : 0);

  const cue = sim.find((b) => b.id === 0);
  if (!foul && cue) {
    if (own > 0) {
      // Position play: how good is the next shot?
      const next = findDirectPotCandidates(cue, getEightBallLegalTargets(sim, group), sim)[0];
      score += next ? next.score * 0.5 : -20;
    } else if (group !== null) {
      // Missed or safety: how much was left for the opponent?
      const other = group === 'solid' ? 'stripe' : 'solid';
      const reply = findDirectPotCandidates(
        cue,
        getEightBallLegalTargets(sim, other as PlayerGroup),
        sim
      )[0];
      score -= reply ? reply.score * 0.5 : 0;
    }
  }
  return score;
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
  const skill = SKILL[difficulty];

  const cue = balls.find((b) => b.id === 0);
  if (!cue || cue.pocketed) {
    return { shot: { angle: 0, power: 0.7, spinX: 0, spinY: 0 }, calledPocketId: 2 };
  }

  if (isBreak) {
    const apex = balls.find((b) => !b.pocketed && b.id !== 0);
    const baseAngle = apex ? Math.atan2(apex.y - cue.y, apex.x - cue.x) : 0;
    const breakPower = { easy: 0.62, medium: 0.8, hard: 0.92, pro: 0.97 }[difficulty];
    return {
      shot: {
        angle: baseAngle + humanNoise() * skill.angle * errorScale,
        power: breakPower,
        spinX: 0,
        spinY: difficulty === 'pro' ? -0.1 : 0,
      },
      calledPocketId: null,
    };
  }

  const legalTargets = getEightBallLegalTargets(balls, botGroup);
  if (legalTargets.length === 0) {
    return { shot: { angle: 0, power: 0.5, spinX: 0, spinY: 0 }, calledPocketId: null };
  }

  const candidates: AimCandidate[] = findDirectPotCandidates(cue, legalTargets, balls, {
    avoidScratch: difficulty !== 'easy',
    highAccuracy: difficulty === 'hard' || difficulty === 'pro',
  });
  const bestDirectScore = candidates[0]?.score ?? -999;

  if (safetyEnabled && bestDirectScore < 32) {
    const safety = findSafetyCandidate(cue, legalTargets, balls, snookerEnabled);
    if (safety) candidates.push(safety);
  }
  if (candidates.length === 0 || (difficulty !== 'easy' && bestDirectScore < 20)) {
    candidates.push(...findBankShotCandidates(cue, legalTargets, balls));
  }

  // Last-resort legal contact hit
  if (candidates.length === 0) {
    for (const target of legalTargets) {
      const dx = target.x - cue.x;
      const dy = target.y - cue.y;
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
        power: 0.4,
        spinX: 0,
        spinY: 0,
        score: (clear ? 10 : -50) - Math.hypot(dx, dy) * 0.02,
        alignment: 1,
        kind: 'safety',
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  // Weaker bots don't always spot the best shot
  let chosen = candidates[Math.floor(Math.random() * Math.min(skill.choices, candidates.length))];

  if (skill.tries > 0) {
    const shortlist = candidates.slice(0, skill.tries);
    const safety = candidates.find((c) => c.kind === 'safety');
    if (safety && !shortlist.includes(safety)) shortlist.push(safety);

    const spins = difficulty === 'pro' ? [0, 0.7, -0.6] : [chosen.spinY];
    const powers = difficulty === 'pro' ? [1, 1.2] : [1];
    let best = -Infinity;
    for (const c of shortlist) {
      for (const spinY of spins) {
        for (const boost of powers) {
          const power = Math.min(0.96, c.power * boost);
          const score =
            rateShot(balls, botGroup, { angle: c.angle, power, spinX: 0, spinY }) + c.score * 0.2;
          if (score > best) {
            best = score;
            chosen = { ...c, power, spinY };
          }
        }
      }
    }
  }

  // Long and thin shots are harder to hit, like for a person
  const strain = 1 + (1 - chosen.alignment) * 0.8;
  const blunder = Math.random() < skill.blunder ? 3 : 1;
  const finalAngle = chosen.angle + humanNoise() * skill.angle * strain * blunder * errorScale;
  const finalPower = Math.max(
    0.12,
    Math.min(0.96, chosen.power * (1 + humanNoise() * skill.power * blunder * errorScale))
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