import {
  AimCandidate,
  chooseBotCuePlacement,
  findBankShotCandidates,
  findComboCandidates,
  findDirectPotCandidates,
  findSafetyCandidate,
  isSegmentClear,
} from '../../core/aiming';
import { BALL_RADIUS, CENTER_Y, TABLE_WIDTH } from '../../core/constants';
import { createEmptyTelemetry, stepPhysicsFrame, strikeCueBall } from '../../core/physics';
import { Ball, ShotInput } from '../../core/types';
import { humanNoise, SKILL } from '../skill';
import { BotTier, PlayerGroup, RuleSet } from '../types';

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

/** Plays the shot on a copy of the table and rates the result. */
export function rateShot(balls: Ball[], shot: ShotInput): number {
  const sim = balls.map((b) => ({ ...b, orientation: undefined as unknown as Ball['orientation'] }));
  const target = getLowestNineBall(sim)?.id;
  const telemetry = createEmptyTelemetry();
  if (!strikeCueBall(sim, shot)) return -999;
  for (let frame = 0; frame < 1500; frame++) {
    if (!stepPhysicsFrame(sim, telemetry).active) break;
  }

  const potted = telemetry.pocketedBallIds;
  const foul =
    telemetry.cueScratched ||
    telemetry.firstContactBallId !== target ||
    (potted.length === 0 && !telemetry.railHitAfterContact);

  if (potted.includes(9)) return foul ? -250 : 1000;
  if (foul) return -250; // opponent gets ball in hand

  const cue = sim.find((b) => b.id === 0);
  const next = getLowestNineBall(sim);
  if (!cue || !next) return 0;
  const reply = findDirectPotCandidates(cue, [next], sim)[0];

  // Potted: we want an easy next shot. Missed: we want the opponent stuck.
  if (potted.length > 0) return 100 + (reply ? reply.score * 0.5 : -20);
  return reply ? -reply.score * 0.5 : 20;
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
  const skill = SKILL[difficulty];

  const cue = balls.find((b) => b.id === 0);
  const lowest = getLowestNineBall(balls);
  if (!cue || cue.pocketed || !lowest) {
    return { shot: { angle: 0, power: 0.7, spinX: 0, spinY: 0 }, calledPocketId: 2 };
  }

  if (isBreak) {
    const baseAngle = Math.atan2(lowest.y - cue.y, lowest.x - cue.x);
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

  const legalTargets = [lowest];
  const direct = findDirectPotCandidates(cue, legalTargets, balls, {
    avoidScratch: difficulty !== 'easy',
    highAccuracy: difficulty === 'hard' || difficulty === 'pro',
  });

  // Easy players don't see combination shots on the 9
  const nineBall = balls.find((b) => b.id === 9 && !b.pocketed && !b.sinking);
  const combos =
    difficulty !== 'easy' && nineBall && nineBall.id !== lowest.id
      ? findComboCandidates(cue, [lowest], [nineBall], balls)
      : [];

  const candidates: AimCandidate[] = [...direct, ...combos];
  const bestDirectScore = direct[0]?.score ?? -999;

  if (
    pushOutAvailable &&
    bestDirectScore < 10 &&
    combos.length === 0 &&
    (difficulty === 'hard' || difficulty === 'pro')
  ) {
    const pushAngle = Math.atan2(CENTER_Y - cue.y, TABLE_WIDTH * 0.55 - cue.x);
    return {
      shot: { angle: pushAngle, power: 0.3, spinX: 0, spinY: 0 },
      calledPocketId: null,
      isPushOut: true,
    };
  }

  if (safetyEnabled && bestDirectScore < 32) {
    const safety = findSafetyCandidate(cue, legalTargets, balls, snookerEnabled);
    if (safety) candidates.push(safety);
  }
  if (candidates.length === 0 || (difficulty !== 'easy' && bestDirectScore < 18)) {
    candidates.push(...findBankShotCandidates(cue, legalTargets, balls));
  }

  if (candidates.length === 0) {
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
      angle: Math.atan2(lowest.y - cue.y, lowest.x - cue.x),
      power: 0.42,
      spinX: 0,
      spinY: 0,
      score: clear ? 10 : -40,
      alignment: 1,
      kind: 'safety',
    });
  }

  candidates.sort((a, b) => b.score - a.score);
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
            rateShot(balls, { angle: c.angle, power, spinX: 0, spinY }) + c.score * 0.2;
          if (score > best) {
            best = score;
            chosen = { ...c, power, spinY };
          }
        }
      }
    }
  }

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