import assert from 'node:assert/strict';
import { createBall } from '../core/rack';
import type { Ball } from '../core/types';
import { TABLE_SKINS } from '../data/skins';
import { getPoolMode } from './index';
import {
  advanceBracketAfterUserMatch,
  computeTournamentAimErrorRad,
  computeTournamentBotShotAsync,
  createTournamentBracket,
  getRoundGameType,
  getRoundLabel,
  getTournamentById,
  getUserCurrentMatch,
  getUserCurrentOpponent,
  resolveBotVsBotMatch,
  TOURNAMENTS,
} from './tournaments';

// ============================================================================
// 1. TOURNAMENT CATALOGUE, TABLES, FORMATS & TWISTS
// ============================================================================

assert.equal(TOURNAMENTS.length, 6, 'Expected 6 tournaments');

const expectedTournaments = [
  {
    id: 'rio_carnival',
    name: 'Rio Carnival',
    players: 4,
    entryFee: 300,
    winnerPrize: 1000,
    format: 'eightBall',
    shotClock: 30,
  },
  {
    id: 'amsterdam_night',
    name: 'Amsterdam Night Lounge',
    players: 8,
    entryFee: 800,
    winnerPrize: 2500,
    format: 'nineBall',
    shotClock: 35,
  },
  {
    id: 'barcelona_palace',
    name: 'Barcelona Palace',
    players: 8,
    entryFee: 3000,
    winnerPrize: 10000,
    format: 'eightBall',
    shotClock: 20,
  },
  {
    id: 'tokyo_neon',
    name: 'Tokyo Neon Arena',
    players: 16,
    entryFee: 9000,
    winnerPrize: 30000,
    format: 'nineBall',
    shotClock: 35,
  },
  {
    id: 'singapore_dragon',
    name: 'Singapore Dragon',
    players: 16,
    entryFee: 18000,
    winnerPrize: 60000,
    format: 'eightBall',
    shotClock: 20,
  },
  {
    id: 'monte_carlo_royale',
    name: 'Monte Carlo Royale',
    players: 32,
    entryFee: 30000,
    winnerPrize: 100000,
    format: 'alternating',
    shotClock: 15,
  },
] as const;

const seenTableIds = new Set<string>();
const seenTrophyMotifs = new Set<string>();
for (let i = 0; i < expectedTournaments.length; i++) {
  const exp = expectedTournaments[i];
  const actual = TOURNAMENTS[i];
  assert.equal(actual.id, exp.id);
  assert.equal(actual.name, exp.name);
  assert.equal(actual.playerCount, exp.players);
  assert.equal(actual.entryFee, exp.entryFee);
  assert.equal(actual.winnerPrize, exp.winnerPrize);
  assert.equal(actual.gameFormat, exp.format);
  assert.equal(actual.twist.shotTimeLimitSec, exp.shotClock);
  assert.ok(actual.theme.arenaBackground.length > 0);
  assert.ok(actual.theme.trophyName.length > 0);
  assert.ok(!seenTableIds.has(actual.theme.tableSkin.id), 'Each tournament must have a unique tableSkin');
  seenTableIds.add(actual.theme.tableSkin.id);
  assert.ok(
    !seenTrophyMotifs.has(actual.theme.trophyPalette.motif),
    'Each tournament must have a unique trophy motif'
  );
  seenTrophyMotifs.add(actual.theme.trophyPalette.motif);
  assert.ok(
    !TABLE_SKINS.some((s) => s.id === actual.theme.tableSkin.id),
    'Tournament table skins stay cleanly separate from shop TABLE_SKINS'
  );
}

// Specific twist checks
assert.ok(TOURNAMENTS[1].twist.guideMultiplier < 1, 'Amsterdam has shorter aim guide');
assert.equal(TOURNAMENTS[3].twist.hideCueBallPathGuide, true, 'Tokyo hides cue-ball path guide');
assert.equal(TOURNAMENTS[4].twist.guideDisabled, true, 'Singapore disables aim guide');
assert.equal(TOURNAMENTS[5].twist.guideDisabled, true, 'Monte Carlo disables aim guide');
assert.equal(TOURNAMENTS[5].twist.finalRaceTo, 2, 'Monte Carlo Final is Best of 3 (raceTo=2)');

// Monte Carlo alternates 8-ball and 9-ball per round
const monaco = TOURNAMENTS[5];
assert.equal(getRoundGameType(monaco, 0), 'eightBall');
assert.equal(getRoundGameType(monaco, 1), 'nineBall');
assert.equal(getRoundGameType(monaco, 2), 'eightBall');
assert.equal(getRoundGameType(monaco, 3), 'nineBall');
assert.equal(getRoundGameType(monaco, 4), 'eightBall');
assert.equal(getRoundLabel(5, 0), 'Round of 32');
assert.equal(getRoundLabel(5, 4), 'Final');

