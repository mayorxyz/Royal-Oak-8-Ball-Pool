import assert from 'node:assert/strict';
import { BALL_RADIUS } from '../core/constants';
import { createBall } from '../core/rack';
import type { Ball, ShotTelemetry } from '../core/types';
import { TABLE_SKINS } from '../data/skins';
import {
  applyChampionshipOutcomeToRecord,
  computeChampionshipCoins,
  computeChampionshipDifficulty,
  computeChampionshipStars,
  createInitialChampionshipProgress,
  getChampionships,
  mapDifficultyToAIProfile,
  starsToUnlockNext,
} from './championships';
import {
  challengeRewardCoins,
  createChallengeInitialRuntime,
  evaluateChallengeShot,
  generateChallenge,
  getUnlockedChallengeTypes,
  validateChallengeLayout,
} from './challenges';
import { type ChallengeType, MODES_CONFIG } from './modesConfig';
import {
  getDailySpinWheel,
  getUpcomingSpinPreview,
  pickWeightedSpinSlice,
} from '../economy/luckySpin';
import {
  computeEventMatchReward,
  getEffectiveEventBotName,
  getEffectiveEventTier,
  getLiveEvents,
} from './events';
import {
  buildClubRosterWithPlayer,
  CLUB_CHEST_TIERS,
  getDailyClubBounties,
  PRESET_CLUBS,
} from './clubs';

function makeTelemetry(overrides: Partial<ShotTelemetry> = {}): ShotTelemetry {
  return {
    firstContactBallId: 1,
    pocketedBallIds: [],
    pocketedBallPockets: {},
    cueScratched: false,
    railHitAfterContact: true,
    cushionHitsTotal: 1,
    ballOffTable: false,
    events: [],
    ...overrides,
  };
}

// ============================================================================
// 1. CHAMPIONSHIP GENERATION & ORDERING
// ============================================================================

const champs = getChampionships();
assert.equal(
  champs.length,
  TABLE_SKINS.length,
  'Championships count should match TABLE_SKINS length automatically'
);

assert.equal(champs[0].name, 'Steel Ball Championship');
assert.equal(champs[0].tableSkinId, 'table_steel_ball');

const expectedPairs: Array<[string, string]> = [
  ['Steel Ball Championship', 'table_steel_ball'],
  ['Bronze Open', 'table_bronze_open'],
  ['Silver Classic', 'table_silver_classic'],
  ['Gold Masters', 'table_gold_masters'],
  ['Platinum Circuit', 'table_platinum_circuit'],
  ['Obsidian Invitational', 'table_obsidian_invitational'],
  ['Emerald Cup', 'table_emerald_cup'],
  ['Crimson Crown', 'table_crimson_crown'],
  ['Arctic Trophy', 'table_arctic_trophy'],
  ['Shadow Slate Masters', 'table_shadow_slate'],
];

for (const [champName, tableId] of expectedPairs) {
  const found = champs.find((c) => c.name === champName);
  assert.ok(found, `Missing championship "${champName}"`);
  assert.equal(found.tableSkinId, tableId, `Expected "${champName}" to use "${tableId}"`);
}

for (const ch of champs) {
  assert.ok(ch.tableSkin.feltPattern, `Expected "${ch.tableSkinId}" to have feltPattern`);
  assert.ok(ch.tableSkin.railCarving, `Expected "${ch.tableSkinId}" to have railCarving`);
}

for (const [worldTableId, expectedName] of [
  ['world_table_1', 'Rookie Hall'],
  ['world_table_6', 'Desert Cantina'],
  ['world_table_10', 'Grand Championship'],
  ['nine_world_table_1', 'Lakeside Club'],
  ['nine_world_table_6', 'Cobalt Arcade'],
  ['nine_world_table_7', 'Alpine Hall'],
  ['nine_world_table_8', 'Imperial Court'],
  ['nine_world_table_10', 'Nine Ball Masters'],
] as const) {
  const found = TABLE_SKINS.find((t) => t.id === worldTableId);
  assert.ok(found, `Expected tour table "${worldTableId}" to be included in TABLE_SKINS`);
  assert.equal(found.name, expectedName);
  assert.ok(found.feltPattern, `Expected "${worldTableId}" to have feltPattern`);
  assert.ok(found.railCarving, `Expected "${worldTableId}" to have railCarving`);
}

