import { ECONOMY_CONFIG } from './config';
import { dailyLoginReward, entryFee } from './formulas';

export const WALLET_STORAGE_KEY = 'royal_oak_wallet_v1';
const LEGACY_SAVE_KEY = 'royal_oak_pool_save_v1';
export const WALLET_VERSION = 1;
export const MAX_TRANSACTION_LOG = 200;

export type WalletTransactionType = 'earn' | 'spend' | 'fee' | 'prize' | 'floor';
export type WalletTourId = 'eightBall' | 'nineBall';

export interface WalletTransaction {
  id: string;
  type: WalletTransactionType;
  amount: number; // positive for credit, negative for debit
  reason: string;
  timestamp: number;
}

export interface WalletState {
  version: number;
  coins: number;
  transactions: WalletTransaction[];
  lastDailyClaimDate: string | null;
  dailyStreak: number;
  lastFloorTopUpDate: string | null;
  practiceDate: string | null;
  practiceCountToday: number;
  claimedAchievementIds: string[];
  claimedFirstClearStageIds: string[];
  claimedWorldBonusIds: Array<number | string>;
  lastFreeSpinDate: string | null;
}

function normalizeLegacyStageId(stageId: string): string {
  const m = /^w(\d+)_s(\d+)$/.exec(stageId);
  if (!m) return stageId;
  const world = Number(m[1]);
  const stage = Number(m[2]);
  if (world >= 1 && stage >= 1 && stage <= 10) {
    return String((world - 1) * 10 + stage);
  }
  return stageId;
}

function makeTourStageKey(tourId: WalletTourId, stageId: string): string {
  if (stageId.startsWith('eightBall:') || stageId.startsWith('nineBall:')) {
    return stageId;
  }
  const norm = normalizeLegacyStageId(stageId);
  return `${tourId}:${norm}`;
}

function normalizeFirstClearKey(rawKey: string): string {
  if (rawKey.startsWith('eightBall:') || rawKey.startsWith('nineBall:')) {
    return rawKey;
  }
  return `eightBall:${normalizeLegacyStageId(rawKey)}`;
}

function makeTourWorldKey(tourId: WalletTourId, world: number): string {
  return `${tourId}:${world}`;
}

function normalizeWorldBonusEntry(entry: number | string): string | null {
  if (typeof entry === 'number' && Number.isFinite(entry)) {
    return `eightBall:${entry}`;
  }
  if (typeof entry === 'string' && entry.length > 0) {
    if (entry.startsWith('eightBall:') || entry.startsWith('nineBall:')) {
      return entry;
    }
    return `eightBall:${entry}`;
  }
  return null;
}

export function getLocalDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousLocalDayKey(date: Date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getLocalDayKey(prev);
}

function createDefaultWallet(initialCoins: number = ECONOMY_CONFIG.startingCoins): WalletState {
  return {
    version: WALLET_VERSION,
    coins: Math.max(0, Math.round(initialCoins)),
    transactions: [],
    lastDailyClaimDate: null,
    dailyStreak: 0,
    lastFloorTopUpDate: null,
    practiceDate: null,
    practiceCountToday: 0,
    claimedAchievementIds: [],
    claimedFirstClearStageIds: [],
    claimedWorldBonusIds: [],
    lastFreeSpinDate: null,
  };
}

interface LegacySaveShape {
  coins?: number;
  lastDailyClaimDate?: string | null;
  dailyStreak?: number;
  unlockedAchievements?: string[];
  careerProgress?: Record<string, { completed?: boolean; stars?: number }>;
}

