import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  BALL_SET_SKINS,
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
import { WalletTransaction, wallet } from '../economy/wallet';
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
import { normalizeEightBallStageId } from '../modes/eightBall/stages';
import { StageProgressRecord, TourId } from '../modes/types';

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
  fineAimSensitivity: number; // 0.5 .. 1.5
  guideDifficulty: 'standard' | 'pro';
  leftHanded: boolean;
  autoCallPocket: boolean;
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
  unlockedAchievements: string[];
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
  seenRuleLevels: SeenRuleLevelsMap;
  stats: PlayerStats;
  unlockedAchievements: string[];
  settings: PlayerSettings;
  debugEconomy: boolean;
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
      guideDifficulty: 'standard',
      leftHanded: false,
      autoCallPocket: true,
    },
    debugEconomy: false,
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
  const validCueIds = new Set(CUE_SKINS.map((c) => c.id));
  const validTableIds = new Set(TABLE_SKINS.map((t) => t.id));
  const validBallIds = new Set(BALL_SET_SKINS.map((b) => b.id));
  return {
    ownedCueIds: (raw.ownedCueIds ?? []).filter((id) => validCueIds.has(id)),
    ownedTableIds: (raw.ownedTableIds ?? []).filter((id) => validTableIds.has(id)),
    ownedBallSetIds: (raw.ownedBallSetIds ?? []).filter((id) => validBallIds.has(id)),
    equippedCueId: raw.equippedCueId,
    equippedTableId: raw.equippedTableId,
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
    const validTableIds = new Set(TABLE_SKINS.map((t) => t.id));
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
        ...(parsed.ownedTableIds ?? []).filter((id) => validTableIds.has(id)),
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
      parsed.equippedTableId && ownedTableIds.includes(parsed.equippedTableId)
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
      seenRuleLevels,
      unlockedAchievements,
      stats: { ...defaults.stats, ...(parsed.stats ?? {}) },
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      debugEconomy: Boolean(parsed.debugEconomy),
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
    won: boolean;
    ballsPocketedByUser: number;
    maxStreakInMatch: number;
  }) => OutcomeBreakdown & {
    nextLevel: number;
  };
  claimPracticeRackReward: () => { awarded: number; remainingToday: number };
  updateSettings: (partial: Partial<PlayerSettings>) => void;
  toggleMute: () => void;
  toggleDebugEconomy: () => void;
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
    seenRuleLevels: s.seenRuleLevels,
    stats: s.stats,
    unlockedAchievements: s.unlockedAchievements,
    settings: s.settings,
    debugEconomy: s.debugEconomy,
    devUnlockBackup: s.devUnlockBackup,
  };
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
    const state = get();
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
      return { ok: false, fee, reason: 'Insufficient coins' };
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

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    const coinsAwarded =
      payout.total + payout.prize + floorTopUp + ach.achievementCoins;

    return {
      base: payout.base,
      bonuses: payout.bonuses,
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

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base,
      bonuses: worldBonus,
      prize: 0,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: base + worldBonus + ach.achievementCoins,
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

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base: coinBreakdown.base,
      bonuses: coinBreakdown.bonuses,
      prize: 0,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: coinBreakdown.total + ach.achievementCoins,
      newlyUnlocked: ach.newlyUnlocked,
      starsAdded: starResult.starsAdded,
      starsBefore: prevRec.stars,
      starsAfter: starResult.next.stars,
      starsTarget: champ.starsToUnlockNext,
      antiFarmCapped: starResult.antiFarmCapped,
      unlockedChampionshipName,
    };
  },

  recordChallengeOutcome: ({ level, won, ballsPocketedByUser, maxStreakInMatch }) => {
    const state = get();
    const reward = won ? challengeRewardCoins(level) : 0;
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

    const ach = evaluateAndClaimAchievements(draft);
    draft.unlockedAchievements = ach.unlocked;

    saveToStorage(draft);
    set({ ...draft, ...readWalletMirror() });

    return {
      base: reward,
      bonuses: 0,
      prize: 0,
      fee: 0,
      floorTopUp: 0,
      achievementCoins: ach.achievementCoins,
      coinsAwarded: reward + ach.achievementCoins,
      newlyUnlocked: ach.newlyUnlocked,
      nextLevel,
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
    const state = get();
    const next = { ...extractNonWallet(state), debugEconomy: !state.debugEconomy };
    saveToStorage(next);
    set(next);
  },

  isDevAllUnlocked: () => get().devUnlockBackup !== null,

  unlockAllDev: () => {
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
      ownedTableIds: TABLE_SKINS.map((t) => t.id),
      ownedBallSetIds: BALL_SET_SKINS.map((b) => b.id),
      tours: fullTours,
      championships: fullChamps,
      devUnlockBackup: state.devUnlockBackup ?? backup,
    };
    saveToStorage(next);
    set(next);
  },

  lockAllDev: () => {
    const state = get();
    if (!state.devUnlockBackup) return;
    const b = state.devUnlockBackup;
    const next: NonWalletPersistedData = {
      ...extractNonWallet(state),
      ownedCueIds: Array.from(new Set([...b.ownedCueIds, ...getDefaultNonWalletData().ownedCueIds])),
      ownedTableIds: Array.from(
        new Set([...b.ownedTableIds, ...getDefaultNonWalletData().ownedTableIds])
      ),
      ownedBallSetIds: Array.from(
        new Set([...b.ownedBallSetIds, ...getDefaultNonWalletData().ownedBallSetIds])
      ),
      equippedCueId: b.equippedCueId,
      equippedTableId: b.equippedTableId,
      equippedBallSetId: b.equippedBallSetId,
      tours: b.tours,
      championships: normalizeChampionshipProgress(b.championships),
      challengeProgress: b.challengeProgress,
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