const rarityOrder = MODES_CONFIG.championships.rarityOrder;
for (let i = 1; i < champs.length; i++) {
  const prev = champs[i - 1];
  const curr = champs[i];
  const prevR = rarityOrder[prev.tableSkin.rarity];
  const currR = rarityOrder[curr.tableSkin.rarity];
  assert.ok(currR >= prevR, `Expected rarity order non-decreasing at index ${i}`);
  if (currR === prevR) {
    assert.ok(
      curr.tableSkin.tierRank >= prev.tableSkin.tierRank,
      `Expected tierRank non-decreasing within ${curr.tableSkin.rarity}`
    );
  }
  assert.equal(curr.tableSkinId, curr.tableSkin.id);
}

const initialProgress = createInitialChampionshipProgress();
assert.equal(initialProgress[champs[0].id].unlocked, true, 'Championship 1 must start unlocked');
for (let i = 1; i < champs.length; i++) {
  assert.equal(
    initialProgress[champs[i].id].unlocked,
    false,
    `Championship ${i + 1} must start locked`
  );
}

// ============================================================================
// 2. STARS TO UNLOCK NEXT THRESHOLDS
// ============================================================================

assert.equal(starsToUnlockNext(1), 60);
assert.equal(starsToUnlockNext(2), 80); // 60 * 1.35 = 81 -> 80
assert.equal(starsToUnlockNext(3), 110); // 60 * 1.35^2 = 109.35 -> 110
assert.equal(starsToUnlockNext(4), 150); // 60 * 1.35^3 = 147.6225 -> 150
for (let n = 1; n <= 12; n++) {
  assert.equal(starsToUnlockNext(n) % 5, 0, `Threshold for n=${n} must be multiple of 5`);
}

// ============================================================================
// 3. STAR CALCULATION & ANTI-FARMING
// ============================================================================

assert.equal(
  computeChampionshipStars({ won: false, playerFouls: 0, opponentRemainingBalls: 7 }),
  0,
  'Loss always yields 0 stars'
);
assert.equal(
  computeChampionshipStars({ won: true, playerFouls: 1, opponentRemainingBalls: 1 }),
  1,
  'Win with fouls and <3 opponent balls yields 1 base star'
);
assert.equal(
  computeChampionshipStars({ won: true, playerFouls: 1, opponentRemainingBalls: 5 }),
  2,
  'Win with fouls and >=3 opponent balls yields 2 stars (1 base + 1 opponent balls)'
);
assert.equal(
  computeChampionshipStars({ won: true, playerFouls: 0, opponentRemainingBalls: 2 }),
  2,
  'Win with 0 fouls and <3 opponent balls yields 2 stars'
);
assert.equal(
  computeChampionshipStars({ won: true, playerFouls: 0, opponentRemainingBalls: 3 }),
  3,
  'Win with 0 fouls and >=3 opponent balls yields 3 stars'
);

// Anti-farming: once stars >= starsToUnlockNext, starsAdded === 0, coins still awarded
const ch1 = champs[0];
const atCapRecord = {
  unlocked: true,
  stars: ch1.starsToUnlockNext,
  matchesPlayed: 25,
  wins: 22,
};
const antiFarmRes = applyChampionshipOutcomeToRecord(atCapRecord, ch1, 3, true);
assert.equal(antiFarmRes.starsAdded, 0);
assert.equal(antiFarmRes.antiFarmCapped, true);
assert.equal(antiFarmRes.next.stars, ch1.starsToUnlockNext);
assert.equal(antiFarmRes.next.matchesPlayed, 26);
assert.equal(antiFarmRes.next.wins, 23);

// Partial cap near threshold
const nearCapRecord = {
  unlocked: true,
  stars: ch1.starsToUnlockNext - 1,
  matchesPlayed: 20,
  wins: 18,
};
const partialCapRes = applyChampionshipOutcomeToRecord(nearCapRecord, ch1, 3, true);
assert.equal(partialCapRes.starsAdded, 1);
assert.equal(partialCapRes.reachedUnlockGoalNow, true);
assert.equal(partialCapRes.next.stars, ch1.starsToUnlockNext);

const coinWin = computeChampionshipCoins({
  championshipIndex: 1,
  difficulty: 0.1,
  won: true,
  ballsPocketedByUser: 7,
  cleanClearance: true,
  breakAndRun: false,
});
assert.ok(coinWin.total > 0, 'Replay coins must still be awarded');