function migrateFromLegacySave(): WalletState | null {
  if (typeof window === 'undefined') return null;
  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_SAVE_KEY);
    if (!legacyRaw) return null;
    const parsed = JSON.parse(legacyRaw) as LegacySaveShape;
    const coins =
      typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
        ? Math.max(0, Math.round(parsed.coins))
        : ECONOMY_CONFIG.startingCoins;

    const claimedFirstClearStageIds = Array.from(
      new Set(
        Object.entries(parsed.careerProgress ?? {})
          .filter(([, rec]) => Boolean(rec?.completed))
          .map(([stageId]) => normalizeFirstClearKey(stageId))
      )
    );

    const state: WalletState = {
      ...createDefaultWallet(coins),
      lastDailyClaimDate: parsed.lastDailyClaimDate ?? null,
      dailyStreak:
        typeof parsed.dailyStreak === 'number' && parsed.dailyStreak >= 0
          ? parsed.dailyStreak
          : 0,
      claimedAchievementIds: Array.isArray(parsed.unlockedAchievements)
        ? [...parsed.unlockedAchievements]
        : [],
      claimedFirstClearStageIds,
      transactions: [
        {
          id: `mig_${Date.now()}`,
          type: 'earn',
          amount: coins,
          reason: 'Migrated coin balance',
          timestamp: Date.now(),
        },
      ],
    };
    return state;
  } catch {
    return null;
  }
}

