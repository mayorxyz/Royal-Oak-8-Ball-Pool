import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { DEV_MODE_ENABLED } from '../utils/devMode';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  BALL_SET_SKINS,
  CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS,
  CUE_SKINS,
  TABLE_SKINS,
  getPrice,
} from '../data/skins';
import { BotTier } from '../economy/config';
import {
  entryFee,
  isTierUnlocked,
  matchPayout,
  stageReward,
  worldCompletionBonus,
} from '../economy/formulas';
import { WalletTransaction, getLocalDayKey, wallet } from '../economy/wallet';
import { type SpinSlice } from '../economy/luckySpin';
import { getGameMode } from '../modes';
import { challengeRewardCoins } from '../modes/challenges';
import {
  type ChampionshipProgressRecord,
  applyChampionshipOutcomeToRecord,
  computeChampionshipCoins,
  createInitialChampionshipProgress,
  getChampionshipById,
  getChampionships,
  normalizeChampionshipProgress,
} from '../modes/championships';
import {
  type ClubDef,
  type ClubEmblemId,
  type ClubProgressState,
  CLUB_CHEST_TIERS,
  createInitialClubState,
  getClubById,
  getDailyClubBounties,
  getWeeklyClubKey,
} from '../modes/clubs';
import {
  type EventProgressRecord,
  computeEventMatchReward,
  getEventCycleKey,
  getLiveEventById,
} from '../modes/events';
import { normalizeEightBallStageId } from '../modes/eightBall/stages';
import {
  TOURNAMENTS,
  type TournamentBracketState,
  type TournamentId,
  type TournamentTrophyRecord,
  type TournamentsProgressData,
  advanceBracketAfterUserMatch,
  createTournamentBracket,
  getTournamentById,
} from '../modes/tournaments';
import { PoolVariant, StageProgressRecord, TourId } from '../modes/types';

const STORAGE_KEY = 'royal_oak_pool_save_v1';

export type StageRecord = StageProgressRecord;

export interface WorldUnlockStatus {
  unlocked: boolean;
  bossCleared: boolean;
  prevStars: number;
  requiredStars: number;
  starsNeeded: number;
  reason?: string;
}

export interface PlayerSettings {
  muted: boolean;
  hapticsEnabled: boolean;
  fineAimSensitivity: number; // 0.3 .. 2.0
  aimSpeed: 'slow' | 'normal' | 'fast';
  guideDifficulty: 'standard' | 'pro';
  renderQuality: 'low' | 'medium' | 'high';
  leftHanded: boolean;
  autoCallPocket: boolean;
  darkMode: boolean;
}

export interface PlayerStats {
  wins: number;
  gamesPlayed: number;
  ballsPocketed: number;
  bestStreak: number;
}

export interface ToursProgressMap {
  eightBall: Record<string, StageRecord>;
  nineBall: Record<string, StageRecord>;
}

export interface SeenRuleLevelsMap {
  eightBall: number[];
  nineBall: number[];
}

export interface ChallengeProgressState {
  currentLevel: number;
  completedCount: number;
  bestLevel: number;
}

interface DevUnlockBackup {
  ownedCueIds: string[];
  ownedTableIds: string[];
  ownedBallSetIds: string[];
  equippedCueId: string;
  equippedTableId: string;
  equippedBallSetId: string;
  tours: ToursProgressMap;
  championships: Record<string, ChampionshipProgressRecord>;
  challengeProgress: ChallengeProgressState;
  tournaments: TournamentsProgressData;
  unlockedAchievements: string[];
}

export interface PlayerInventoryState {
  spinTokens: number;
  coinBoostPacks: number;
  coinBoostWinsRemaining: number;
  mysteryCrates: number;
  eventTrophies: string[];
}

export interface EventsProgressState {
  cycleKey: string;
  byEventId: Record<string, EventProgressRecord>;
}

interface NonWalletPersistedData {
  ownedCueIds: string[];
  ownedTableIds: string[];
  ownedBallSetIds: string[];
  equippedCueId: string;
  equippedTableId: string;
  equippedBallSetId: string;
  tours: ToursProgressMap;
  championships: Record<string, ChampionshipProgressRecord>;
  challengeProgress: ChallengeProgressState;
  tournaments: TournamentsProgressData;
  inventory: PlayerInventoryState;
  eventsProgress: EventsProgressState;
  clubsProgress: ClubProgressState;
  seenRuleLevels: SeenRuleLevelsMap;
  stats: PlayerStats;
  unlockedAchievements: string[];
  settings: PlayerSettings;
  debugEconomy: boolean;
  autoPauseOnBlur: boolean;
  devUnlockBackup: DevUnlockBackup | null;
}

interface RawSaveShape extends Partial<NonWalletPersistedData> {
  careerProgress?: Record<string, StageRecord>;
}

export interface WalletMirrorState {
  coins: number;
  transactions: WalletTransaction[];
  lastDailyClaimDate: string | null;
  dailyStreak: number;
  practiceRemainingToday: number;
  canFreeSpin: boolean;
}

export interface OutcomeBreakdown {
  base: number;
  bonuses: number;
  prize: number;
  fee: number;
  floorTopUp: number;
  achievementCoins: number;
  coinsAwarded: number;
  newlyUnlocked: string[];
}

function getDefaultInventory(): PlayerInventoryState {
  return {
    spinTokens: 0,
    coinBoostPacks: 1,
    coinBoostWinsRemaining: 0,
    mysteryCrates: 0,
    eventTrophies: [],
  };
}

function getDefaultTournamentsProgress(): TournamentsProgressData {
  return {
    unlockedIds: [TOURNAMENTS[0].id],
    completedIds: [],
    winsByTournamentId: {},
    trophies: [],
    activeBracket: null,
  };
}

function normalizeTournamentsProgress(
  raw: Partial<TournamentsProgressData> | undefined | null
): TournamentsProgressData {
  const validIds = new Set<TournamentId>(TOURNAMENTS.map((t) => t.id));
  const defaults = getDefaultTournamentsProgress();
  if (!raw || typeof raw !== 'object') return defaults;

  const unlockedSet = new Set<TournamentId>([TOURNAMENTS[0].id]);
  if (Array.isArray(raw.unlockedIds)) {
    for (const id of raw.unlockedIds) {
      if (validIds.has(id)) unlockedSet.add(id);
    }
  }

  const completedSet = new Set<TournamentId>();
  if (Array.isArray(raw.completedIds)) {
    for (const id of raw.completedIds) {
      if (validIds.has(id)) completedSet.add(id);
    }
  }

  // Ensure sequential unlocks remain consistent with completedIds
  for (let i = 0; i < TOURNAMENTS.length - 1; i++) {
    if (completedSet.has(TOURNAMENTS[i].id)) {
      unlockedSet.add(TOURNAMENTS[i + 1].id);
    }
  }

  const winsByTournamentId: Record<string, number> = {};
  if (raw.winsByTournamentId && typeof raw.winsByTournamentId === 'object') {
    for (const [k, v] of Object.entries(raw.winsByTournamentId)) {
      if (validIds.has(k as TournamentId) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        winsByTournamentId[k] = Math.floor(v);
      }
    }
  }

  const trophies: TournamentTrophyRecord[] = Array.isArray(raw.trophies)
    ? raw.trophies.filter(
        (tr): tr is TournamentTrophyRecord =>
          Boolean(tr) && typeof tr.tournamentId === 'string' && validIds.has(tr.tournamentId)
      )
    : [];

  let activeBracket: TournamentBracketState | null = null;
  if (
    raw.activeBracket &&
    typeof raw.activeBracket === 'object' &&
    validIds.has(raw.activeBracket.tournamentId) &&
    Array.isArray(raw.activeBracket.rounds)
  ) {
    activeBracket = {
      ...raw.activeBracket,
      inMatch: false,
    };
  }

  return {
    unlockedIds: Array.from(unlockedSet),
    completedIds: Array.from(completedSet),
    winsByTournamentId,
    trophies,
    activeBracket,
  };
}

function getDefaultNonWalletData(): NonWalletPersistedData {
  return {
    ownedCueIds: ['cue_maple_classic'],
    ownedTableIds: ['table_emerald'],
    ownedBallSetIds: ['balls_classic'],
    equippedCueId: 'cue_maple_classic',
    equippedTableId: 'table_emerald',
    equippedBallSetId: 'balls_classic',
    tours: {
      eightBall: {},
      nineBall: {},
    },
    championships: createInitialChampionshipProgress(),
    challengeProgress: {
      currentLevel: 1,
      completedCount: 0,
      bestLevel: 1,
    },
    tournaments: getDefaultTournamentsProgress(),
    inventory: getDefaultInventory(),
    eventsProgress: {
      cycleKey: getEventCycleKey(),
      byEventId: {},
    },
    clubsProgress: createInitialClubState(),
    seenRuleLevels: {
      eightBall: [],
      nineBall: [],
    },
    stats: {
      wins: 0,
      gamesPlayed: 0,
      ballsPocketed: 0,
      bestStreak: 0,
    },
    unlockedAchievements: [],
    settings: {
      muted: false,
      hapticsEnabled: true,
      fineAimSensitivity: 1.0,
      aimSpeed: 'normal',
      guideDifficulty: 'standard',
      renderQuality: 'high',
      leftHanded: false,
      autoCallPocket: true,
      darkMode: true,
    },
    debugEconomy: false,
    autoPauseOnBlur: true,
    devUnlockBackup: null,
  };
}

function readWalletMirror(): WalletMirrorState {
  const w = wallet.getState();
  return {
    coins: w.coins,
    transactions: wallet.getTransactions(),
    lastDailyClaimDate: w.lastDailyClaimDate,
    dailyStreak: w.dailyStreak,
    practiceRemainingToday: wallet.getPracticeRemainingToday(),
    canFreeSpin: wallet.canClaimFreeSpin(),
  };
}