// ============================================================================
// 4. 2-WAY DIFFICULTY & AI PROFILE MAPPING
// ============================================================================

assert.ok(Math.abs(computeChampionshipDifficulty(1, 0) - 0.1) < 1e-9);
assert.ok(Math.abs(computeChampionshipDifficulty(1, 10) - 0.22) < 1e-9);
assert.equal(computeChampionshipDifficulty(50, 0), 0.9, 'Base difficulty must cap at 0.9');
assert.equal(computeChampionshipDifficulty(50, 50), 0.98, 'Total difficulty must cap at 0.98');

const aiEasy = mapDifficultyToAIProfile(0);
const aiMid = mapDifficultyToAIProfile(0.5);
const aiMax = mapDifficultyToAIProfile(1);

assert.ok(Math.abs(aiEasy.aimErrorDeg - 4.0) < 1e-9);
assert.ok(Math.abs(aiMax.aimErrorDeg - 0.15) < 1e-9);
assert.ok(aiEasy.aimErrorDeg > aiMid.aimErrorDeg && aiMid.aimErrorDeg > aiMax.aimErrorDeg);
assert.ok(aiEasy.powerError > aiMid.powerError && aiMid.powerError > aiMax.powerError);
assert.ok(aiEasy.spinUse < aiMid.spinUse && aiMid.spinUse < aiMax.spinUse);
assert.ok(
  aiEasy.safetyPlayChance < aiMid.safetyPlayChance &&
    aiMid.safetyPlayChance < aiMax.safetyPlayChance
);
assert.ok(
  aiEasy.breakAndRunChance < aiMid.breakAndRunChance &&
    aiMid.breakAndRunChance < aiMax.breakAndRunChance
);
assert.ok(aiEasy.thinkTimeMinMs > aiMax.thinkTimeMinMs);
assert.ok(aiEasy.thinkTimeMaxMs > aiMax.thinkTimeMaxMs);

// ============================================================================
// 5. CHALLENGES: DETERMINISM, UNLOCKS, VALIDATOR (LEVELS 1..500), EVALUATION
// ============================================================================

// Determinism check
for (const lvl of [1, 3, 5, 8, 11, 14, 18, 22, 75, 250]) {
  const a = generateChallenge(lvl);
  const b = generateChallenge(lvl);
  assert.equal(a.type, b.type);
  assert.equal(a.seed, b.seed);
  assert.equal(a.balls.length, b.balls.length);
  for (let i = 0; i < a.balls.length; i++) {
    assert.equal(a.balls[i].id, b.balls[i].id);
    assert.equal(a.balls[i].x, b.balls[i].x);
    assert.equal(a.balls[i].y, b.balls[i].y);
  }
}

// Unlock gates check
assert.deepEqual(getUnlockedChallengeTypes(1), ['pocket_n_in_m']);
assert.equal(generateChallenge(3).type, 'bank_only');
assert.equal(generateChallenge(5).type, 'no_foul_clear');
assert.equal(generateChallenge(8).type, 'streak');
assert.equal(generateChallenge(11).type, 'position_play');
assert.equal(generateChallenge(14).type, 'spin_shot');
assert.equal(generateChallenge(18).type, 'avoid_forbidden');
assert.equal(generateChallenge(22).type, 'timed_rack');

const seenTypes = new Set<ChallengeType>();
for (let level = 1; level <= 500; level++) {
  const ch = generateChallenge(level);
  seenTypes.add(ch.type);
  const check = validateChallengeLayout(ch);
  assert.equal(
    check.valid,
    true,
    `Challenge level ${level} (${ch.type}) failed layout validation: ${check.reason}`
  );
  if (ch.allowedShots !== null) {
    assert.ok(
      ch.allowedShots >= ch.requiredPots,
      `Level ${level}: allowedShots < requiredPots`
    );
  }
  assert.ok(challengeRewardCoins(level) >= MODES_CONFIG.challenges.rewards.baseCoins);
}

assert.equal(seenTypes.size, 8, 'All 8 challenge types must appear across levels 1..500');

// Evaluation tests
// A) Bank-only rejects direct pot, accepts cushion-before-pocket pot
const bankCh = generateChallenge(3); // guaranteed bank_only
assert.equal(bankCh.type, 'bank_only');
const bankTargetId = bankCh.targetBallIds[0];