// ============================================================================
// 2. SINGLE-ELIMINATION BRACKET & BOT-VS-BOT FAVORABILITY
// ============================================================================

for (const tourn of TOURNAMENTS) {
  let br = createTournamentBracket(tourn, () => 0.5);
  assert.equal(br.entrants.length, tourn.playerCount);
  assert.equal(br.totalRounds, Math.log2(tourn.playerCount));
  assert.equal(br.rounds[0].length, tourn.playerCount / 2);

  // Check Monte Carlo Final is Best of 3
  const finalMatch = br.rounds[br.totalRounds - 1][0];
  assert.equal(finalMatch.raceTo, tourn.twist.finalRaceTo);

  // Play user all the way to champion
  for (let r = 0; r < br.totalRounds; r++) {
    const match = getUserCurrentMatch(br);
    const opp = getUserCurrentOpponent(br);
    assert.ok(match && opp, `Missing user match/opponent in ${tourn.name} round ${r}`);
    br = advanceBracketAfterUserMatch(br, tourn, true, undefined, () => 0.45);
  }
  assert.equal(br.status, 'champion');
  assert.equal(br.rounds[br.totalRounds - 1][0].winnerId, 'user');
}

// Elimination finishes remaining bot rounds cleanly
{
  const barca = getTournamentById('barcelona_palace')!;
  let br = createTournamentBracket(barca, () => 0.35);
  br = advanceBracketAfterUserMatch(br, barca, false, '0–1', () => 0.5);
  assert.equal(br.status, 'eliminated');
  for (const round of br.rounds) {
    for (const m of round) {
      assert.equal(m.completed, true, 'All remaining bot matches must complete after elimination');
      assert.ok(m.winnerId && m.winnerId !== 'user');
    }
  }
}

// Bot-vs-bot bias favors higher rating
{
  const strong = {
    id: 'b1',
    name: 'Strong Bot',
    isUser: false,
    seed: 1,
    rating: 96,
    style: 'position' as const,
    country: 'JP',
  };
  const weak = {
    id: 'b2',
    name: 'Weak Bot',
    isUser: false,
    seed: 16,
    rating: 65,
    style: 'attacker' as const,
    country: 'BR',
  };
  let strongWins = 0;
  for (let i = 0; i < 400; i++) {
    const r = resolveBotVsBotMatch(strong, weak, 'eightBall', 1, () => ((i + 0.5) / 400));
    if (r.winner.id === 'b1') strongWins++;
  }
  assert.ok(strongWins > 340, `Expected strong bot to dominate (${strongWins}/400)`);
}

// ============================================================================
// 3. DEDICATED ASYNC TOURNAMENT AI
// ============================================================================

async function runTournamentAITests() {
  const errEasy = computeTournamentAimErrorRad(1, 0, 2, 70);
  const errFinal = computeTournamentAimErrorRad(6, 4, 5, 98);
  assert.ok(errEasy <= 0.0042 && errEasy >= 0.003, `Unexpected T1R1 aim error: ${errEasy}`);
  assert.ok(errFinal >= 0.0003 && errFinal <= 0.0005, `Unexpected T6 Final aim error: ${errFinal}`);
  assert.ok(errEasy > errFinal, 'Aim error must shrink dramatically from T1 to T6 Final');

  // Straight pot test in 8-ball async
  const cleanLayout: Ball[] = [
    createBall(0, 260, 250, 'cue'),
    createBall(1, 450, 250, 'solid'),
    createBall(8, 700, 180, 'eight'),
  ];
  const res = await computeTournamentBotShotAsync({
    balls: cleanLayout,
    gameType: 'eightBall',
    botGroup: 'solid',
    tournamentIndex: 4,
    roundIndex: 2,
    totalRounds: 4,
    botStyle: 'position',
    botRating: 88,
    isBreak: false,
    frameBudgetMs: 0,
  });
  assert.ok(Number.isFinite(res.shot.angle));
  assert.ok(res.shot.power > 0.1 && res.shot.power <= 1.0);

  // Break test in 8-ball async
  const breakRack = getPoolMode('eightBall').createQuickPlayRack();
  const breakRes = await computeTournamentBotShotAsync({
    balls: breakRack,
    gameType: 'eightBall',
    botGroup: null,
    tournamentIndex: 6,
    roundIndex: 4,
    totalRounds: 5,
    botStyle: 'attacker',
    botRating: 95,
    isBreak: true,
    frameBudgetMs: 0,
  });
  assert.equal(breakRes.selectedKind, 'break');
  assert.ok(breakRes.shot.power >= 0.85);
}

// ============================================================================
// 4. STORE INTEGRATION: UNLOCKS, ENTRY FEE, NO DOUBLE PAY, TROPHIES, FORFEIT
// ============================================================================