function normalizeTourProgressMap(
  tourId: TourId,
  raw: Record<string, StageRecord> | undefined
): Record<string, StageRecord> {
  if (!raw || typeof raw !== 'object') return {};
  const mode = getGameMode(tourId);
  const validIds = new Set(mode.stages.map((s) => s.id));
  const out: Record<string, StageRecord> = {};

  for (const [rawKey, rec] of Object.entries(raw)) {
    if (!rec || typeof rec !== 'object') continue;
    const mappedId = tourId === 'eightBall' ? normalizeEightBallStageId(rawKey) : rawKey;
    if (!validIds.has(mappedId)) continue;
    const prev = out[mappedId];
    out[mappedId] = {
      completed: Boolean(rec.completed) || Boolean(prev?.completed),
      stars: Math.max(
        prev?.stars ?? 0,
        Math.max(0, Math.min(3, Number(rec.stars) || 0))
      ),
    };
  }
  return out;
}

function normalizeDevUnlockBackup(
  raw: DevUnlockBackup | undefined | null
): DevUnlockBackup | null {
  if (!raw || typeof raw !== 'object') return null;
  const defaults = getDefaultNonWalletData();
  const validCueIds = new Set(CUE_SKINS.map((c) => c.id));
  const validTableIds = new Set(
    TABLE_SKINS.filter((t) => !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(t.id)).map((t) => t.id)
  );
  const validBallIds = new Set(BALL_SET_SKINS.map((b) => b.id));
  const ownedTableIds = (raw.ownedTableIds ?? []).filter(
    (id) => validTableIds.has(id) && !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(id)
  );
  const equippedTableId =
    raw.equippedTableId &&
    !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(raw.equippedTableId) &&
    validTableIds.has(raw.equippedTableId)
      ? raw.equippedTableId
      : defaults.equippedTableId;
  return {
    ownedCueIds: (raw.ownedCueIds ?? []).filter((id) => validCueIds.has(id)),
    ownedTableIds,
    ownedBallSetIds: (raw.ownedBallSetIds ?? []).filter((id) => validBallIds.has(id)),
    equippedCueId: raw.equippedCueId,
    equippedTableId,
    equippedBallSetId: raw.equippedBallSetId,
    tours: {
      eightBall: normalizeTourProgressMap('eightBall', raw.tours?.eightBall),
      nineBall: normalizeTourProgressMap('nineBall', raw.tours?.nineBall),
    },
    championships: normalizeChampionshipProgress(raw.championships),
    challengeProgress: {
      currentLevel: Math.max(1, Math.floor(Number(raw.challengeProgress?.currentLevel) || 1)),
      completedCount: Math.max(0, Math.floor(Number(raw.challengeProgress?.completedCount) || 0)),
      bestLevel: Math.max(1, Math.floor(Number(raw.challengeProgress?.bestLevel) || 1)),
    },
    tournaments: normalizeTournamentsProgress(raw.tournaments),
    unlockedAchievements: Array.isArray(raw.unlockedAchievements)
      ? raw.unlockedAchievements.filter((id) => typeof id === 'string')
      : [],
  };
}

function loadFromStorage(): NonWalletPersistedData {
  const defaults = getDefaultNonWalletData();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as RawSaveShape;

    const validCueIds = new Set(CUE_SKINS.map((c) => c.id));
    const validTableIds = new Set(
      TABLE_SKINS.filter((t) => !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(t.id)).map((t) => t.id)
    );
    const validBallIds = new Set(BALL_SET_SKINS.map((b) => b.id));

    const ownedCueIds = Array.from(
      new Set([
        ...defaults.ownedCueIds,
        ...(parsed.ownedCueIds ?? []).filter((id) => validCueIds.has(id)),
      ])
    );
    const ownedTableIds = Array.from(
      new Set([
        ...defaults.ownedTableIds,
        ...(parsed.ownedTableIds ?? []).filter(
          (id) => validTableIds.has(id) && !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(id)
        ),
      ])
    );
    const ownedBallSetIds = Array.from(
      new Set([
        ...defaults.ownedBallSetIds,
        ...(parsed.ownedBallSetIds ?? []).filter((id) => validBallIds.has(id)),
      ])
    );

    const equippedCueId =
      parsed.equippedCueId && ownedCueIds.includes(parsed.equippedCueId)
        ? parsed.equippedCueId
        : defaults.equippedCueId;
    const equippedTableId =
      parsed.equippedTableId &&
      !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(parsed.equippedTableId) &&
      ownedTableIds.includes(parsed.equippedTableId)
        ? parsed.equippedTableId
        : defaults.equippedTableId;
    const equippedBallSetId =
      parsed.equippedBallSetId && ownedBallSetIds.includes(parsed.equippedBallSetId)
        ? parsed.equippedBallSetId
        : defaults.equippedBallSetId;

    // Migrate legacy careerProgress -> tours.eightBall (including stages 1..30 & 31..100)
    const legacyEightBall = normalizeTourProgressMap('eightBall', parsed.careerProgress);
    const modernEightBall = normalizeTourProgressMap('eightBall', parsed.tours?.eightBall);
    const mergedEightBall: Record<string, StageRecord> = { ...legacyEightBall };
    for (const [id, rec] of Object.entries(modernEightBall)) {
      const prev = mergedEightBall[id];
      mergedEightBall[id] = {
        completed: rec.completed || Boolean(prev?.completed),
        stars: Math.max(rec.stars, prev?.stars ?? 0),
      };
    }

    const nineBall = normalizeTourProgressMap('nineBall', parsed.tours?.nineBall);

    const seenRuleLevels: SeenRuleLevelsMap = {
      eightBall: Array.isArray(parsed.seenRuleLevels?.eightBall)
        ? Array.from(new Set(parsed.seenRuleLevels.eightBall.filter((n) => typeof n === 'number')))
        : [],
      nineBall: Array.isArray(parsed.seenRuleLevels?.nineBall)
        ? Array.from(new Set(parsed.seenRuleLevels.nineBall.filter((n) => typeof n === 'number')))
        : [],
    };

    const walletClaimed = wallet.getState().claimedAchievementIds;
    const unlockedAchievements = Array.from(
      new Set([...(parsed.unlockedAchievements ?? []), ...walletClaimed])
    );

    const defaultsClubs = createInitialClubState();
    const rawClubs = parsed.clubsProgress;
    const currentWeekKey = getWeeklyClubKey();
    const currentDayKey = getLocalDayKey();
    const clubsProgress: ClubProgressState = {
      joinedClubId: typeof rawClubs?.joinedClubId === 'string' ? rawClubs.joinedClubId : null,
      customClub:
        rawClubs?.customClub && typeof rawClubs.customClub.id === 'string'
          ? {
              ...rawClubs.customClub,
              tableSkinId: CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(rawClubs.customClub.tableSkinId)
                ? defaults.equippedTableId
                : rawClubs.customClub.tableSkinId,
            }
          : null,
      clubXp:
        rawClubs?.weeklyXpKey === currentWeekKey && typeof rawClubs?.clubXp === 'number'
          ? Math.max(0, Math.floor(rawClubs.clubXp))
          : 0,
      weeklyXpKey: currentWeekKey,
      claimedChestIds:
        rawClubs?.weeklyXpKey === currentWeekKey && Array.isArray(rawClubs?.claimedChestIds)
          ? rawClubs.claimedChestIds.filter((x): x is string => typeof x === 'string')
          : [],
      dailyBountyDateKey: currentDayKey,
      dailyStats:
        rawClubs?.dailyBountyDateKey === currentDayKey && rawClubs?.dailyStats
          ? {
              wins: Math.max(0, Number(rawClubs.dailyStats.wins) || 0),
              balls: Math.max(0, Number(rawClubs.dailyStats.balls) || 0),
              matches: Math.max(0, Number(rawClubs.dailyStats.matches) || 0),
              maxStreak: Math.max(0, Number(rawClubs.dailyStats.maxStreak) || 0),
            }
          : defaultsClubs.dailyStats,
      claimedBountyIds:
        rawClubs?.dailyBountyDateKey === currentDayKey && Array.isArray(rawClubs?.claimedBountyIds)
          ? rawClubs.claimedBountyIds.filter((x): x is string => typeof x === 'string')
          : [],
    };

    const currentCycleKey = getEventCycleKey();
    const rawEvents = parsed.eventsProgress;
    const eventsProgress: EventsProgressState = {
      cycleKey: currentCycleKey,
      byEventId:
        rawEvents?.cycleKey === currentCycleKey && rawEvents?.byEventId && typeof rawEvents.byEventId === 'object'
          ? rawEvents.byEventId
          : {},
    };

    const rawInv = parsed.inventory;
    const inventory: PlayerInventoryState = {
      spinTokens: Math.max(0, Math.floor(Number(rawInv?.spinTokens) || 0)),
      coinBoostPacks: Math.max(
        0,
        Math.floor(
          rawInv?.coinBoostPacks !== undefined ? Number(rawInv.coinBoostPacks) || 0 : defaults.inventory.coinBoostPacks
        )
      ),
      coinBoostWinsRemaining: Math.max(0, Math.floor(Number(rawInv?.coinBoostWinsRemaining) || 0)),
      mysteryCrates: Math.max(0, Math.floor(Number(rawInv?.mysteryCrates) || 0)),
      eventTrophies: Array.isArray(rawInv?.eventTrophies)
        ? Array.from(new Set(rawInv.eventTrophies.filter((x): x is string => typeof x === 'string')))
        : [],
    };

    return {
      ownedCueIds,
      ownedTableIds,
      ownedBallSetIds,
      equippedCueId,
      equippedTableId,
      equippedBallSetId,
      tours: {
        eightBall: mergedEightBall,
        nineBall,
      },
      championships: normalizeChampionshipProgress(parsed.championships),
      challengeProgress: {
        currentLevel: Math.max(1, Math.floor(Number(parsed.challengeProgress?.currentLevel) || 1)),
        completedCount: Math.max(0, Math.floor(Number(parsed.challengeProgress?.completedCount) || 0)),
        bestLevel: Math.max(
          Math.max(1, Math.floor(Number(parsed.challengeProgress?.currentLevel) || 1)),
          Math.floor(Number(parsed.challengeProgress?.bestLevel) || 1)
        ),
      },
      tournaments: normalizeTournamentsProgress(parsed.tournaments),
      inventory,
      eventsProgress,
      clubsProgress,
      seenRuleLevels,
      unlockedAchievements,
      stats: { ...defaults.stats, ...(parsed.stats ?? {}) },
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
        fineAimSensitivity:
          typeof parsed.settings?.fineAimSensitivity === 'number' &&
          Number.isFinite(parsed.settings.fineAimSensitivity)
            ? Math.max(0.3, Math.min(2.0, parsed.settings.fineAimSensitivity))
            : defaults.settings.fineAimSensitivity,
        aimSpeed:
          parsed.settings?.aimSpeed === 'slow' ||
          parsed.settings?.aimSpeed === 'normal' ||
          parsed.settings?.aimSpeed === 'fast'
            ? parsed.settings.aimSpeed
            : defaults.settings.aimSpeed,
        renderQuality:
          parsed.settings?.renderQuality === 'low' ||
          parsed.settings?.renderQuality === 'medium' ||
          parsed.settings?.renderQuality === 'high'
            ? parsed.settings.renderQuality
            : defaults.settings.renderQuality,
        darkMode:
          typeof parsed.settings?.darkMode === 'boolean'
            ? parsed.settings.darkMode
            : defaults.settings.darkMode,
      },
      debugEconomy: DEV_MODE_ENABLED ? Boolean(parsed.debugEconomy) : false,
      autoPauseOnBlur:
        typeof parsed.autoPauseOnBlur === 'boolean'
          ? parsed.autoPauseOnBlur
          : defaults.autoPauseOnBlur,
      devUnlockBackup: normalizeDevUnlockBackup(parsed.devUnlockBackup),
    };
  } catch {
    return defaults;
  }
}

