import {
  chooseBotCuePlacement,
  findBankShotCandidates,
  findComboCandidates,
  findDirectPotCandidates,
  findSafetyCandidate,
  isSegmentClear,
} from '../core/aiming';
import { BALL_RADIUS } from '../core/constants';
import type { Ball, ShotInput } from '../core/types';
import { TABLE_SKINS, type TableClothSkin } from '../data/skins';
import type { BotTier } from '../economy/config';
import { matchReward } from '../economy/formulas';
import { getEightBallGroup, getEightBallLegalTargets } from './eightBall/bot';
import { getLowestNineBall } from './nineBall/bot';
import { type ChampionshipGameType, MODES_CONFIG } from './modesConfig';
import type { PlayerGroup } from './types';

export interface ChampionshipDef {
  id: string;
  index: number; // 1-based
  name: string;
  tableSkinId: string;
  tableSkin: TableClothSkin;
  gameType: ChampionshipGameType;
  starsToUnlockNext: number;
  baseDifficulty: number;
  shotTimeSec: number;
  guideMultiplier: number;
}

export interface ChampionshipProgressRecord {
  unlocked: boolean;
  stars: number;
  matchesPlayed: number;
  wins: number;
}

export interface ChampionshipAIProfile {
  difficulty: number;
  aimErrorDeg: number;
  aimErrorRad: number;
  powerError: number;
  spinUse: number;
  safetyPlayChance: number;
  breakAndRunChance: number;
  thinkTimeMinMs: number;
  thinkTimeMaxMs: number;
  economyTier: BotTier;
}

function lerp(a: number, b: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return a + (b - a) * clamped;
}

export function starsToUnlockNext(index1Based: number): number {
  const cfg = MODES_CONFIG.championships;
  const n = Math.max(1, Math.floor(index1Based));
  if (n === 1) return cfg.unlockStarsBase;
  const raw = cfg.unlockStarsBase * Math.pow(cfg.unlockStarsGrowth, n - 1);
  return Math.round(raw / cfg.unlockStarsRoundTo) * cfg.unlockStarsRoundTo;
}

export function getSortedChampionshipTables(): TableClothSkin[] {
  const order = MODES_CONFIG.championships.rarityOrder;
  return TABLE_SKINS.map((t, idx) => ({ t, idx }))
    .sort((a, b) => {
      const ra = order[a.t.rarity] ?? 99;
      const rb = order[b.t.rarity] ?? 99;
      if (ra !== rb) return ra - rb;
      if (a.t.tierRank !== b.t.tierRank) return a.t.tierRank - b.t.tierRank;
      return a.idx - b.idx;
    })
    .map((entry) => entry.t);
}

export function getChampionships(): ChampionshipDef[] {
  const cfg = MODES_CONFIG.championships;
  const tables = getSortedChampionshipTables();
  const reservedNames = new Set(Object.values(cfg.tableChampionshipNames));
  const fallbackPool = cfg.names.filter((n) => !reservedNames.has(n));
  let fallbackIdx = 0;

  return tables.map((tableSkin, zeroIdx) => {
    const index = zeroIdx + 1;
    const mappedName = cfg.tableChampionshipNames[tableSkin.id];
    const name =
      mappedName ??
      fallbackPool[fallbackIdx++] ??
      `${tableSkin.name} Championship`;
    const gameType =
      cfg.gameTypeOverrides[tableSkin.id] ??
      cfg.gameTypeOverrides[String(index)] ??
      cfg.defaultGameType;

    const baseDifficulty = Math.min(
      cfg.difficulty.baseCap,
      cfg.difficulty.baseMin + cfg.difficulty.baseStep * (index - 1)
    );

    const guideMultiplier = Math.max(
      cfg.guideScale.min,
      cfg.guideScale.start - cfg.guideScale.stepPerIndex * (index - 1)
    );

    return {
      id: `champ_${tableSkin.id}`,
      index,
      name,
      tableSkinId: tableSkin.id,
      tableSkin,
      gameType,
      starsToUnlockNext: starsToUnlockNext(index),
      baseDifficulty,
      shotTimeSec: cfg.shotTimeSec,
      guideMultiplier,
    };
  });
}

export function getChampionshipById(id: string): ChampionshipDef | undefined {
  return getChampionships().find((c) => c.id === id);
}

