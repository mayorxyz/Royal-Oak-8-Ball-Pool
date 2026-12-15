import {
  getEightBallGroup,
  planBotTurn,
  planBotTurnAsync,
  solveBotCuePlacement,
  type BotTurnPlan,
} from '../ai/botEngine';
import type { Ball, ShotInput } from '../core/types';
import {
  CHAMPIONSHIP_EXCLUSIVE_TABLES,
  type WorldTableSkin,
} from '../data/worldTables';
import type { BotTier } from '../economy/config';
import { matchReward } from '../economy/formulas';
import {
  type ChampionshipGameType,
  type ChampionshipPocketCallMode,
  MODES_CONFIG,
} from './modesConfig';
import type { PlayerGroup } from './types';

export interface ChampionshipDef {
  id: string;
  index: number; // 1-based
  name: string;
  tableSkinId: string;
  tableSkin: WorldTableSkin;
  gameType: ChampionshipGameType;
  pocketCallMode: ChampionshipPocketCallMode;
  pocketCallLabel: string;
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

export function getSortedChampionshipTables(): WorldTableSkin[] {
  return [...CHAMPIONSHIP_EXCLUSIVE_TABLES];
}

export function getChampionshipPocketCallMode(
  index1Based: number
): ChampionshipPocketCallMode {
  const cfg = MODES_CONFIG.championships.pocketCall;
  if (index1Based >= cfg.everyShotStartIndex) return 'every_shot';
  if (index1Based >= cfg.lastBallStartIndex) return 'last_ball';
  return 'none';
}

export function getChampionshipPocketCallLabel(
  mode: ChampionshipPocketCallMode,
  gameType: ChampionshipGameType
): string {
  if (mode === 'every_shot') return 'Call All';
  if (mode === 'last_ball') return gameType === 'nineBall' ? 'Call 9-Ball' : 'Call 8-Ball';
  return 'Free Pots';
}

export function requiresChampionshipPocketCall(params: {
  pocketCallMode: ChampionshipPocketCallMode;
  gameType: ChampionshipGameType;
  balls: Ball[];
  playerGroup: PlayerGroup;
  isBreak: boolean;
}): boolean {
  const { pocketCallMode, gameType, balls, playerGroup, isBreak } = params;
  if (isBreak || pocketCallMode === 'none') return false;
  if (pocketCallMode === 'every_shot') return true;

  const activeObj = balls.filter((b) => b.id !== 0 && !b.pocketed && !b.sinking);
  if (gameType === 'nineBall') {
    const lowest = activeObj.reduce<number | null>(
      (min, b) => (min === null || b.id < min ? b.id : min),
      null
    );
    return lowest === 9;
  }

  if (playerGroup === 'solid' || playerGroup === 'stripe') {
    return !activeObj.some((b) => getEightBallGroup(b.id) === playerGroup);
  }
  return false;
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
    const pocketCallMode = getChampionshipPocketCallMode(index);
    const pocketCallLabel = getChampionshipPocketCallLabel(pocketCallMode, gameType);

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
      pocketCallMode,
      pocketCallLabel,
      starsToUnlockNext: starsToUnlockNext(index),
      baseDifficulty: computeChampionshipDifficulty(index, 0),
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

/** 0 = first championship, 1 = toughest. Rematches add a little. */
export function computeChampionshipDifficulty(
  index1Based: number,
  matchesPlayed: number
): number {
  const n = Math.max(1, Math.floor(index1Based));
  const m = Math.max(0, Math.floor(matchesPlayed));
  const ladder = Math.min(
    1,
    (n - 1) / Math.max(1, CHAMPIONSHIP_EXCLUSIVE_TABLES.length - 1)
  );
  return Math.min(1, ladder * 0.9 + Math.min(0.1, m * 0.01));
}

export function mapDifficultyToAIProfile(d: number): ChampionshipAIProfile {
  const clamped = Math.max(0, Math.min(1, d));
  const think = MODES_CONFIG.championships.aiMapping.thinkTimeMs;

  // No aiming mistakes; later championships just search more shots
  const aimErrorRad = 0;

  return {
    difficulty: clamped,
    aimErrorDeg: (aimErrorRad * 180) / Math.PI,
    aimErrorRad,
    powerError: 0,
    spinUse: lerp(0.4, 1, clamped),
    safetyPlayChance: lerp(0.6, 1, clamped),
    breakAndRunChance: lerp(0.3, 0.8, clamped),
    thinkTimeMinMs: Math.round(lerp(think.minEasy, think.minPro, clamped)),
    thinkTimeMaxMs: Math.round(lerp(think.maxEasy, think.maxPro, clamped)),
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

export function planChampionshipBotTurn(params: {
  balls: Ball[];
  gameType: ChampionshipGameType;
  botGroup: PlayerGroup;
  aiProfile: ChampionshipAIProfile;
  isBreak: boolean;
  pushOutAvailable?: boolean;
  hasBallInHand?: boolean;
  kitchenOnly?: boolean;
}): BotTurnPlan {
  const {
    balls,
    gameType,
    botGroup,
    aiProfile,
    isBreak,
    pushOutAvailable = false,
    hasBallInHand = false,
    kitchenOnly = false,
  } = params;
  const d = aiProfile.difficulty;

  return planBotTurn(
    {
      balls,
      gameType,
      botGroup,
      difficulty: aiProfile.economyTier,
      isBreak,
      pushOutAvailable,
      aimErrorRadOverride: aiProfile.aimErrorRad,
      powerJitterOverride: aiProfile.powerError,
      shortlistOverride: 4 + Math.round(d * 6),
      spinYChoicesOverride: d >= 0.3 ? [0, 0.7, -0.62, -0.18] : [0, 0.45, -0.35],
      spinXChoicesOverride: d >= 0.45 ? [0, -0.45, 0.45] : [0],
      powerBoostsOverride: d >= 0.55 ? [0.95, 1.04, 1.18] : [1.0, 1.12],
      safetyCutoffOverride: 30,
      snookerEnabled: d >= 0.35,
    },
    { hasBallInHand, kitchenOnly }
  );
}

export function planChampionshipBotTurnAsync(params: {
  balls: Ball[];
  gameType: ChampionshipGameType;
  botGroup: PlayerGroup;
  aiProfile: ChampionshipAIProfile;
  isBreak: boolean;
  pushOutAvailable?: boolean;
  hasBallInHand?: boolean;
  kitchenOnly?: boolean;
  signal?: AbortSignal;
  frameBudgetMs?: number;
}): Promise<BotTurnPlan> {
  const {
    balls,
    gameType,
    botGroup,
    aiProfile,
    isBreak,
    pushOutAvailable = false,
    hasBallInHand = false,
    kitchenOnly = false,
    signal,
    frameBudgetMs = 5,
  } = params;
  const d = aiProfile.difficulty;

  return planBotTurnAsync(
    {
      balls,
      gameType,
      botGroup,
      difficulty: aiProfile.economyTier,
      isBreak,
      pushOutAvailable,
      aimErrorRadOverride: aiProfile.aimErrorRad,
      powerJitterOverride: aiProfile.powerError,
      shortlistOverride: 4 + Math.round(d * 6),
      spinYChoicesOverride: d >= 0.3 ? [0, 0.7, -0.62, -0.18] : [0, 0.45, -0.35],
      spinXChoicesOverride: d >= 0.45 ? [0, -0.45, 0.45] : [0],
      powerBoostsOverride: d >= 0.55 ? [0.95, 1.04, 1.18] : [1.0, 1.12],
      safetyCutoffOverride: 30,
      snookerEnabled: d >= 0.35,
    },
    { hasBallInHand, kitchenOnly, signal, frameBudgetMs }
  );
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
  const plan = planChampionshipBotTurn(params);
  return {
    shot: plan.shot,
    calledPocketId: plan.calledPocketId,
    isPushOut: plan.isPushOut,
  };
}

export function championshipBotPlaceCueBall(
  balls: Ball[],
  gameType: ChampionshipGameType,
  botGroup: PlayerGroup,
  kitchenOnly: boolean
): { x: number; y: number } {
  return solveBotCuePlacement(balls, gameType, botGroup, kitchenOnly);
}