function saveToStorage(data: NonWalletPersistedData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues
  }
}

function computeWorldStars(
  tourId: TourId,
  progress: Record<string, StageRecord>,
  world: number
): number {
  return getGameMode(tourId)
    .getWorldStages(world)
    .reduce((sum, s) => sum + (progress[s.id]?.stars ?? 0), 0);
}

function computeWorldClearCount(
  tourId: TourId,
  progress: Record<string, StageRecord>,
  world: number
): number {
  return getGameMode(tourId)
    .getWorldStages(world)
    .filter((s) => progress[s.id]?.completed).length;
}

function isNineBallUnlockedFromTours(_tours: ToursProgressMap): boolean {
  // 9-Ball Tour is available from the start; no 8-Ball completion required.
  return true;
}

function computeWorldUnlockStatus(
  tours: ToursProgressMap,
  tourId: TourId,
  world: number
): WorldUnlockStatus {
  if (tourId === 'nineBall' && !isNineBallUnlockedFromTours(tours)) {
    return {
      unlocked: false,
      bossCleared: false,
      prevStars: 0,
      requiredStars: 0,
      starsNeeded: 0,
      reason: 'Clear 8-Ball World 1 boss',
    };
  }

  if (world <= 1) {
    return {
      unlocked: true,
      bossCleared: true,
      prevStars: 0,
      requiredStars: 0,
      starsNeeded: 0,
    };
  }

  const progress = tours[tourId];
  const prevBossId = String((world - 1) * 10);
  const bossCleared = Boolean(progress[prevBossId]?.completed);
  const worldDef = getGameMode(tourId).getWorld(world);
  const requiredStars = worldDef.requiredPrevStars;
  const prevStars = computeWorldStars(tourId, progress, world - 1);
  const starsNeeded = Math.max(0, requiredStars - prevStars);
  const unlocked = bossCleared && starsNeeded === 0;

  let reason: string | undefined;
  if (!bossCleared) {
    reason = `Clear World ${world - 1} boss`;
  } else if (starsNeeded > 0) {
    reason = `Need ${starsNeeded} more star${starsNeeded === 1 ? '' : 's'}`;
  }

  return {
    unlocked,
    bossCleared,
    prevStars,
    requiredStars,
    starsNeeded,
    reason,
  };
}

export interface ProgressionStore extends NonWalletPersistedData, WalletMirrorState {
  canClaimDaily: () => boolean;
  claimDailyBonus: () => { coins: number; streak: number } | null;
  buyCue: (id: string) => boolean;
  equipCue: (id: string) => void;
  buyTable: (id: string) => boolean;
  equipTable: (id: string) => void;
  buyBallSet: (id: string) => boolean;
  equipBallSet: (id: string) => void;
  isNineBallTourUnlocked: () => boolean;
  getTourCompletedCount: (tourId: TourId) => number;
  getTourTotalStars: (tourId: TourId) => number;
  getWorldStars: (tourId: TourId, world: number) => number;
  getWorldClearCount: (tourId: TourId, world: number) => number;
  getWorldUnlockStatus: (tourId: TourId, world: number) => WorldUnlockStatus;
  isStageUnlocked: (tourId: TourId, stageId: string) => boolean;
  hasSeenRuleLevel: (tourId: TourId, level: number) => boolean;
  markRuleLevelSeen: (tourId: TourId, level: number) => void;
  chargeMatchEntryFee: (
    tier: BotTier
  ) => { ok: boolean; fee: number; reason?: string };
  recordVsBotOutcome: (params: {
    tier: BotTier;
    won: boolean;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
    cleanClearance: boolean;
    breakAndRun: boolean;
    entryFeePaid: number;
  }) => OutcomeBreakdown;
  recordTourOutcome: (params: {
    tourId: TourId;
    stageId: string;
    world: number;
    won: boolean;
    starsEarned: number;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
  }) => OutcomeBreakdown;
  getChampionshipRecord: (champId: string) => ChampionshipProgressRecord;
  getChampionshipUnlockReason: (champId: string) => string | null;
  recordChampionshipOutcome: (params: {
    championshipId: string;
    won: boolean;
    starsEarned: number;
    difficulty: number;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
    cleanClearance: boolean;
    breakAndRun: boolean;
  }) => OutcomeBreakdown & {
    starsAdded: number;
    starsBefore: number;
    starsAfter: number;
    starsTarget: number;
    antiFarmCapped: boolean;
    unlockedChampionshipName: string | null;
  };
  recordChallengeOutcome: (params: {
    level: number;
    slotIndex?: number;
    won: boolean;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
  }) => OutcomeBreakdown & {
    nextLevel: number;
  };
  isTournamentUnlocked: (tournamentId: TournamentId) => boolean;
  enterTournament: (tournamentId: TournamentId) => {
    ok: boolean;
    reason?: string;
    bracket?: TournamentBracketState;
  };
  markTournamentMatchStarted: () => void;
  recordTournamentMatchOutcome: (params: {
    won: boolean;
    userScoreLabel?: string;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
    cleanClearance: boolean;
    breakAndRun: boolean;
  }) => OutcomeBreakdown & {
    tournamentId: TournamentId | null;
    tournamentName: string;
    isFinal: boolean;
    wonCupNow: boolean;
    newlyUnlockedTournamentName: string | null;
    newlyEarnedTrophy: TournamentTrophyRecord | null;
    roundIndexAfter: number;
    bracketStatus: TournamentBracketState['status'] | null;
  };
  forfeitActiveTournamentMatch: () => boolean;
  abandonActiveTournamentBracket: () => void;
  dismissFinishedTournamentBracket: () => void;
  canClaimFreeSpin: () => boolean;
  canSpinWheel: () => boolean;
  performLuckySpin: (slice: SpinSlice) => {
    ok: boolean;
    usedFreeSpin: boolean;
    headline: string;
    detail: string;
    unlockedSkinName?: string;
    coinsGained: number;
  };
  activateCoinBoost: () => boolean;
  openMysteryCrate: () => {
    ok: boolean;
    title: string;
    detail: string;
    coinsFallback: number;
  };
  getEventProgress: (eventId: string) => EventProgressRecord;
  claimEventMilestone: (
    eventId: string,
    milestoneId: string
  ) => { ok: boolean; label: string } | null;
  recordEventOutcome: (params: {
    eventId: string;
    won: boolean;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
    cleanClearance: boolean;
    breakAndRun: boolean;
  }) => OutcomeBreakdown & {
    pointsEarned: number;
    totalPoints: number;
    bracketRoundAfter: number;
    wonCupNow: boolean;
  };
  getActiveClub: () => ClubDef | null;
  joinClub: (clubId: string) => void;
  createCustomClub: (params: {
    name: string;
    tag: string;
    motto: string;
    emblem: ClubEmblemId;
    accentColor: string;
    preferredVariant: PoolVariant;
  }) => void;
  leaveClub: () => void;
  claimClubChest: (chestId: string) => boolean;
  claimClubBounty: (bountyId: string) => boolean;
  recordClubOutcome: (params: {
    won: boolean;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
    cleanClearance: boolean;
    breakAndRun: boolean;
  }) => OutcomeBreakdown & { clubXpAdded: number };
  claimPracticeRackReward: () => { awarded: number; remainingToday: number };
  updateSettings: (partial: Partial<PlayerSettings>) => void;
  toggleMute: () => void;
  toggleDebugEconomy: () => void;
  toggleAutoPauseOnBlur: () => void;
  isDevAllUnlocked: () => boolean;
  unlockAllDev: () => void;
  lockAllDev: () => void;
  refreshWallet: () => void;
  resetSave: () => void;
}

const initialNonWallet = loadFromStorage();
const initialWallet = readWalletMirror();
soundEngine.setMuted(initialNonWallet.settings.muted);

function evaluateAndClaimAchievements(state: NonWalletPersistedData): {
  unlocked: string[];
  newlyUnlocked: string[];
  achievementCoins: number;
} {
  const unlocked = new Set(state.unlockedAchievements);
  const newlyUnlocked: string[] = [];
  let achievementCoins = 0;

  const checks: Record<string, boolean> = {
    first_win: state.stats.wins >= 1,
    pots_25: state.stats.ballsPocketed >= 25,
    pots_100: state.stats.ballsPocketed >= 100,
    streak_4: state.stats.bestStreak >= 4,
    collector: state.ownedCueIds.length >= 3,
    nine_world_1_clear: computeWorldClearCount('nineBall', state.tours.nineBall, 1) >= 10,
    nine_world_10_clear: computeWorldClearCount('nineBall', state.tours.nineBall, 10) >= 10,
  };

  for (let w = 1; w <= 10; w++) {
    checks[`world_${w}_clear`] =
      computeWorldClearCount('eightBall', state.tours.eightBall, w) >= 10;
    checks[`world_${w}_stars_30`] =
      computeWorldStars('eightBall', state.tours.eightBall, w) >= 30;
  }

  for (const ach of ACHIEVEMENTS) {
    if (!unlocked.has(ach.id) && checks[ach.id]) {
      unlocked.add(ach.id);
      newlyUnlocked.push(ach.id);
      achievementCoins += wallet.claimAchievement(ach.id, ach.rewardCoins, ach.title);
    }
  }

  return {
    unlocked: Array.from(unlocked),
    newlyUnlocked,
    achievementCoins,
  };
}