async function runTournamentStoreTests() {
  if (typeof globalThis.localStorage === 'undefined') {
    const storeMap = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      get length() {
        return storeMap.size;
      },
      clear: () => storeMap.clear(),
      getItem: (k: string) => storeMap.get(k) ?? null,
      key: (idx: number) => Array.from(storeMap.keys())[idx] ?? null,
      removeItem: (k: string) => {
        storeMap.delete(k);
      },
      setItem: (k: string, v: string) => {
        storeMap.set(k, v);
      },
    };
  }

  const { useProgressionStore } = await import('../store/useProgressionStore');
  const { wallet } = await import('../economy/wallet');

  useProgressionStore.getState().resetSave();

  // Only Rio Carnival starts unlocked
  let ps = useProgressionStore.getState();
  assert.equal(ps.isTournamentUnlocked('rio_carnival'), true);
  assert.equal(ps.isTournamentUnlocked('amsterdam_night'), false);

  // Drain coins below 300 -> entry blocked cleanly
  if (ps.coins > 100) {
    wallet.debit(ps.coins - 100, 'Test drain', 'spend');
    ps.refreshWallet();
  }
  const failEnter = useProgressionStore.getState().enterTournament('rio_carnival');
  assert.equal(failEnter.ok, false);
  assert.equal(useProgressionStore.getState().tournaments.activeBracket, null);

  // Top up coins -> enter Rio Carnival (4 players -> 2 rounds: Semi + Final)
  wallet.credit(1000, 'Test grant', 'earn');
  ps.refreshWallet();
  const coinsBefore = useProgressionStore.getState().coins;

  const enterOk = useProgressionStore.getState().enterTournament('rio_carnival');
  assert.equal(enterOk.ok, true);
  assert.equal(useProgressionStore.getState().coins, coinsBefore - 300);
  assert.equal(useProgressionStore.getState().tournaments.activeBracket?.tournamentId, 'rio_carnival');

  // Cannot double-enter while active bracket exists
  const secondEnter = useProgressionStore.getState().enterTournament('rio_carnival');
  assert.equal(secondEnter.ok, false);

  // Win Round 1 (Semifinal)
  const r1 = useProgressionStore.getState().recordTournamentMatchOutcome({
    won: true,
    ballsPocketedByUser: 6,
    maxStreakInMatch: 4,
    cleanClearance: true,
    breakAndRun: false,
  });
  assert.equal(r1.wonCupNow, false);
  assert.equal(r1.bracketStatus, 'active');
  assert.equal(r1.roundIndexAfter, 1);

  // Win Round 2 (Final) -> Champion + Prize paid + Trophy + Amsterdam unlocked
  const coinsBeforeFinal = useProgressionStore.getState().coins;
  const r2 = useProgressionStore.getState().recordTournamentMatchOutcome({
    won: true,
    ballsPocketedByUser: 7,
    maxStreakInMatch: 5,
    cleanClearance: true,
    breakAndRun: false,
  });
  assert.equal(r2.wonCupNow, true);
  assert.equal(r2.prize, 1000);
  assert.equal(r2.newlyUnlockedTournamentName, 'Amsterdam Night Lounge');
  assert.ok(r2.newlyEarnedTrophy?.trophyName === 'Copacabana Sun Cup');
  assert.ok(useProgressionStore.getState().coins >= coinsBeforeFinal + 1000);
  assert.equal(useProgressionStore.getState().isTournamentUnlocked('amsterdam_night'), true);
  assert.equal(useProgressionStore.getState().tournaments.trophies.length, 1);

  // Duplicate outcome call on already-champion bracket must NOT pay again
  const coinsAfterCup = useProgressionStore.getState().coins;
  const dup = useProgressionStore.getState().recordTournamentMatchOutcome({
    won: true,
    ballsPocketedByUser: 7,
    maxStreakInMatch: 5,
    cleanClearance: true,
    breakAndRun: false,
  });
  assert.equal(dup.prize, 0);
  assert.equal(dup.coinsAwarded, 0);
  assert.equal(useProgressionStore.getState().coins, coinsAfterCup);

  // Dismiss finished bracket & test forfeit on Amsterdam (fee 800 forfeited)
  useProgressionStore.getState().dismissFinishedTournamentBracket();
  assert.equal(useProgressionStore.getState().tournaments.activeBracket, null);

  const coinsPreAmst = useProgressionStore.getState().coins;
  const enterAmst = useProgressionStore.getState().enterTournament('amsterdam_night');
  assert.equal(enterAmst.ok, true);
  assert.equal(useProgressionStore.getState().coins, coinsPreAmst - 800);

  const forfeited = useProgressionStore.getState().forfeitActiveTournamentMatch();
  assert.equal(forfeited, true);
  assert.equal(useProgressionStore.getState().tournaments.activeBracket?.status, 'eliminated');
  assert.equal(useProgressionStore.getState().coins, coinsPreAmst - 800);
}

Promise.all([runTournamentAITests(), runTournamentStoreTests()]).then(() => {
  console.log('All Tournaments data, bracket, async AI & progression store tests passed!');
});