export function createInitialChampionshipProgress(): Record<string, ChampionshipProgressRecord> {
  const champs = getChampionships();
  const out: Record<string, ChampionshipProgressRecord> = {};
  for (let i = 0; i < champs.length; i++) {
    out[champs[i].id] = {
      unlocked: i === 0,
      stars: 0,
      matchesPlayed: 0,
      wins: 0,
    };
  }
  return out;
}

export function normalizeChampionshipProgress(
  raw: Record<string, Partial<ChampionshipProgressRecord>> | undefined
): Record<string, ChampionshipProgressRecord> {
  const champs = getChampionships();
  const out: Record<string, ChampionshipProgressRecord> = {};

  for (let i = 0; i < champs.length; i++) {
    const ch = champs[i];
    const rec = raw?.[ch.id];
    const prevCh = i > 0 ? champs[i - 1] : null;
    const prevUnlockedNext =
      prevCh !== null && (out[prevCh.id]?.stars ?? 0) >= prevCh.starsToUnlockNext;

    const stars = Math.max(0, Math.min(ch.starsToUnlockNext, Math.floor(Number(rec?.stars) || 0)));
    const matchesPlayed = Math.max(0, Math.floor(Number(rec?.matchesPlayed) || 0));
    const wins = Math.max(0, Math.min(matchesPlayed, Math.floor(Number(rec?.wins) || 0)));

    out[ch.id] = {
      unlocked: i === 0 || Boolean(rec?.unlocked) || prevUnlockedNext,
      stars,
      matchesPlayed,
      wins,
    };
  }

  return out;
}

export function computeChampionshipDifficulty(
  index1Based: number,
  matchesPlayed: number
): number {
  const cfg = MODES_CONFIG.championships.difficulty;
  const n = Math.max(1, Math.floor(index1Based));
  const m = Math.max(0, Math.floor(matchesPlayed));
  const base = Math.min(cfg.baseCap, cfg.baseMin + cfg.baseStep * (n - 1));
  return Math.min(cfg.maxDifficulty, base + cfg.perMatchStep * m);
}

export function mapDifficultyToAIProfile(d: number): ChampionshipAIProfile {
  const clamped = Math.max(0, Math.min(1, d));
  const mapCfg = MODES_CONFIG.championships.aiMapping;

  // Higher difficulty => smaller aim & power errors, faster think time, more spin/safety/runout
  const aimErrorDeg = lerp(mapCfg.aimErrorDeg.max, mapCfg.aimErrorDeg.min, clamped);
  const powerError = lerp(mapCfg.powerError.max, mapCfg.powerError.min, clamped);
  const spinUse = lerp(mapCfg.spinUse.min, mapCfg.spinUse.max, clamped);
  const safetyPlayChance = lerp(
    mapCfg.safetyPlayChance.min,
    mapCfg.safetyPlayChance.max,
    clamped
  );
  const breakAndRunChance = lerp(
    mapCfg.breakAndRunChance.min,
    mapCfg.breakAndRunChance.max,
    clamped
  );
  const thinkTimeMinMs = Math.round(
    lerp(mapCfg.thinkTimeMs.minEasy, mapCfg.thinkTimeMs.minPro, clamped)
  );
  const thinkTimeMaxMs = Math.round(
    lerp(mapCfg.thinkTimeMs.maxEasy, mapCfg.thinkTimeMs.maxPro, clamped)
  );

  return {
    difficulty: clamped,
    aimErrorDeg,
    aimErrorRad: (aimErrorDeg * Math.PI) / 180,
    powerError,
    spinUse,
    safetyPlayChance,
    breakAndRunChance,
    thinkTimeMinMs,
    thinkTimeMaxMs,
    economyTier: MODES_CONFIG.championships.tierForDifficulty(clamped),
  };
}

export function countOpponentRemainingBalls(
  balls: Ball[],
  opponentGroup: PlayerGroup,
  gameType: ChampionshipGameType
): number {
  const activeObj = balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking);
  if (gameType === 'nineBall') {
    return activeObj.filter((b) => b.id !== 9).length;
  }
  if (opponentGroup === 'solid' || opponentGroup === 'stripe') {
    return activeObj.filter((b) => getEightBallGroup(b.id) === opponentGroup).length;
  }
  // If table somehow remained open until final shot, count non-8 balls cleanly
  return Math.floor(activeObj.filter((b) => b.id !== 8).length / 2);
}