const directPotFail = evaluateChallengeShot({
  challenge: bankCh,
  runtime: createChallengeInitialRuntime(),
  balls: bankCh.balls,
  telemetry: makeTelemetry({
    firstContactBallId: bankTargetId,
    pocketedBallIds: [bankTargetId],
    pocketedBallPockets: { [bankTargetId]: 2 },
    events: [{ type: 'pocket', ballA: bankTargetId, pocketId: 2, speed: 300, x: 500, y: 20 }],
  }),
  spinX: 0,
  spinY: 0,
});
assert.equal(directPotFail.finished, true);
assert.equal(directPotFail.won, false);

const bankPotOk = evaluateChallengeShot({
  challenge: bankCh,
  runtime: createChallengeInitialRuntime(),
  balls: bankCh.balls,
  telemetry: makeTelemetry({
    firstContactBallId: bankTargetId,
    pocketedBallIds: [bankTargetId],
    pocketedBallPockets: { [bankTargetId]: 4 },
    events: [
      { type: 'cushion_hit', ballA: bankTargetId, speed: 240, x: 500, y: 12 },
      { type: 'pocket', ballA: bankTargetId, pocketId: 4, speed: 200, x: 500, y: 488 },
    ],
  }),
  spinX: 0,
  spinY: 0,
});
assert.equal(bankPotOk.won, true);

// B) Scratch fails challenge
const scratchRes = evaluateChallengeShot({
  challenge: generateChallenge(1),
  runtime: createChallengeInitialRuntime(),
  balls: generateChallenge(1).balls,
  telemetry: makeTelemetry({ cueScratched: true, pocketedBallIds: [0] }),
  spinX: 0,
  spinY: 0,
});
assert.equal(scratchRes.finished, true);
assert.equal(scratchRes.won, false);
assert.equal(scratchRes.foul, true);

// C) Avoid forbidden fails on hitting/pocketing forbidden ball
const avoidCh = generateChallenge(18);
assert.equal(avoidCh.type, 'avoid_forbidden');
const forbidId = avoidCh.forbiddenBallIds[0];
const avoidRes = evaluateChallengeShot({
  challenge: avoidCh,
  runtime: createChallengeInitialRuntime(),
  balls: avoidCh.balls,
  telemetry: makeTelemetry({ firstContactBallId: forbidId }),
  spinX: 0,
  spinY: 0,
});
assert.equal(avoidRes.finished, true);
assert.equal(avoidRes.won, false);
assert.equal(avoidRes.foul, true);

// D) Streak fails immediately on miss
const streakCh = generateChallenge(8);
assert.equal(streakCh.type, 'streak');
const streakMiss = evaluateChallengeShot({
  challenge: streakCh,
  runtime: createChallengeInitialRuntime(),
  balls: streakCh.balls,
  telemetry: makeTelemetry({ pocketedBallIds: [] }),
  spinX: 0,
  spinY: 0,
});
assert.equal(streakMiss.finished, true);
assert.equal(streakMiss.won, false);

// E) Spin shot enforces required spin
const spinCh = generateChallenge(14);
assert.equal(spinCh.type, 'spin_shot');
assert.ok(spinCh.spinRule);
const spinTid = spinCh.targetBallIds[0];
const noSpinRes = evaluateChallengeShot({
  challenge: spinCh,
  runtime: createChallengeInitialRuntime(),
  balls: spinCh.balls,
  telemetry: makeTelemetry({
    firstContactBallId: spinTid,
    pocketedBallIds: [spinTid],
  }),
  spinX: 0,
  spinY: 0,
});
assert.equal(noSpinRes.finished, true);
assert.equal(noSpinRes.won, false);

const matchingSpinX =
  spinCh.spinRule.kind === 'left'
    ? -0.9
    : spinCh.spinRule.kind === 'right'
      ? 0.9
      : 0;
const matchingSpinY =
  spinCh.spinRule.kind === 'follow'
    ? 0.9
    : spinCh.spinRule.kind === 'draw'
      ? -0.9
      : 0;