function extractNonWallet(s: NonWalletPersistedData): NonWalletPersistedData {
  return {
    ownedCueIds: s.ownedCueIds,
    ownedTableIds: s.ownedTableIds,
    ownedBallSetIds: s.ownedBallSetIds,
    equippedCueId: s.equippedCueId,
    equippedTableId: s.equippedTableId,
    equippedBallSetId: s.equippedBallSetId,
    tours: s.tours,
    championships: s.championships,
    challengeProgress: s.challengeProgress,
    tournaments: s.tournaments,
    inventory: s.inventory,
    eventsProgress: s.eventsProgress,
    clubsProgress: s.clubsProgress,
    seenRuleLevels: s.seenRuleLevels,
    stats: s.stats,
    unlockedAchievements: s.unlockedAchievements,
    settings: s.settings,
    debugEconomy: s.debugEconomy,
    autoPauseOnBlur: s.autoPauseOnBlur,
    devUnlockBackup: s.devUnlockBackup,
  };
}

function syncClubRollovers(clubs: ClubProgressState): ClubProgressState {
  const weekKey = getWeeklyClubKey();
  const dayKey = getLocalDayKey();
  let next = clubs;
  if (next.weeklyXpKey !== weekKey) {
    next = {
      ...next,
      clubXp: 0,
      weeklyXpKey: weekKey,
      claimedChestIds: [],
    };
  }
  if (next.dailyBountyDateKey !== dayKey) {
    next = {
      ...next,
      dailyBountyDateKey: dayKey,
      dailyStats: { wins: 0, balls: 0, matches: 0, maxStreak: 0 },
      claimedBountyIds: [],
    };
  }
  return next;
}

function applyMatchClubAndBoost(
  draft: NonWalletPersistedData,
  params: {
    won: boolean;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
    rawEarnCoins: number;
    boostLabel: string;
    clubXpOverride?: number;
  }
): { boostBonusCoins: number; clubXpAdded: number } {
  let boostBonusCoins = 0;
  if (
    params.won &&
    draft.inventory.coinBoostWinsRemaining > 0 &&
    params.rawEarnCoins > 0
  ) {
    boostBonusCoins = wallet.credit(
      params.rawEarnCoins,
      `2x Cash Boost · ${params.boostLabel}`,
      'earn'
    );
    draft.inventory = {
      ...draft.inventory,
      coinBoostWinsRemaining: Math.max(0, draft.inventory.coinBoostWinsRemaining - 1),
    };
  }

  let clubXpAdded = 0;
  const rolledClubs = syncClubRollovers(draft.clubsProgress);
  if (rolledClubs.joinedClubId) {
    clubXpAdded =
      params.clubXpOverride ??
      (params.won ? 30 : 10) + Math.min(20, Math.max(0, params.ballsPocketedByUser) * 2);
    draft.clubsProgress = {
      ...rolledClubs,
      clubXp: rolledClubs.clubXp + clubXpAdded,
      dailyStats: {
        wins: rolledClubs.dailyStats.wins + (params.won ? 1 : 0),
        balls: rolledClubs.dailyStats.balls + Math.max(0, params.ballsPocketedByUser),
        matches: rolledClubs.dailyStats.matches + 1,
        maxStreak: Math.max(rolledClubs.dailyStats.maxStreak, params.maxStreakInMatch),
      },
    };
  } else {
    draft.clubsProgress = rolledClubs;
  }

  return { boostBonusCoins, clubXpAdded };
}

function grantRandomUnownedSkin(
  draft: NonWalletPersistedData,
  preferredCategory?: 'cue' | 'table' | 'balls',
  preferredRarity?: 'rare' | 'epic'
): { unlocked: boolean; category?: 'cue' | 'table' | 'balls'; name?: string; id?: string } {
  const tryUnlock = (
    cat: 'cue' | 'table' | 'balls',
    rarityFilter?: 'rare' | 'epic'
  ): { unlocked: boolean; category?: 'cue' | 'table' | 'balls'; name?: string; id?: string } => {
    if (cat === 'cue') {
      const pool = CUE_SKINS.filter(
        (c) =>
          !draft.ownedCueIds.includes(c.id) &&
          (!rarityFilter || c.rarity === rarityFilter)
      );
      if (pool.length === 0) return { unlocked: false };
      const pick = pool[Math.floor(Math.random() * pool.length)];
      draft.ownedCueIds = [...draft.ownedCueIds, pick.id];
      return { unlocked: true, category: 'cue', name: pick.name, id: pick.id };
    }
    if (cat === 'table') {
      const pool = TABLE_SKINS.filter(
        (t) =>
          !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(t.id) &&
          !draft.ownedTableIds.includes(t.id) &&
          (!rarityFilter || t.rarity === rarityFilter)
      );
      if (pool.length === 0) return { unlocked: false };
      const pick = pool[Math.floor(Math.random() * pool.length)];
      draft.ownedTableIds = [...draft.ownedTableIds, pick.id];
      return { unlocked: true, category: 'table', name: pick.name, id: pick.id };
    }
    const pool = BALL_SET_SKINS.filter(
      (b) =>
        !draft.ownedBallSetIds.includes(b.id) &&
        (!rarityFilter || b.rarity === rarityFilter)
    );
    if (pool.length === 0) return { unlocked: false };
    const pick = pool[Math.floor(Math.random() * pool.length)];
    draft.ownedBallSetIds = [...draft.ownedBallSetIds, pick.id];
    return { unlocked: true, category: 'balls', name: pick.name, id: pick.id };
  };

  if (preferredCategory) {
    const exact = tryUnlock(preferredCategory, preferredRarity);
    if (exact.unlocked) return exact;
    const anyRarity = tryUnlock(preferredCategory);
    if (anyRarity.unlocked) return anyRarity;
  }

  const cats: Array<'cue' | 'table' | 'balls'> = ['cue', 'table', 'balls'];
  const shuffled = [...cats].sort(() => Math.random() - 0.5);
  for (const c of shuffled) {
    const res = tryUnlock(c, preferredRarity);
    if (res.unlocked) return res;
  }
  for (const c of shuffled) {
    const res = tryUnlock(c);
    if (res.unlocked) return res;
  }
  return { unlocked: false };
}