export function loadWalletState(): WalletState {
  if (typeof window === 'undefined') return createDefaultWallet();
  try {
    const raw = window.localStorage.getItem(WALLET_STORAGE_KEY);
    if (!raw) {
      const migrated = migrateFromLegacySave();
      const initial = migrated ?? createDefaultWallet();
      saveWalletState(initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<WalletState>;
    const defaults = createDefaultWallet();
    const coins =
      typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
        ? Math.max(0, Math.round(parsed.coins))
        : defaults.coins;

    const transactions = Array.isArray(parsed.transactions)
      ? parsed.transactions
          .filter(
            (t): t is WalletTransaction =>
              Boolean(t) &&
              typeof t.amount === 'number' &&
              typeof t.reason === 'string' &&
              typeof t.timestamp === 'number'
          )
          .slice(-MAX_TRANSACTION_LOG)
      : [];

    const normalizedFirstClears = Array.isArray(parsed.claimedFirstClearStageIds)
      ? Array.from(new Set(parsed.claimedFirstClearStageIds.map((id) => normalizeFirstClearKey(id))))
      : [];

    const normalizedWorldBonuses = Array.isArray(parsed.claimedWorldBonusIds)
      ? Array.from(
          new Set(
            parsed.claimedWorldBonusIds
              .map((w) => normalizeWorldBonusEntry(w))
              .filter((w): w is string => w !== null)
          )
        )
      : [];

    return {
      version: WALLET_VERSION,
      coins,
      transactions,
      lastDailyClaimDate: parsed.lastDailyClaimDate ?? null,
      dailyStreak:
        typeof parsed.dailyStreak === 'number' && parsed.dailyStreak >= 0
          ? parsed.dailyStreak
          : 0,
      lastFloorTopUpDate: parsed.lastFloorTopUpDate ?? null,
      practiceDate: parsed.practiceDate ?? null,
      practiceCountToday:
        typeof parsed.practiceCountToday === 'number' && parsed.practiceCountToday >= 0
          ? parsed.practiceCountToday
          : 0,
      claimedAchievementIds: Array.isArray(parsed.claimedAchievementIds)
        ? Array.from(new Set(parsed.claimedAchievementIds))
        : [],
      claimedFirstClearStageIds: normalizedFirstClears,
      claimedWorldBonusIds: normalizedWorldBonuses,
      lastFreeSpinDate: typeof parsed.lastFreeSpinDate === 'string' ? parsed.lastFreeSpinDate : null,
    };
  } catch {
    return createDefaultWallet();
  }
}

export function saveWalletState(state: WalletState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

function appendTx(
  transactions: WalletTransaction[],
  type: WalletTransactionType,
  signedAmount: number,
  reason: string,
  timestamp: number
): WalletTransaction[] {
  const entry: WalletTransaction = {
    id: `${timestamp}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    amount: signedAmount,
    reason,
    timestamp,
  };
  return [...transactions, entry].slice(-MAX_TRANSACTION_LOG);
}

class WalletManager {
  private state: WalletState;

  constructor() {
    this.state = loadWalletState();
  }

  getState(): WalletState {
    return this.state;
  }

  getBalance(): number {
    return this.state.coins;
  }

  getTransactions(): WalletTransaction[] {
    return [...this.state.transactions].reverse();
  }

  private commit(next: WalletState): void {
    this.state = {
      ...next,
      version: WALLET_VERSION,
      coins: Math.max(0, Math.round(next.coins)),
      transactions: next.transactions.slice(-MAX_TRANSACTION_LOG),
    };
    saveWalletState(this.state);
  }

  credit(
    amount: number,
    reason: string,
    type: Exclude<WalletTransactionType, 'spend' | 'fee'> = 'earn',
    now: Date = new Date()
  ): number {
    const clean = Math.round(amount);
    if (clean <= 0 || !Number.isFinite(clean)) return 0;

    this.commit({
      ...this.state,
      coins: this.state.coins + clean,
      transactions: appendTx(this.state.transactions, type, clean, reason, now.getTime()),
    });
    return clean;
  }

  debit(
    amount: number,
    reason: string,
    type: Extract<WalletTransactionType, 'spend' | 'fee'> = 'spend',
    now: Date = new Date()
  ): boolean {
    const clean = Math.round(amount);
    if (clean <= 0 || !Number.isFinite(clean)) return false;
    if (this.state.coins < clean) return false;

    this.commit({
      ...this.state,
      coins: this.state.coins - clean,
      transactions: appendTx(this.state.transactions, type, -clean, reason, now.getTime()),
    });
    return true;
  }

  canClaimDaily(now: Date = new Date()): boolean {
    return this.state.lastDailyClaimDate !== getLocalDayKey(now);
  }

  claimDaily(now: Date = new Date()): { coins: number; streak: number } | null {
    const today = getLocalDayKey(now);
    if (this.state.lastDailyClaimDate === today) return null;

    const consecutive = this.state.lastDailyClaimDate === getPreviousLocalDayKey(now);
    const nextStreak = consecutive ? this.state.dailyStreak + 1 : 1;
    const reward = dailyLoginReward(nextStreak);

    this.commit({
      ...this.state,
      coins: this.state.coins + reward,
      lastDailyClaimDate: today,
      dailyStreak: nextStreak,
      transactions: appendTx(
        this.state.transactions,
        'earn',
        reward,
        `Daily login · Day ${((nextStreak - 1) % ECONOMY_CONFIG.dailyLogin.length) + 1}`,
        now.getTime()
      ),
    });
    return { coins: reward, streak: nextStreak };
  }

  canClaimFreeSpin(now: Date = new Date()): boolean {
    return this.state.lastFreeSpinDate !== getLocalDayKey(now);
  }

  claimFreeSpin(now: Date = new Date()): boolean {
    const today = getLocalDayKey(now);
    if (this.state.lastFreeSpinDate === today) return false;
    this.commit({
      ...this.state,
      lastFreeSpinDate: today,
    });
    return true;
  }

  hasClaimedAchievement(id: string): boolean {
    return this.state.claimedAchievementIds.includes(id);
  }

  claimAchievement(id: string, reward: number, title: string, now: Date = new Date()): number {
    if (this.state.claimedAchievementIds.includes(id)) return 0;
    const clean = Math.max(0, Math.round(reward));
    const nextClaimed = [...this.state.claimedAchievementIds, id];
    const txs =
      clean > 0
        ? appendTx(this.state.transactions, 'earn', clean, `Achievement · ${title}`, now.getTime())
        : this.state.transactions;

    this.commit({
      ...this.state,
      coins: this.state.coins + clean,
      claimedAchievementIds: nextClaimed,
      transactions: txs,
    });
    return clean;
  }

  hasClaimedFirstClear(stageId: string, tourId: WalletTourId = 'eightBall'): boolean {
    const key = makeTourStageKey(tourId, stageId);
    return this.state.claimedFirstClearStageIds.includes(key);
  }

  markFirstClearClaimed(stageId: string, tourId: WalletTourId = 'eightBall'): void {
    const key = makeTourStageKey(tourId, stageId);
    if (this.state.claimedFirstClearStageIds.includes(key)) return;
    this.commit({
      ...this.state,
      claimedFirstClearStageIds: [...this.state.claimedFirstClearStageIds, key],
    });
  }

  hasClaimedWorldBonus(world: number, tourId: WalletTourId = 'eightBall'): boolean {
    const key = makeTourWorldKey(tourId, world);
    return this.state.claimedWorldBonusIds.some((entry) => normalizeWorldBonusEntry(entry) === key);
  }

  claimWorldBonus(
    world: number,
    bonus: number,
    worldName: string,
    tourId: WalletTourId = 'eightBall',
    now: Date = new Date()
  ): number {
    if (this.hasClaimedWorldBonus(world, tourId)) return 0;
    const key = makeTourWorldKey(tourId, world);
    const clean = Math.max(0, Math.round(bonus));
    const tourLabel = tourId === 'nineBall' ? '9-Ball' : '8-Ball';
    const txs =
      clean > 0
        ? appendTx(
            this.state.transactions,
            'earn',
            clean,
            `${tourLabel} W${world} clear bonus · ${worldName}`,
            now.getTime()
          )
        : this.state.transactions;
    this.commit({
      ...this.state,
      coins: this.state.coins + clean,
      claimedWorldBonusIds: [...this.state.claimedWorldBonusIds, key],
      transactions: txs,
    });
    return clean;
  }

  applyFloorProtectionAfterLoss(now: Date = new Date()): number {
    const today = getLocalDayKey(now);
    const floor = entryFee('easy');
    if (this.state.coins >= floor) return 0;
    if (this.state.lastFloorTopUpDate === today) return 0;

    const topUp = floor - this.state.coins;
    this.commit({
      ...this.state,
      coins: floor,
      lastFloorTopUpDate: today,
      transactions: appendTx(
        this.state.transactions,
        'floor',
        topUp,
        'Daily bankroll floor protection',
        now.getTime()
      ),
    });
    return topUp;
  }

  getPracticeRemainingToday(now: Date = new Date()): number {
    const today = getLocalDayKey(now);
    const used = this.state.practiceDate === today ? this.state.practiceCountToday : 0;
    return Math.max(0, ECONOMY_CONFIG.practiceDailyCap - used);
  }

  claimPracticeReward(now: Date = new Date()): { awarded: number; remainingToday: number } {
    const today = getLocalDayKey(now);
    const currentUsed = this.state.practiceDate === today ? this.state.practiceCountToday : 0;
    if (currentUsed >= ECONOMY_CONFIG.practiceDailyCap) {
      return { awarded: 0, remainingToday: 0 };
    }

    const awarded = ECONOMY_CONFIG.practiceReward;
    const nextUsed = currentUsed + 1;
    this.commit({
      ...this.state,
      coins: this.state.coins + awarded,
      practiceDate: today,
      practiceCountToday: nextUsed,
      transactions: appendTx(
        this.state.transactions,
        'earn',
        awarded,
        `Practice rack (${nextUsed}/${ECONOMY_CONFIG.practiceDailyCap})`,
        now.getTime()
      ),
    });

    return {
      awarded,
      remainingToday: Math.max(0, ECONOMY_CONFIG.practiceDailyCap - nextUsed),
    };
  }

  reset(now: Date = new Date()): WalletState {
    const fresh = createDefaultWallet(ECONOMY_CONFIG.startingCoins);
    fresh.transactions = appendTx(
      [],
      'earn',
      ECONOMY_CONFIG.startingCoins,
      'Starting bankroll',
      now.getTime()
    );
    this.commit(fresh);
    return this.state;
  }
}

export const wallet = new WalletManager();