const goodSpinRes = evaluateChallengeShot({
  challenge: spinCh,
  runtime: createChallengeInitialRuntime(),
  balls: spinCh.balls,
  telemetry: makeTelemetry({
    firstContactBallId: spinTid,
    pocketedBallIds: [spinTid],
  }),
  spinX: matchingSpinX,
  spinY: matchingSpinY,
});
assert.equal(goodSpinRes.won, true);

// F) Position play checks cue ball in target zone when pot goal met
const posCh = generateChallenge(11);
assert.equal(posCh.type, 'position_play');
assert.ok(posCh.targetZone);
const posTid = posCh.targetBallIds[0];
const outsideBalls: Ball[] = [
  createBall(0, posCh.targetZone.x + posCh.targetZone.radius + BALL_RADIUS * 4, posCh.targetZone.y, 'cue'),
];
const posOutRes = evaluateChallengeShot({
  challenge: posCh,
  runtime: {
    ...createChallengeInitialRuntime(),
    targetPotsCount: posCh.requiredPots - 1,
  },
  balls: outsideBalls,
  telemetry: makeTelemetry({ firstContactBallId: posTid, pocketedBallIds: [posTid] }),
  spinX: 0,
  spinY: 0,
});
assert.equal(posOutRes.finished, true);
assert.equal(posOutRes.won, false);

const insideBalls: Ball[] = [
  createBall(0, posCh.targetZone.x, posCh.targetZone.y, 'cue'),
];
const posInRes = evaluateChallengeShot({
  challenge: posCh,
  runtime: {
    ...createChallengeInitialRuntime(),
    targetPotsCount: posCh.requiredPots - 1,
  },
  balls: insideBalls,
  telemetry: makeTelemetry({ firstContactBallId: posTid, pocketedBallIds: [posTid] }),
  spinX: 0,
  spinY: 0,
});
assert.equal(posInRes.finished, true);
assert.equal(posInRes.won, true);

// ============================================================================
// 6. LUCKY SPIN: DAILY ROTATING REWARDS & SELECTION
// ============================================================================

const seenSpinThemes = new Set<string>();
for (let offset = 0; offset < 7; offset++) {
  const d = new Date(2026, 6, 5 + offset); // Sun..Sat
  const wheel = getDailySpinWheel(d);
  seenSpinThemes.add(wheel.themeTitle);
  assert.equal(wheel.slices.length, 8, `Expected 8 slices on day offset ${offset}`);
  const picked = pickWeightedSpinSlice(wheel, () => 0.42);
  assert.ok(picked.index >= 0 && picked.index < 8);
  assert.ok(picked.slice.label.length > 0);
}
assert.equal(seenSpinThemes.size, 7, 'Each day of the week must have a distinct Lucky Spin theme');

const todaySpin = getDailySpinWheel(new Date(2026, 6, 6));
const tomorrowSpin = getUpcomingSpinPreview(new Date(2026, 6, 6));
assert.notEqual(todaySpin.dayKey, tomorrowSpin.dayKey);
assert.notEqual(todaySpin.themeTitle, tomorrowSpin.themeTitle);

// ============================================================================
// 7. EVENTS & CLUBS PURE HELPERS
// ============================================================================

const liveEvents = getLiveEvents(new Date(2026, 6, 6, 14, 0, 0));
assert.equal(liveEvents.length, 4);
for (const ev of liveEvents) {
  assert.equal(ev.milestones.length, 3, `Event ${ev.id} must have 3 milestones`);
  assert.ok(ev.trophyName.length > 0);
  const winR = computeEventMatchReward({
    event: ev,
    won: true,
    ballsPocketedByUser: 6,
    cleanClearance: true,
    breakAndRun: false,
    bracketRound: 1,
  });
  const lossR = computeEventMatchReward({
    event: ev,
    won: false,
    ballsPocketedByUser: 2,
    cleanClearance: false,
    breakAndRun: false,
    bracketRound: 1,
  });
  assert.ok(winR.totalCoins > lossR.totalCoins);
  assert.ok(winR.pointsEarned > lossR.pointsEarned);
}

const cupEv = liveEvents.find((e) => e.format === 'knockout_cup');
assert.ok(cupEv);
assert.equal(getEffectiveEventTier(cupEv, 1), 'medium');
assert.equal(getEffectiveEventTier(cupEv, 2), 'hard');
assert.equal(getEffectiveEventTier(cupEv, 3), 'pro');
assert.notEqual(getEffectiveEventBotName(cupEv, 1), getEffectiveEventBotName(cupEv, 3));