export function computeChampionshipStars(params: {
  won: boolean;
  playerFouls: number;
  opponentRemainingBalls: number;
}): number {
  if (!params.won) return 0;
  const cfg = MODES_CONFIG.championships.stars;
  let stars = cfg.winBase;
  if (params.playerFouls === 0) {
    stars += cfg.noFoulsBonus;
  }
  if (params.opponentRemainingBalls >= cfg.oppRemainingBallsThreshold) {
    stars += cfg.oppRemainingBallsBonus;
  }
  return Math.min(cfg.maxStars, stars);
}

export function applyChampionshipOutcomeToRecord(
  prev: ChampionshipProgressRecord,
  champ: ChampionshipDef,
  earnedStars: number,
  won: boolean
): {
  next: ChampionshipProgressRecord;
  starsAdded: number;
  antiFarmCapped: boolean;
  reachedUnlockGoalNow: boolean;
} {
  const alreadyAtCap = prev.stars >= champ.starsToUnlockNext;
  const remainingToCap = Math.max(0, champ.starsToUnlockNext - prev.stars);
  const starsAdded = won ? (alreadyAtCap ? 0 : Math.min(earnedStars, remainingToCap)) : 0;
  const nextStars = prev.stars + starsAdded;
  const reachedUnlockGoalNow =
    prev.stars < champ.starsToUnlockNext && nextStars >= champ.starsToUnlockNext;

  return {
    next: {
      unlocked: prev.unlocked || true,
      stars: nextStars,
      matchesPlayed: prev.matchesPlayed + 1,
      wins: prev.wins + (won ? 1 : 0),
    },
    starsAdded,
    antiFarmCapped: won && earnedStars > 0 && alreadyAtCap,
    reachedUnlockGoalNow,
  };
}

export function computeChampionshipCoins(params: {
  championshipIndex: number;
  difficulty: number;
  won: boolean;
  ballsPocketedByUser: number;
  cleanClearance: boolean;
  breakAndRun: boolean;
}): {
  base: number;
  bonuses: number;
  total: number;
  tier: BotTier;
} {
  const tier = MODES_CONFIG.championships.tierForDifficulty(params.difficulty);
  const scaleCfg = MODES_CONFIG.championships.rewardScale;
  const mult =
    scaleCfg.baseMultiplier + Math.max(0, params.championshipIndex - 1) * scaleCfg.perChampionshipStep;

  const reward = matchReward(params.won ? 'win' : 'loss', tier, {
    ballsPotted: params.ballsPocketedByUser,
    cleanClearance: params.cleanClearance,
    breakAndRun: params.breakAndRun,
  });

  const base = Math.round(reward.base * mult);
  const bonuses = Math.round(reward.bonuses * mult);
  return {
    base,
    bonuses,
    total: base + bonuses,
    tier,
  };
}