export const useProgressionStore = create<ProgressionStore>((set, get) => ({
  ...initialNonWallet,
  ...initialWallet,

  canClaimDaily: () => wallet.canClaimDaily(),

  claimDailyBonus: () => {
    const res = wallet.claimDaily();
    if (!res) return null;
    set(readWalletMirror());
    return res;
  },

  buyCue: (id: string) => {
    const state = get();
    const skin = CUE_SKINS.find((c) => c.id === id);
    if (!skin || state.ownedCueIds.includes(id)) return false;

    const price = getPrice(skin);
    if (price > 0) {
      const ok = wallet.debit(price, `Shop · ${skin.name}`, 'spend');
      if (!ok) return false;
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      ownedCueIds: [...state.ownedCueIds, id],
      equippedCueId: id,
    };
    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });
    return true;
  },

  equipCue: (id: string) => {
    const state = get();
    if (!state.ownedCueIds.includes(id)) return;
    const next = { ...extractNonWallet(state), equippedCueId: id };
    saveToStorage(next);
    set(next);
  },

  buyTable: (id: string) => {
    if (CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(id)) return false;
    const state = get();
    const skin = TABLE_SKINS.find((t) => t.id === id);
    if (!skin || state.ownedTableIds.includes(id)) return false;

    const price = getPrice(skin);
    if (price > 0) {
      const ok = wallet.debit(price, `Shop · ${skin.name}`, 'spend');
      if (!ok) return false;
    }

    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      ownedTableIds: [...state.ownedTableIds, id],
      equippedTableId: id,
    };
    saveToStorage(next);
    set({ ...next, ...readWalletMirror() });
    return true;
  },

  equipTable: (id: string) => {
    if (CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(id)) return;
    const state = get();
    if (!TABLE_SKINS.some((t) => t.id === id)) return;
    if (!state.ownedTableIds.includes(id)) return;
    const next = { ...extractNonWallet(state), equippedTableId: id };
    saveToStorage(next);
    set(next);
  },

  buyBallSet: (id: string) => {
    const state = get();
    const skin = BALL_SET_SKINS.find((b) => b.id === id);
    if (!skin || state.ownedBallSetIds.includes(id)) return false;

    const price = getPrice(skin);
    if (price > 0) {
      const ok = wallet.debit(price, `Shop · ${skin.name}`, 'spend');
      if (!ok) return false;
    }

    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      ownedBallSetIds: [...state.ownedBallSetIds, id],
      equippedBallSetId: id,
    };
    saveToStorage(next);
    set({ ...next, ...readWalletMirror() });
    return true;
  },

  equipBallSet: (id: string) => {
    const state = get();
    if (!state.ownedBallSetIds.includes(id)) return;
    const next = { ...extractNonWallet(state), equippedBallSetId: id };
    saveToStorage(next);
    set(next);
  },

  isNineBallTourUnlocked: () => isNineBallUnlockedFromTours(get().tours),

  getTourCompletedCount: (tourId: TourId) =>
    getGameMode(tourId).stages.filter((s) => get().tours[tourId][s.id]?.completed).length,

  getTourTotalStars: (tourId: TourId) =>
    getGameMode(tourId).stages.reduce((acc, s) => acc + (get().tours[tourId][s.id]?.stars ?? 0), 0),

  getWorldStars: (tourId: TourId, world: number) =>
    computeWorldStars(tourId, get().tours[tourId], world),

  getWorldClearCount: (tourId: TourId, world: number) =>
    computeWorldClearCount(tourId, get().tours[tourId], world),

  getWorldUnlockStatus: (tourId: TourId, world: number) =>
    computeWorldUnlockStatus(get().tours, tourId, world),

  isStageUnlocked: (tourId: TourId, stageId: string) => {
    const mode = getGameMode(tourId);
    const stage = mode.getStage(stageId);
    if (!stage) return false;
    const tours = get().tours;
    const worldStatus = computeWorldUnlockStatus(tours, tourId, stage.world);
    if (!worldStatus.unlocked) return false;
    if (stage.stageNumber <= 1) return true;
    const prevStageId = String(stage.numericId - 1);
    return Boolean(tours[tourId][prevStageId]?.completed);
  },

  hasSeenRuleLevel: (tourId: TourId, level: number) =>
    get().seenRuleLevels[tourId].includes(level),

  markRuleLevelSeen: (tourId: TourId, level: number) => {
    const state = get();
    if (state.seenRuleLevels[tourId].includes(level)) return;
    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      seenRuleLevels: {
        ...state.seenRuleLevels,
        [tourId]: [...state.seenRuleLevels[tourId], level],
      },
    };
    saveToStorage(next);
    set(next);
  },

  chargeMatchEntryFee: (tier: BotTier) => {
    const fee = entryFee(tier);
    const balance = wallet.getBalance();
    if (!isTierUnlocked(balance, tier)) {
      return { ok: false, fee, reason: 'Tier locked' };
    }
    const debited = wallet.debit(fee, `Entry fee · vs Bot (${tier})`, 'fee');
    if (!debited) {
      return { ok: false, fee, reason: 'Insufficient balance' };
    }
    set(readWalletMirror());
    return { ok: true, fee };
  },

  recordVsBotOutcome: ({
    tier,
    won,
    ballsPocketedByUser,
    maxStreakInMatch,
    cleanClearance,
    breakAndRun,
    entryFeePaid,
  }) => {
    const state = get();
    const payout = matchPayout(won ? 'win' : 'loss', tier, {
      ballsPotted: ballsPocketedByUser,
      cleanClearance,
      breakAndRun,
    });

    if (payout.total > 0) {
      wallet.credit(
        payout.total,
        won ? `Match reward · vs Bot (${tier})` : `Match consolation · vs Bot (${tier})`,
        'earn'
      );
    }
    if (payout.prize > 0) {
      wallet.credit(payout.prize, `Match prize · vs Bot (${tier})`, 'prize');
    }

    const floorTopUp = won ? 0 : wallet.applyFloorProtectionAfterLoss();

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      stats: {
        wins: state.stats.wins + (won ? 1 : 0),
        gamesPlayed: state.stats.gamesPlayed + 1,
        ballsPocketed: state.stats.ballsPocketed + ballsPocketedByUser,
        bestStreak: Math.max(state.stats.bestStreak, maxStreakInMatch),
      },
    };

    const { boostBonusCoins } = applyMatchClubAndBoost(draft, {
      won,
      ballsPocketedByUser,
      maxStreakInMatch,
      rawEarnCoins: payout.total,
      boostLabel: `vs Bot (${tier})`,
    });

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    const coinsAwarded =
      payout.total + payout.prize + boostBonusCoins + floorTopUp + ach.achievementCoins;

    return {
      base: payout.base,
      bonuses: payout.bonuses + boostBonusCoins,
      prize: payout.prize,
      fee: entryFeePaid,
      floorTopUp,
      achievementCoins: ach.achievementCoins,
      coinsAwarded,
      newlyUnlocked: ach.newlyUnlocked,
    };
  },

  recordTourOutcome: ({
    tourId,
    stageId,
    world,
    won,
    starsEarned,
    ballsPocketedByUser,
    maxStreakInMatch,
  }) => {
    const state = get();
    const mode = getGameMode(tourId);
    const resolved = mode.getStage(stageId);
    const normStageId = resolved?.id ?? stageId;
    const prevTourMap = state.tours[tourId];
    const nextTourMap = { ...prevTourMap };
    let base = 0;
    let worldBonus = 0;

    if (won) {
      const firstClear = !wallet.hasClaimedFirstClear(normStageId, tourId);
      base = stageReward(world, starsEarned, firstClear);
      if (base > 0) {
        wallet.credit(
          base,
          `${mode.shortLabel} W${world} · Stage ${normStageId} (${firstClear ? 'First clear' : 'Replay'})`,
          'earn'
        );
      }
      if (firstClear) {
        wallet.markFirstClearClaimed(normStageId, tourId);
      }
      const prev = nextTourMap[normStageId];
      nextTourMap[normStageId] = {
        completed: true,
        stars: Math.max(prev?.stars ?? 0, starsEarned),
      };

      if (
        computeWorldClearCount(tourId, nextTourMap, world) >= 10 &&
        !wallet.hasClaimedWorldBonus(world, tourId)
      ) {
        const wDef = mode.getWorld(world);
        worldBonus = wallet.claimWorldBonus(
          world,
          worldCompletionBonus(world),
          wDef.name,
          tourId
        );
      }
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      tours: {
        ...state.tours,
        [tourId]: nextTourMap,
      },
      stats: {
        wins: state.stats.wins + (won ? 1 : 0),
        gamesPlayed: state.stats.gamesPlayed + 1,
        ballsPocketed: state.stats.ballsPocketed + ballsPocketedByUser,
        bestStreak: Math.max(state.stats.bestStreak, maxStreakInMatch),
      },
    };

    const { boostBonusCoins } = applyMatchClubAndBoost(draft, {
      won,
      ballsPocketedByUser,
      maxStreakInMatch,
      rawEarnCoins: base,
      boostLabel: `${mode.shortLabel} W${world}`,
    });

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base,
      bonuses: worldBonus + boostBonusCoins,
      prize: 0,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: base + worldBonus + boostBonusCoins + ach.achievementCoins,
      newlyUnlocked: ach.newlyUnlocked,
    };
  },

  getChampionshipRecord: (champId: string) => {
    const champs = getChampionships();
    const firstId = champs[0]?.id;
    const rec = get().championships[champId];
    if (rec) return rec;
    return {
      unlocked: champId === firstId,
      stars: 0,
      matchesPlayed: 0,
      wins: 0,
    };
  },

  getChampionshipUnlockReason: (champId: string) => {
    const champs = getChampionships();
    const idx = champs.findIndex((c) => c.id === champId);
    if (idx <= 0) return null;
    const prevChamp = champs[idx - 1];
    const rec = get().championships[champId];
    if (rec?.unlocked) return null;
    const prevRec = get().championships[prevChamp.id] ?? {
      unlocked: idx - 1 === 0,
      stars: 0,
      matchesPlayed: 0,
      wins: 0,
    };
    const needed = Math.max(0, prevChamp.starsToUnlockNext - prevRec.stars);
    return `Need ${needed} star${needed === 1 ? '' : 's'} in previous`;
  },

  recordChampionshipOutcome: ({
    championshipId,
    won,
    starsEarned,
    difficulty,
    ballsPocketedByUser,
    maxStreakInMatch,
    cleanClearance,
    breakAndRun,
  }) => {
    const state = get();
    const champs = getChampionships();
    const champ = getChampionshipById(championshipId) ?? champs[0];
    const prevMap = normalizeChampionshipProgress(state.championships);
    const prevRec = prevMap[champ.id] ?? {
      unlocked: champ.index === 1,
      stars: 0,
      matchesPlayed: 0,
      wins: 0,
    };

    const starResult = applyChampionshipOutcomeToRecord(
      prevRec,
      champ,
      starsEarned,
      won
    );

    const nextMap: Record<string, ChampionshipProgressRecord> = {
      ...prevMap,
      [champ.id]: starResult.next,
    };

    let unlockedChampionshipName: string | null = null;
    const nextChamp = champs[champ.index]; // 0-based index of (champ.index + 1)
    if (nextChamp && starResult.next.stars >= champ.starsToUnlockNext) {
      const prevNextRec = nextMap[nextChamp.id] ?? {
        unlocked: false,
        stars: 0,
        matchesPlayed: 0,
        wins: 0,
      };
      if (!prevNextRec.unlocked) {
        unlockedChampionshipName = nextChamp.name;
      }
      nextMap[nextChamp.id] = {
        ...prevNextRec,
        unlocked: true,
      };
    }

    const coinBreakdown = computeChampionshipCoins({
      championshipIndex: champ.index,
      difficulty,
      won,
      ballsPocketedByUser,
      cleanClearance,
      breakAndRun,
    });

    if (coinBreakdown.total > 0) {
      wallet.credit(
        coinBreakdown.total,
        `${champ.name} (${won ? 'Win' : 'Match'})`,
        'earn'
      );
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      championships: nextMap,
      stats: {
        wins: state.stats.wins + (won ? 1 : 0),
        gamesPlayed: state.stats.gamesPlayed + 1,
        ballsPocketed: state.stats.ballsPocketed + ballsPocketedByUser,
        bestStreak: Math.max(state.stats.bestStreak, maxStreakInMatch),
      },
    };

    const { boostBonusCoins } = applyMatchClubAndBoost(draft, {
      won,
      ballsPocketedByUser,
      maxStreakInMatch,
      rawEarnCoins: coinBreakdown.total,
      boostLabel: champ.name,
    });

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base: coinBreakdown.base,
      bonuses: coinBreakdown.bonuses + boostBonusCoins,
      prize: 0,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: coinBreakdown.total + boostBonusCoins + ach.achievementCoins,
      newlyUnlocked: ach.newlyUnlocked,
      starsAdded: starResult.starsAdded,
      starsBefore: prevRec.stars,
      starsAfter: starResult.next.stars,
      starsTarget: champ.starsToUnlockNext,
      antiFarmCapped: starResult.antiFarmCapped,
      unlockedChampionshipName,
    };
  },

  recordChallengeOutcome: ({ level, slotIndex = 0, won, ballsPocketedByUser, maxStreakInMatch }) => {
    const state = get();
    const reward = won ? challengeRewardCoins(level, slotIndex) : 0;
    if (reward > 0) {
      wallet.credit(reward, `Challenge · Level ${level}`, 'earn');
    }

    const prevProg = state.challengeProgress;
    const nextLevel = won
      ? Math.max(prevProg.currentLevel, level + 1)
      : prevProg.currentLevel;

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      challengeProgress: {
        currentLevel: nextLevel,
        completedCount: prevProg.completedCount + (won ? 1 : 0),
        bestLevel: Math.max(prevProg.bestLevel, nextLevel),
      },
      stats: {
        wins: state.stats.wins + (won ? 1 : 0),
        gamesPlayed: state.stats.gamesPlayed + 1,
        ballsPocketed: state.stats.ballsPocketed + ballsPocketedByUser,
        bestStreak: Math.max(state.stats.bestStreak, maxStreakInMatch),
      },
    };

    const { boostBonusCoins } = applyMatchClubAndBoost(draft, {
      won,
      ballsPocketedByUser,
      maxStreakInMatch,
      rawEarnCoins: reward,
      boostLabel: `Challenge Lv.${level}`,
    });

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base: reward,
      bonuses: boostBonusCoins,
      prize: 0,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: reward + boostBonusCoins + ach.achievementCoins,
      newlyUnlocked: ach.newlyUnlocked,
      nextLevel,
    };
  },

  isTournamentUnlocked: (tournamentId: TournamentId) =>
    get().tournaments.unlockedIds.includes(tournamentId),

  enterTournament: (tournamentId: TournamentId) => {
    const state = get();
    const tourn = getTournamentById(tournamentId);
    if (!tourn) {
      return { ok: false, reason: 'Tournament not found' };
    }
    if (!state.tournaments.unlockedIds.includes(tournamentId)) {
      return { ok: false, reason: 'Win the previous tournament to unlock' };
    }
    if (state.tournaments.activeBracket && state.tournaments.activeBracket.status === 'active') {
      return { ok: false, reason: 'Finish or abandon your active bracket first' };
    }
    const balance = wallet.getBalance();
    if (balance < tourn.entryFee) {
      return { ok: false, reason: `Need $${tourn.entryFee.toLocaleString('en-US')} to enter` };
    }
    const debited = wallet.debit(tourn.entryFee, `Tournament Entry · ${tourn.name}`, 'fee');
    if (!debited) {
      return { ok: false, reason: `Need $${tourn.entryFee.toLocaleString('en-US')} to enter` };
    }

    const bracket = createTournamentBracket(tourn);
    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      tournaments: {
        ...state.tournaments,
        activeBracket: bracket,
      },
    };
    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });
    return { ok: true, bracket };
  },

  markTournamentMatchStarted: () => {
    const state = get();
    const cur = state.tournaments.activeBracket;
    if (!cur || cur.status !== 'active' || cur.inMatch) return;
    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      tournaments: {
        ...state.tournaments,
        activeBracket: {
          ...cur,
          inMatch: true,
        },
      },
    };
    saveToStorage(draft);
    set(draft);
  },

  recordTournamentMatchOutcome: ({
    won,
    userScoreLabel,
    ballsPocketedByUser,
    maxStreakInMatch,
    cleanClearance,
    breakAndRun,
  }) => {
    const state = get();
    const active = state.tournaments.activeBracket;
    const tourn = active ? getTournamentById(active.tournamentId) : undefined;

    if (!active || !tourn || active.status !== 'active') {
      return {
        base: 0,
        bonuses: 0,
        prize: 0,
        fee: 0,
        floorTopUp: 0,
        achievementCoins: 0,
        coinsAwarded: 0,
        newlyUnlocked: [],
        tournamentId: active?.tournamentId ?? null,
        tournamentName: tourn?.name ?? 'Tournament',
        isFinal: false,
        wonCupNow: false,
        newlyUnlockedTournamentName: null,
        newlyEarnedTrophy: null,
        roundIndexAfter: active?.currentRoundIndex ?? 0,
        bracketStatus: active?.status ?? null,
      };
    }

    const wasFinal = active.currentRoundIndex >= active.totalRounds - 1;
    let nextBracket = advanceBracketAfterUserMatch(active, tourn, won, userScoreLabel);

    let prize = 0;
    let newlyUnlockedTournamentName: string | null = null;
    let newlyEarnedTrophy: TournamentTrophyRecord | null = null;

    const nextUnlocked = new Set<TournamentId>(state.tournaments.unlockedIds);
    const nextCompleted = new Set<TournamentId>(state.tournaments.completedIds);
    const nextWinsMap = { ...state.tournaments.winsByTournamentId };
    let nextTrophies = [...state.tournaments.trophies];

    if (nextBracket.status === 'champion' && !active.prizePaid) {
      prize = wallet.credit(
        tourn.winnerPrize,
        `Tournament Champion · ${tourn.name}`,
        'prize'
      );
      nextBracket = {
        ...nextBracket,
        prizePaid: true,
      };
      nextCompleted.add(tourn.id);
      nextWinsMap[tourn.id] = (nextWinsMap[tourn.id] ?? 0) + 1;

      const nextTourn = TOURNAMENTS[tourn.index]; // 1-based index points to next entry
      if (nextTourn && !nextUnlocked.has(nextTourn.id)) {
        nextUnlocked.add(nextTourn.id);
        newlyUnlockedTournamentName = nextTourn.name;
      }

      const existingIdx = nextTrophies.findIndex((tr) => tr.tournamentId === tourn.id);
      const trophyEntry: TournamentTrophyRecord = {
        id: `trophy_${tourn.id}`,
        tournamentId: tourn.id,
        tournamentName: tourn.name,
        city: tourn.theme.city,
        trophyName: tourn.theme.trophyName,
        motif: tourn.theme.trophyPalette.motif,
        earnedAt: Date.now(),
        winsCount: nextWinsMap[tourn.id],
        prizeWon: tourn.winnerPrize,
      };
      if (existingIdx >= 0) {
        nextTrophies[existingIdx] = trophyEntry;
      } else {
        nextTrophies.push(trophyEntry);
      }
      newlyEarnedTrophy = trophyEntry;
    }

    const matchSideCoins = won
      ? 25 + ballsPocketedByUser * 3 + (cleanClearance ? 15 : 0) + (breakAndRun ? 15 : 0)
      : 0;
    if (matchSideCoins > 0) {
      wallet.credit(
        matchSideCoins,
        `${tourn.name} · Round ${active.currentRoundIndex + 1} win`,
        'earn'
      );
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      tournaments: {
        unlockedIds: Array.from(nextUnlocked),
        completedIds: Array.from(nextCompleted),
        winsByTournamentId: nextWinsMap,
        trophies: nextTrophies,
        activeBracket: nextBracket,
      },
      stats: {
        wins: state.stats.wins + (won ? 1 : 0),
        gamesPlayed: state.stats.gamesPlayed + 1,
        ballsPocketed: state.stats.ballsPocketed + ballsPocketedByUser,
        bestStreak: Math.max(state.stats.bestStreak, maxStreakInMatch),
      },
    };

    const { boostBonusCoins } = applyMatchClubAndBoost(draft, {
      won,
      ballsPocketedByUser,
      maxStreakInMatch,
      rawEarnCoins: matchSideCoins,
      boostLabel: tourn.name,
    });

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base: matchSideCoins,
      bonuses: boostBonusCoins,
      prize,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: matchSideCoins + prize + boostBonusCoins + ach.achievementCoins,
      newlyUnlocked: ach.newlyUnlocked,
      tournamentId: tourn.id,
      tournamentName: tourn.name,
      isFinal: wasFinal,
      wonCupNow: nextBracket.status === 'champion',
      newlyUnlockedTournamentName,
      newlyEarnedTrophy,
      roundIndexAfter: nextBracket.currentRoundIndex,
      bracketStatus: nextBracket.status,
    };
  },

  forfeitActiveTournamentMatch: () => {
    const state = get();
    const active = state.tournaments.activeBracket;
    if (!active || active.status !== 'active') return false;
    get().recordTournamentMatchOutcome({
      won: false,
      userScoreLabel: 'Forfeit',
      ballsPocketedByUser: 0,
      maxStreakInMatch: 0,
      cleanClearance: false,
      breakAndRun: false,
    });
    return true;
  },

  abandonActiveTournamentBracket: () => {
    const state = get();
    const active = state.tournaments.activeBracket;
    if (!active) return;
    if (active.status === 'active') {
      get().recordTournamentMatchOutcome({
        won: false,
        userScoreLabel: 'Withdrew',
        ballsPocketedByUser: 0,
        maxStreakInMatch: 0,
        cleanClearance: false,
        breakAndRun: false,
      });
    } else {
      get().dismissFinishedTournamentBracket();
    }
  },

  dismissFinishedTournamentBracket: () => {
    const state = get();
    if (!state.tournaments.activeBracket) return;
    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      tournaments: {
        ...state.tournaments,
        activeBracket: null,
      },
    };
    saveToStorage(draft);
    set(draft);
  },

  canClaimFreeSpin: () => wallet.canClaimFreeSpin(),

  canSpinWheel: () => wallet.canClaimFreeSpin() || get().inventory.spinTokens > 0,

  performLuckySpin: (slice: SpinSlice) => {
    const state = get();
    const freeAvailable = wallet.canClaimFreeSpin();
    const hasTokens = state.inventory.spinTokens > 0;
    if (!freeAvailable && !hasTokens) {
      return {
        ok: false,
        usedFreeSpin: false,
        headline: 'No spins remaining',
        detail: 'Come back tomorrow for your daily free spin.',
        coinsGained: 0,
      };
    }

    if (freeAvailable) {
      wallet.claimFreeSpin();
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      inventory: {
        ...state.inventory,
        spinTokens: freeAvailable
          ? state.inventory.spinTokens
          : Math.max(0, state.inventory.spinTokens - 1),
      },
    };

    let headline = slice.label;
    let detail = 'Added to your account';
    let unlockedSkinName: string | undefined;
    let coinsGained = 0;

    if (slice.kind === 'coins') {
      coinsGained = wallet.credit(slice.amount, `Lucky Spin · ${slice.label}`, 'prize');
      detail = 'Credited to your bankroll';
    } else if (slice.kind === 'boost_2x') {
      draft.inventory = {
        ...draft.inventory,
        coinBoostPacks: draft.inventory.coinBoostPacks + slice.amount,
      };
      detail = `Stored in Inventory (${slice.amount * 3} boosted wins)`;
    } else if (slice.kind === 'spin_token') {
      draft.inventory = {
        ...draft.inventory,
        spinTokens: draft.inventory.spinTokens + slice.amount,
      };
      detail = 'Spin again or save for another day';
    } else if (slice.kind === 'mystery_crate') {
      draft.inventory = {
        ...draft.inventory,
        mysteryCrates: draft.inventory.mysteryCrates + slice.amount,
      };
      detail = 'Open anytime from your Inventory';
    } else if (slice.kind === 'club_xp') {
      const bonusCoins = Math.round(slice.amount * 0.5);
      coinsGained = wallet.credit(bonusCoins, `Lucky Spin · Club Surge`, 'prize');
      const rolled = syncClubRollovers(draft.clubsProgress);
      draft.clubsProgress = {
        ...rolled,
        clubXp: rolled.joinedClubId ? rolled.clubXp + slice.amount : rolled.clubXp,
      };
      headline = rolled.joinedClubId
        ? `+${slice.amount.toLocaleString('en-US')} Club XP & $${bonusCoins.toLocaleString('en-US')}`
        : `$${bonusCoins.toLocaleString('en-US')}`;
      detail = rolled.joinedClubId
        ? 'Applied to weekly Club Chest'
        : 'Join a club to collect weekly Club XP';
    } else if (slice.kind === 'spotlight_skin') {
      const granted = grantRandomUnownedSkin(draft, slice.skinCategory, slice.skinRarity);
      if (granted.unlocked && granted.name) {
        unlockedSkinName = granted.name;
        headline = granted.name;
        detail = `New ${granted.category === 'cue' ? 'Cue' : granted.category === 'table' ? 'Table' : 'Ball Set'} added to Inventory`;
      } else {
        coinsGained = wallet.credit(350, 'Lucky Spin · Duplicate skin fallback', 'prize');
        headline = '$350';
        detail = 'All featured skins already owned';
      }
    }

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      ok: true,
      usedFreeSpin: freeAvailable,
      headline,
      detail,
      unlockedSkinName,
      coinsGained: coinsGained + ach.achievementCoins,
    };
  },

  activateCoinBoost: () => {
    const state = get();
    if (state.inventory.coinBoostPacks <= 0) return false;
    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      inventory: {
        ...state.inventory,
        coinBoostPacks: state.inventory.coinBoostPacks - 1,
        coinBoostWinsRemaining: state.inventory.coinBoostWinsRemaining + 3,
      },
    };
    saveToStorage(draft);
    set(draft);
    return true;
  },

  openMysteryCrate: () => {
    const state = get();
    if (state.inventory.mysteryCrates <= 0) {
      return {
        ok: false,
        title: 'No crates available',
        detail: 'Earn Mystery Skin Crates from Events or Lucky Spin.',
        coinsFallback: 0,
      };
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      inventory: {
        ...state.inventory,
        mysteryCrates: state.inventory.mysteryCrates - 1,
      },
    };

    const granted = grantRandomUnownedSkin(draft);
    let title = '$350';
    let detail = 'All collection skins already owned — cash payout added';
    let coinsFallback = 0;

    if (granted.unlocked && granted.name) {
      title = granted.name;
      detail = `Unlocked new ${
        granted.category === 'cue' ? 'Cue' : granted.category === 'table' ? 'Table' : 'Ball Set'
      } in your Inventory`;
    } else {
      coinsFallback = wallet.credit(350, 'Mystery Crate · Cash payout', 'prize');
    }

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      ok: true,
      title,
      detail,
      coinsFallback: coinsFallback + ach.achievementCoins,
    };
  },

  getEventProgress: (eventId: string) => {
    const st = get().eventsProgress;
    const currentKey = getEventCycleKey();
    const rec = st.cycleKey === currentKey ? st.byEventId[eventId] : undefined;
    return (
      rec ?? {
        points: 0,
        matchesPlayed: 0,
        wins: 0,
        bracketRound: 1,
        claimedMilestoneIds: [],
        trophyEarned: false,
      }
    );
  },

  claimEventMilestone: (eventId: string, milestoneId: string) => {
    const ev = getLiveEventById(eventId);
    if (!ev) return null;
    const milestone = ev.milestones.find((m) => m.id === milestoneId);
    if (!milestone) return null;

    const state = get();
    const currentKey = getEventCycleKey();
    const baseMap =
      state.eventsProgress.cycleKey === currentKey ? state.eventsProgress.byEventId : {};
    const cur = baseMap[eventId] ?? {
      points: 0,
      matchesPlayed: 0,
      wins: 0,
      bracketRound: 1,
      claimedMilestoneIds: [],
      trophyEarned: false,
    };

    if (cur.points < milestone.pointsRequired || cur.claimedMilestoneIds.includes(milestoneId)) {
      return null;
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      eventsProgress: {
        cycleKey: currentKey,
        byEventId: {
          ...baseMap,
          [eventId]: {
            ...cur,
            claimedMilestoneIds: [...cur.claimedMilestoneIds, milestoneId],
          },
        },
      },
    };

    if (milestone.rewardType === 'coins') {
      wallet.credit(milestone.rewardAmount, `Event · ${ev.title}`, 'prize');
    } else if (milestone.rewardType === 'spin_token') {
      draft.inventory = {
        ...draft.inventory,
        spinTokens: draft.inventory.spinTokens + milestone.rewardAmount,
      };
    } else if (milestone.rewardType === 'boost_2x') {
      draft.inventory = {
        ...draft.inventory,
        coinBoostPacks: draft.inventory.coinBoostPacks + milestone.rewardAmount,
      };
    } else if (milestone.rewardType === 'mystery_crate') {
      draft.inventory = {
        ...draft.inventory,
        mysteryCrates: draft.inventory.mysteryCrates + milestone.rewardAmount,
      };
    }

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });
    return { ok: true, label: milestone.label };
  },

  recordEventOutcome: ({
    eventId,
    won,
    ballsPocketedByUser,
    maxStreakInMatch,
    cleanClearance,
    breakAndRun,
  }) => {
    const state = get();
    const ev = getLiveEventById(eventId);
    const currentKey = getEventCycleKey();
    const baseMap =
      state.eventsProgress.cycleKey === currentKey ? state.eventsProgress.byEventId : {};
    const prevRec = baseMap[eventId] ?? {
      points: 0,
      matchesPlayed: 0,
      wins: 0,
      bracketRound: 1,
      claimedMilestoneIds: [],
      trophyEarned: false,
    };

    if (!ev) {
      return {
        base: 0,
        bonuses: 0,
        prize: 0,
        fee: 0,
        floorTopUp: 0,
        achievementCoins: 0,
        coinsAwarded: 0,
        newlyUnlocked: [],
        pointsEarned: 0,
        totalPoints: prevRec.points,
        bracketRoundAfter: prevRec.bracketRound,
        wonCupNow: false,
      };
    }

    const reward = computeEventMatchReward({
      event: ev,
      won,
      ballsPocketedByUser,
      cleanClearance,
      breakAndRun,
      bracketRound: prevRec.bracketRound,
    });

    if (reward.totalCoins > 0) {
      wallet.credit(
        reward.totalCoins,
        `${ev.title} (${won ? 'Win' : 'Match'})`,
        'earn'
      );
    }

    let nextRound = prevRec.bracketRound;
    let wonCupNow = false;
    if (ev.bracketRounds > 1) {
      if (won) {
        if (prevRec.bracketRound >= ev.bracketRounds) {
          wonCupNow = true;
          nextRound = 1;
        } else {
          nextRound = prevRec.bracketRound + 1;
        }
      } else {
        nextRound = 1;
      }
    }

    const earnedTrophy =
      prevRec.trophyEarned || wonCupNow || (ev.bracketRounds === 1 && won);

    const nextMap: Record<string, EventProgressRecord> = {
      ...baseMap,
      [eventId]: {
        points: prevRec.points + reward.pointsEarned,
        matchesPlayed: prevRec.matchesPlayed + 1,
        wins: prevRec.wins + (won ? 1 : 0),
        bracketRound: nextRound,
        claimedMilestoneIds: prevRec.claimedMilestoneIds,
        trophyEarned: earnedTrophy,
      },
    };

    const nextTrophies =
      earnedTrophy && !state.inventory.eventTrophies.includes(ev.trophyName)
        ? [...state.inventory.eventTrophies, ev.trophyName]
        : state.inventory.eventTrophies;

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      inventory: {
        ...state.inventory,
        eventTrophies: nextTrophies,
      },
      eventsProgress: {
        cycleKey: currentKey,
        byEventId: nextMap,
      },
      stats: {
        wins: state.stats.wins + (won ? 1 : 0),
        gamesPlayed: state.stats.gamesPlayed + 1,
        ballsPocketed: state.stats.ballsPocketed + ballsPocketedByUser,
        bestStreak: Math.max(state.stats.bestStreak, maxStreakInMatch),
      },
    };

    const { boostBonusCoins } = applyMatchClubAndBoost(draft, {
      won,
      ballsPocketedByUser,
      maxStreakInMatch,
      rawEarnCoins: reward.totalCoins,
      boostLabel: ev.title,
    });

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base: reward.baseCoins,
      bonuses: reward.bonusCoins + boostBonusCoins,
      prize: 0,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: reward.totalCoins + boostBonusCoins + ach.achievementCoins,
      newlyUnlocked: ach.newlyUnlocked,
      pointsEarned: reward.pointsEarned,
      totalPoints: prevRec.points + reward.pointsEarned,
      bracketRoundAfter: nextRound,
      wonCupNow,
    };
  },

  getActiveClub: () => {
    const cp = get().clubsProgress;
    return getClubById(cp.joinedClubId, cp.customClub);
  },

  joinClub: (clubId: string) => {
    const state = get();
    const rolled = syncClubRollovers(state.clubsProgress);
    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      clubsProgress: {
        ...rolled,
        joinedClubId: clubId,
      },
    };
    saveToStorage(next);
    set(next);
  },

  createCustomClub: ({ name, tag, motto, emblem, accentColor, preferredVariant }) => {
    const state = get();
    const cleanName = name.trim().slice(0, 28) || 'Apex Billiards';
    const cleanTag =
      tag
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 4) || 'APX';
    const cleanMotto = motto.trim().slice(0, 72) || 'Clean runs, smart safeties, daily frames.';
    const custom: ClubDef = {
      id: `club_custom_${Date.now()}`,
      name: cleanName,
      tag: cleanTag,
      motto: cleanMotto,
      emblem,
      accentColor,
      preferredVariant,
      tableSkinId: state.equippedTableId,
      captainName: 'You',
      membersCount: 5,
      baseMembersXp: 240,
      roster: [
        { id: 'cm1', name: 'Devon Brooks', role: 'Officer', wins: 19 },
        { id: 'cm2', name: 'Tessa Reed', role: 'Member', wins: 14 },
        { id: 'cm3', name: 'Kofi Mensah', role: 'Member', wins: 11 },
      ],
      isCustom: true,
    };
    const rolled = syncClubRollovers(state.clubsProgress);
    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      clubsProgress: {
        ...rolled,
        joinedClubId: custom.id,
        customClub: custom,
      },
    };
    saveToStorage(next);
    set(next);
  },

  leaveClub: () => {
    const state = get();
    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      clubsProgress: {
        ...state.clubsProgress,
        joinedClubId: null,
      },
    };
    saveToStorage(next);
    set(next);
  },

  claimClubChest: (chestId: string) => {
    const state = get();
    const rolled = syncClubRollovers(state.clubsProgress);
    const club = getClubById(rolled.joinedClubId, rolled.customClub);
    if (!club) return false;
    const chest = CLUB_CHEST_TIERS.find((c) => c.id === chestId);
    if (!chest) return false;
    const totalClubXp = club.baseMembersXp + rolled.clubXp;
    if (totalClubXp < chest.xpRequired || rolled.claimedChestIds.includes(chestId)) {
      return false;
    }

    if (chest.coins > 0) {
      wallet.credit(chest.coins, `Club ${chest.name} · ${club.name}`, 'prize');
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      inventory: {
        ...state.inventory,
        spinTokens: state.inventory.spinTokens + chest.spinTokens,
        coinBoostPacks: state.inventory.coinBoostPacks + chest.boostPacks,
      },
      clubsProgress: {
        ...rolled,
        claimedChestIds: [...rolled.claimedChestIds, chestId],
      },
    };

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });
    return true;
  },

  claimClubBounty: (bountyId: string) => {
    const state = get();
    const rolled = syncClubRollovers(state.clubsProgress);
    if (!rolled.joinedClubId) return false;
    const bounties = getDailyClubBounties();
    const bounty = bounties.find((b) => b.id === bountyId);
    if (!bounty || rolled.claimedBountyIds.includes(bountyId)) return false;

    const currentVal =
      bounty.metric === 'wins'
        ? rolled.dailyStats.wins
        : bounty.metric === 'balls'
        ? rolled.dailyStats.balls
        : bounty.metric === 'matches'
        ? rolled.dailyStats.matches
        : rolled.dailyStats.maxStreak;

    if (currentVal < bounty.target) return false;

    wallet.credit(bounty.rewardCoins, `Club Bounty · ${bounty.title}`, 'earn');

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      clubsProgress: {
        ...rolled,
        clubXp: rolled.clubXp + bounty.rewardXp,
        claimedBountyIds: [...rolled.claimedBountyIds, bountyId],
      },
    };

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });
    return true;
  },

  recordClubOutcome: ({
    won,
    ballsPocketedByUser,
    maxStreakInMatch,
    cleanClearance,
    breakAndRun,
  }) => {
    const state = get();
    const payout = matchPayout(won ? 'win' : 'loss', 'medium', {
      ballsPotted: ballsPocketedByUser,
      cleanClearance,
      breakAndRun,
    });

    if (payout.total > 0) {
      wallet.credit(
        payout.total,
        won ? 'Club Sparring · Victory' : 'Club Sparring · Match',
        'earn'
      );
    }

    const draft: NonWalletPersistedData = {
      ...extractNonWallet(state),
      stats: {
        wins: state.stats.wins + (won ? 1 : 0),
        gamesPlayed: state.stats.gamesPlayed + 1,
        ballsPocketed: state.stats.ballsPocketed + ballsPocketedByUser,
        bestStreak: Math.max(state.stats.bestStreak, maxStreakInMatch),
      },
    };

    const { boostBonusCoins, clubXpAdded } = applyMatchClubAndBoost(draft, {
      won,
      ballsPocketedByUser,
      maxStreakInMatch,
      rawEarnCoins: payout.total,
      boostLabel: 'Club Sparring',
      clubXpOverride: won ? 65 : 22,
    });

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base: payout.base,
      bonuses: payout.bonuses + boostBonusCoins,
      prize: 0,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: payout.total + boostBonusCoins + ach.achievementCoins,
      newlyUnlocked: ach.newlyUnlocked,
      clubXpAdded,
    };
  },

  claimPracticeRackReward: () => {
    const res = wallet.claimPracticeReward();
    set(readWalletMirror());
    return res;
  },

  updateSettings: (partial) => {
    const state = get();
    const nextSettings = { ...state.settings, ...partial };
    soundEngine.setMuted(nextSettings.muted);
    const next = { ...extractNonWallet(state), settings: nextSettings };
    saveToStorage(next);
    set(next);
  },

  toggleMute: () => {
    const state = get();
    const nextMuted = !state.settings.muted;
    soundEngine.setMuted(nextMuted);
    const next = {
      ...extractNonWallet(state),
      settings: { ...state.settings, muted: nextMuted },
    };
    saveToStorage(next);
    set(next);
  },

  toggleDebugEconomy: () => {
    if (!DEV_MODE_ENABLED) return;
    const state = get();
    const next = { ...extractNonWallet(state), debugEconomy: !state.debugEconomy };
    saveToStorage(next);
    set(next);
  },

  toggleAutoPauseOnBlur: () => {
    const state = get();
    const next = { ...extractNonWallet(state), autoPauseOnBlur: !state.autoPauseOnBlur };
    saveToStorage(next);
    set(next);
  },

  isDevAllUnlocked: () => get().devUnlockBackup !== null,

  unlockAllDev: () => {
    if (!DEV_MODE_ENABLED) return;
    const state = get();
    const backup: DevUnlockBackup = {
      ownedCueIds: state.ownedCueIds,
      ownedTableIds: state.ownedTableIds,
      ownedBallSetIds: state.ownedBallSetIds,
      equippedCueId: state.equippedCueId,
      equippedTableId: state.equippedTableId,
      equippedBallSetId: state.equippedBallSetId,
      tours: state.tours,
      championships: state.championships,
      challengeProgress: state.challengeProgress,
      tournaments: state.tournaments,
      unlockedAchievements: state.unlockedAchievements,
    };

    const fullTours: ToursProgressMap = {
      eightBall: {},
      nineBall: {},
    };
    (['eightBall', 'nineBall'] as const).forEach((tourId) => {
      for (const stage of getGameMode(tourId).stages) {
        fullTours[tourId][stage.id] = { completed: true, stars: 3 };
      }
    });

    const fullChamps: Record<string, ChampionshipProgressRecord> = {};
    for (const ch of getChampionships()) {
      const prev = state.championships[ch.id];
      fullChamps[ch.id] = {
        unlocked: true,
        stars: prev?.stars ?? 0,
        matchesPlayed: prev?.matchesPlayed ?? 0,
        wins: prev?.wins ?? 0,
      };
    }

    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      ownedCueIds: CUE_SKINS.map((c) => c.id),
      ownedTableIds: TABLE_SKINS.filter((t) => !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(t.id)).map(
        (t) => t.id
      ),
      ownedBallSetIds: BALL_SET_SKINS.map((b) => b.id),
      tours: fullTours,
      championships: fullChamps,
      tournaments: {
        ...state.tournaments,
        unlockedIds: TOURNAMENTS.map((t) => t.id),
      },
      devUnlockBackup: state.devUnlockBackup ?? backup,
    };
    saveToStorage(next);
    set(next);
  },

  lockAllDev: () => {
    if (!DEV_MODE_ENABLED) return;
    const state = get();
    if (!state.devUnlockBackup) return;
    const b = state.devUnlockBackup;
    const defaultTableId = getDefaultNonWalletData().equippedTableId;
    const validTableIds = new Set(
      TABLE_SKINS.filter((t) => !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(t.id)).map((t) => t.id)
    );
    const restoredOwnedTables = Array.from(
      new Set([
        ...b.ownedTableIds.filter(
          (id) => validTableIds.has(id) && !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(id)
        ),
        ...getDefaultNonWalletData().ownedTableIds,
      ])
    );
    const restoredEquippedTable =
      !CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(b.equippedTableId) &&
      restoredOwnedTables.includes(b.equippedTableId)
        ? b.equippedTableId
        : defaultTableId;
    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      ownedCueIds: Array.from(new Set([...b.ownedCueIds, ...getDefaultNonWalletData().ownedCueIds])),
      ownedTableIds: restoredOwnedTables,
      ownedBallSetIds: Array.from(
        new Set([...b.ownedBallSetIds, ...getDefaultNonWalletData().ownedBallSetIds])
      ),
      equippedCueId: b.equippedCueId,
      equippedTableId: restoredEquippedTable,
      equippedBallSetId: b.equippedBallSetId,
      tours: b.tours,
      championships: normalizeChampionshipProgress(b.championships),
      challengeProgress: b.challengeProgress,
      tournaments: b.tournaments ?? getDefaultTournamentsProgress(),
      unlockedAchievements: b.unlockedAchievements,
      devUnlockBackup: null,
    };
    saveToStorage(next);
    set(next);
  },

  refreshWallet: () => {
    set(readWalletMirror());
  },

  resetSave: () => {
    wallet.reset();
    const fresh = getDefaultNonWalletData();
    soundEngine.setMuted(fresh.settings.muted);
    saveToStorage(fresh);
    set({ ...fresh, ...readWalletMirror() });
  },
}));