assert.ok(PRESET_CLUBS.length >= 5);
assert.equal(CLUB_CHEST_TIERS.length, 4);
assert.equal(getDailyClubBounties().length, 3);
const sampleRoster = buildClubRosterWithPlayer(PRESET_CLUBS[0], 999, 5);
assert.equal(sampleRoster[0].isPlayer, true, 'Roster must sort player by highest XP');

// ============================================================================
// 8. STORE INTEGRATION: INVENTORY, BOOSTS, LUCKY SPIN, EVENTS & CLUBS
// ============================================================================

async function runProgressionIntegrationTests() {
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
  useProgressionStore.getState().resetSave();

  let ps = useProgressionStore.getState();
  assert.equal(ps.canClaimFreeSpin(), true);
  assert.equal(ps.inventory.coinBoostPacks, 1);

  // Spin daily free wheel with a boost slice + a coins slice via spin token
  const spin1 = ps.performLuckySpin({
    id: 't_token',
    label: '+1 Spin Token',
    shortLabel: '+1 Spin',
    kind: 'spin_token',
    amount: 1,
    weight: 10,
    color: '#F05A1A',
    textColor: '#FFFFFF',
  });
  assert.equal(spin1.ok, true);
  assert.equal(spin1.usedFreeSpin, true);
  ps = useProgressionStore.getState();
  assert.equal(ps.canClaimFreeSpin(), false);
  assert.equal(ps.inventory.spinTokens, 1);
  assert.equal(ps.canSpinWheel(), true);

  const coinsBeforeSpin2 = ps.coins;
  const spin2 = ps.performLuckySpin({
    id: 't_coins',
    label: '250 Coins',
    shortLabel: '250',
    kind: 'coins',
    amount: 250,
    weight: 10,
    color: '#111111',
    textColor: '#FFFFFF',
  });
  assert.equal(spin2.ok, true);
  assert.equal(spin2.usedFreeSpin, false);
  ps = useProgressionStore.getState();
  assert.equal(ps.coins, coinsBeforeSpin2 + 250);
  assert.equal(ps.inventory.spinTokens, 0);

  // Activate 2x Coin Boost and verify match payout boost & crate opening
  assert.equal(ps.activateCoinBoost(), true);
  ps = useProgressionStore.getState();
  assert.equal(ps.inventory.coinBoostPacks, 0);
  assert.equal(ps.inventory.coinBoostWinsRemaining, 3);

  // Create custom club, play event match, check club XP & daily bounty & milestone
  ps.createCustomClub({
    name: 'Test Cue Club',
    tag: 'TCC',
    motto: 'Testing runs',
    emblem: 'crown',
    accentColor: '#F05A1A',
    preferredVariant: 'eightBall',
  });
  const activeClub = useProgressionStore.getState().getActiveClub();
  assert.ok(activeClub && activeClub.tag === 'TCC');

  const dailyEv = getLiveEvents()[0];
  const evOut = useProgressionStore.getState().recordEventOutcome({
    eventId: dailyEv.id,
    won: true,
    ballsPocketedByUser: 6,
    maxStreakInMatch: 4,
    cleanClearance: true,
    breakAndRun: false,
  });
  assert.ok(evOut.pointsEarned >= dailyEv.winPoints + dailyEv.cleanBonusPoints);
  assert.equal(useProgressionStore.getState().inventory.coinBoostWinsRemaining, 2);
  assert.ok(useProgressionStore.getState().clubsProgress.clubXp > 0);
  assert.equal(useProgressionStore.getState().clubsProgress.dailyStats.matches, 1);

  const claimMs = useProgressionStore
    .getState()
    .claimEventMilestone(dailyEv.id, dailyEv.milestones[0].id);
  assert.ok(claimMs && claimMs.ok);

  const clubOut = useProgressionStore.getState().recordClubOutcome({
    won: true,
    ballsPocketedByUser: 5,
    maxStreakInMatch: 3,
    cleanClearance: true,
    breakAndRun: false,
  });
  assert.ok(clubOut.clubXpAdded > 0);
  assert.equal(useProgressionStore.getState().clubsProgress.dailyStats.matches, 2);
}

runProgressionIntegrationTests().then(() => {
  console.log('All Championship, Challenge, Events, Clubs, Lucky Spin & Inventory tests passed!');
});