export function computeChampionshipBotShot(params: {
  balls: Ball[];
  gameType: ChampionshipGameType;
  botGroup: PlayerGroup;
  aiProfile: ChampionshipAIProfile;
  isBreak: boolean;
  pushOutAvailable?: boolean;
  rng?: () => number;
}): { shot: ShotInput; calledPocketId: number | null; isPushOut?: boolean } {
  const {
    balls,
    gameType,
    botGroup,
    aiProfile,
    isBreak,
    pushOutAvailable = false,
    rng = Math.random,
  } = params;

  const cue = balls.find((b) => b.id === 0);
  if (!cue || cue.pocketed) {
    return { shot: { angle: 0, power: 0.72, spinX: 0, spinY: 0 }, calledPocketId: 2 };
  }

  const legalTargets =
    gameType === 'nineBall'
      ? (() => {
          const low = getLowestNineBall(balls);
          return low ? [low] : [];
        })()
      : getEightBallLegalTargets(balls, botGroup);

  if (legalTargets.length === 0) {
    return { shot: { angle: 0, power: 0.5, spinX: 0, spinY: 0 }, calledPocketId: null };
  }

  if (isBreak) {
    const target = gameType === 'nineBall' ? legalTargets[0] : balls.find((b) => !b.pocketed && b.id !== 0);
    const baseAngle = target ? Math.atan2(target.y - cue.y, target.x - cue.x) : 0;
    const breakJitter = aiProfile.aimErrorRad * 0.9;
    const useDraw = rng() < aiProfile.spinUse;
    return {
      shot: {
        angle: baseAngle + (rng() * 2 - 1) * breakJitter,
        power: Math.min(0.96, 0.8 + aiProfile.difficulty * 0.16),
        spinX: 0,
        spinY: useDraw ? -0.22 * aiProfile.spinUse : 0,
      },
      calledPocketId: null,
    };
  }

  const highAcc = aiProfile.difficulty >= 0.45;
  const avoidScratch = aiProfile.difficulty >= 0.25;
  const direct = findDirectPotCandidates(cue, legalTargets, balls, {
    avoidScratch,
    highAccuracy: highAcc,
  });

  const nineBall =
    gameType === 'nineBall'
      ? balls.find((b) => b.id === 9 && !b.pocketed && !b.sinking)
      : undefined;
  const combos =
    gameType === 'nineBall' && nineBall && legalTargets[0] && nineBall.id !== legalTargets[0].id
      ? findComboCandidates(cue, legalTargets, [nineBall], balls)
      : [];

  let candidates = [...direct, ...combos];
  const bestDirectScore = direct[0]?.score ?? -999;

  if (
    gameType === 'nineBall' &&
    pushOutAvailable &&
    bestDirectScore < 10 &&
    combos.length === 0 &&
    rng() < aiProfile.safetyPlayChance
  ) {
    return {
      shot: {
        angle: Math.atan2(250 - cue.y, 550 - cue.x),
        power: 0.42,
        spinX: 0,
        spinY: 0,
      },
      calledPocketId: null,
      isPushOut: true,
    };
  }

  if (bestDirectScore < 34 && rng() < aiProfile.safetyPlayChance) {
    const safety = findSafetyCandidate(
      cue,
      legalTargets,
      balls,
      aiProfile.difficulty >= 0.65
    );
    if (safety && (candidates.length === 0 || bestDirectScore < 20)) {
      candidates = [safety, ...candidates];
    }
  }

  if (candidates.length === 0 || bestDirectScore < 22) {
    const banks = findBankShotCandidates(cue, legalTargets, balls);
    candidates.push(...banks);
  }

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
        power: 0.54,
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
  // Break-and-run aggressiveness vs occasional imperfect shot choice at low difficulty
  if (candidates.length > 1 && rng() > aiProfile.breakAndRunChance && aiProfile.difficulty < 0.55) {
    const maxPool = aiProfile.difficulty < 0.25 ? 3 : 2;
    const pool = candidates.slice(0, Math.min(maxPool, candidates.length));
    chosen = pool[Math.floor(rng() * pool.length)];
  }

  // Run-out focus shrinks error slightly when breakAndRunChance triggers on high d
  const runOutTighten = rng() < aiProfile.breakAndRunChance ? 0.8 : 1.0;
  const finalAngle = chosen.angle + (rng() * 2 - 1) * aiProfile.aimErrorRad * runOutTighten;
  const finalPower = Math.max(
    0.22,
    Math.min(0.96, chosen.power + (rng() * 2 - 1) * aiProfile.powerError)
  );

  let spinX = chosen.spinX;
  let spinY = chosen.spinY;
  if (chosen.kind !== 'safety' && rng() < aiProfile.spinUse) {
    spinY = chosen.alignment > 0.85 ? 0.25 * aiProfile.spinUse : -0.22 * aiProfile.spinUse;
    if (Math.abs(chosen.alignment) < 0.7) {
      spinX = (rng() < 0.5 ? -1 : 1) * 0.22 * aiProfile.spinUse;
    }
  }

  return {
    shot: {
      angle: finalAngle,
      power: finalPower,
      spinX: Math.max(-0.9, Math.min(0.9, spinX)),
      spinY: Math.max(-0.9, Math.min(0.9, spinY)),
    },
    calledPocketId: chosen.pocketId ?? 2,
  };
}

export function championshipBotPlaceCueBall(
  balls: Ball[],
  gameType: ChampionshipGameType,
  botGroup: PlayerGroup,
  kitchenOnly: boolean
): { x: number; y: number } {
  if (gameType === 'nineBall') {
    const low = getLowestNineBall(balls);
    return chooseBotCuePlacement(balls, low ? [low] : [], kitchenOnly);
  }
  const legal = getEightBallLegalTargets(balls, botGroup);
  return chooseBotCuePlacement(balls, legal, kitchenOnly);
}
