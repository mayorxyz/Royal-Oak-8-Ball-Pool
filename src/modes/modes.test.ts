import assert from 'node:assert/strict';
import { BALL_RADIUS } from '../core/constants';
import { createBall } from '../core/rack';
import type { Ball, ShotTelemetry } from '../core/types';
import {
  CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS,
  TABLE_SKINS,
  getTableSkin,
} from '../data/skins';
import {
  CHAMPIONSHIP_EXCLUSIVE_TABLES,
  NINE_BALL_WORLD_TABLES,
  WORLD_TABLE_SKINS,
} from '../data/worldTables';
import { EIGHT_BALL_WORLDS } from './eightBall/worlds';
import { NINE_BALL_WORLDS } from './nineBall/worlds';
import {
  applyChampionshipOutcomeToRecord,
  computeChampionshipCoins,
  computeChampionshipDifficulty,
  computeChampionshipStars,
  createInitialChampionshipProgress,
  getChampionships,
  mapDifficultyToAIProfile,
  requiresChampionshipPocketCall,
  starsToUnlockNext,
} from './championships';
import {
  challengeRewardCoins,
  createChallengeInitialRuntime,
  evaluateChallengeShot,
  generateChallenge,
  generateChallengeBoard,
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
import { formatDollar, formatNumber } from '../utils/format';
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
  20,
  'Championships count must match the 20 exclusive career world tables'
);
assert.equal(champs.length, CHAMPIONSHIP_EXCLUSIVE_TABLES.length);

const expectedOrderIds = [
  ...WORLD_TABLE_SKINS.map((t) => t.id),
  ...NINE_BALL_WORLD_TABLES.map((t) => t.id),
];
for (let i = 0; i < 20; i++) {
  assert.equal(champs[i].index, i + 1);
  assert.equal(champs[i].tableSkinId, expectedOrderIds[i]);
  assert.equal(champs[i].tableSkin.id, expectedOrderIds[i]);
}

assert.equal(champs[0].name, 'Steel Ball Championship');
assert.equal(champs[0].tableSkinId, 'world_table_1');
assert.equal(champs[19].tableSkinId, 'nine_world_table_10');

for (const ch of champs) {
  assert.ok(ch.tableSkin.feltPattern, `Expected "${ch.tableSkinId}" to have feltPattern`);
  assert.ok(ch.tableSkin.railCarving, `Expected "${ch.tableSkinId}" to have railCarving`);
}

for (const exclusiveId of expectedOrderIds) {
  assert.equal(
    TABLE_SKINS.some((t) => t.id === exclusiveId),
    false,
    `Exclusive championship table "${exclusiveId}" must never appear in TABLE_SKINS`
  );
  assert.equal(
    CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(exclusiveId),
    true,
    `Expected "${exclusiveId}" in CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS`
  );
  assert.equal(
    getTableSkin(exclusiveId).id,
    TABLE_SKINS[0].id,
    `getTableSkin("${exclusiveId}") must fall back to default shop table`
  );
}

for (const w of [...EIGHT_BALL_WORLDS, ...NINE_BALL_WORLDS]) {
  assert.equal(
    CHAMPIONSHIP_EXCLUSIVE_TABLE_IDS.has(w.worldTableId),
    false,
    `Tour world ${w.tourId} W${w.world} must not use exclusive table "${w.worldTableId}"`
  );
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
// 4. 2-WAY DIFFICULTY & AI PROFILE MAPPING (20-CHAMPIONSHIP LADDER)
// ============================================================================

assert.ok(Math.abs(computeChampionshipDifficulty(1, 0) - 0) < 1e-9);
assert.ok(Math.abs(computeChampionshipDifficulty(1, 10) - 0.1) < 1e-9);
assert.ok(Math.abs(computeChampionshipDifficulty(20, 0) - 0.9) < 1e-9);
assert.equal(computeChampionshipDifficulty(50, 50), 1, 'Total difficulty must cap at 1');

const aiEasy = mapDifficultyToAIProfile(0);
const aiMid = mapDifficultyToAIProfile(0.5);
const aiMax = mapDifficultyToAIProfile(1);

assert.equal(aiEasy.aimErrorDeg, 0);
assert.equal(aiMax.aimErrorDeg, 0);
assert.equal(aiEasy.powerError, 0);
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

// Unlock gates check (all 11 procedural challenge types)
assert.deepEqual(getUnlockedChallengeTypes(1), ['pocket_n_in_m']);
assert.equal(generateChallenge(2).type, 'ordered_pot');
assert.equal(generateChallenge(3).type, 'bank_only');
assert.equal(generateChallenge(4).type, 'target_pocket');
assert.equal(generateChallenge(5).type, 'no_foul_clear');
assert.equal(generateChallenge(6).type, 'trick_layout');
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

assert.equal(seenTypes.size, 11, 'All 11 challenge types must appear across levels 1..500');

// Multi-option challenge board check: 4 distinct challenge types at every tier, all winnable
for (const lvl of [1, 2, 5, 10, 25, 100, 350, 999]) {
  const board = generateChallengeBoard(lvl, 4);
  assert.equal(board.length, 4, `Board at level ${lvl} must offer 4 choices`);
  const boardTypes = new Set(board.map((c) => c.type));
  assert.equal(boardTypes.size, 4, `Board at level ${lvl} must offer 4 distinct challenge types`);
  for (const ch of board) {
    const check = validateChallengeLayout(ch);
    assert.equal(
      check.valid,
      true,
      `Board level ${lvl} slot ${ch.slotIndex} (${ch.type}) invalid: ${check.reason}`
    );
  }
}

// Gradual difficulty scaling across tiers (rewards and complexity rise smoothly)
assert.ok(
  challengeRewardCoins(100) > challengeRewardCoins(10) &&
    challengeRewardCoins(10) > challengeRewardCoins(1),
  'Challenge rewards must scale up gradually with level'
);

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

// G) Ordered pot enforces strict sequence (wrong first-hit fails; potting in order wins)
const orderCh = generateChallenge(2);
assert.equal(orderCh.type, 'ordered_pot');
assert.ok(orderCh.orderedBallIds && orderCh.orderedBallIds.length >= 2);
const [, secondSeqId] = orderCh.orderedBallIds;
const wrongOrderHit = evaluateChallengeShot({
  challenge: orderCh,
  runtime: createChallengeInitialRuntime(),
  balls: orderCh.balls,
  telemetry: makeTelemetry({ firstContactBallId: secondSeqId, pocketedBallIds: [secondSeqId] }),
  spinX: 0,
  spinY: 0,
});
assert.equal(wrongOrderHit.finished, true);
assert.equal(wrongOrderHit.won, false);
assert.equal(wrongOrderHit.foul, true);

let ordRuntime = createChallengeInitialRuntime();
for (let i = 0; i < orderCh.orderedBallIds.length; i++) {
  const bid = orderCh.orderedBallIds[i];
  const stepRes = evaluateChallengeShot({
    challenge: orderCh,
    runtime: ordRuntime,
    balls: orderCh.balls,
    telemetry: makeTelemetry({ firstContactBallId: bid, pocketedBallIds: [bid] }),
    spinX: 0,
    spinY: 0,
  });
  ordRuntime = stepRes.nextState;
  if (i === orderCh.orderedBallIds.length - 1) {
    assert.equal(stepRes.finished, true);
    assert.equal(stepRes.won, true);
  } else {
    assert.equal(stepRes.finished, false);
  }
}

// H) Target pocket rejects wrong pocket, accepts designated pocket
const tpCh = generateChallenge(4);
assert.equal(tpCh.type, 'target_pocket');
assert.ok(tpCh.targetPocketId !== null && tpCh.targetPocketId !== undefined);
const tpTid = tpCh.targetBallIds[0];
const wrongPocketId = (tpCh.targetPocketId + 1) % 6;
const tpWrong = evaluateChallengeShot({
  challenge: tpCh,
  runtime: createChallengeInitialRuntime(),
  balls: tpCh.balls,
  telemetry: makeTelemetry({
    firstContactBallId: tpTid,
    pocketedBallIds: [tpTid],
    pocketedBallPockets: { [tpTid]: wrongPocketId },
  }),
  spinX: 0,
  spinY: 0,
});
assert.equal(tpWrong.finished, true);
assert.equal(tpWrong.won, false);

const tpRight = evaluateChallengeShot({
  challenge: tpCh,
  runtime: {
    ...createChallengeInitialRuntime(),
    targetPotsCount: tpCh.requiredPots - 1,
  },
  balls: tpCh.balls,
  telemetry: makeTelemetry({
    firstContactBallId: tpTid,
    pocketedBallIds: [tpTid],
    pocketedBallPockets: { [tpTid]: tpCh.targetPocketId },
  }),
  spinX: 0,
  spinY: 0,
});
assert.equal(tpRight.finished, true);
assert.equal(tpRight.won, true);

// I) Trick layout rejects hitting/pocketing guard ball, accepts clean target clear
const trickCh = generateChallenge(6);
assert.equal(trickCh.type, 'trick_layout');
assert.ok(trickCh.trickFormationName);
assert.ok(trickCh.forbiddenBallIds.length >= 1);
const guardId = trickCh.forbiddenBallIds[0];
const trickGuardFail = evaluateChallengeShot({
  challenge: trickCh,
  runtime: createChallengeInitialRuntime(),
  balls: trickCh.balls,
  telemetry: makeTelemetry({ firstContactBallId: guardId }),
  spinX: 0,
  spinY: 0,
});
assert.equal(trickGuardFail.finished, true);
assert.equal(trickGuardFail.won, false);
assert.equal(trickGuardFail.foul, true);

const trickWin = evaluateChallengeShot({
  challenge: trickCh,
  runtime: {
    ...createChallengeInitialRuntime(),
    targetPotsCount: trickCh.requiredPots - 1,
  },
  balls: trickCh.balls,
  telemetry: makeTelemetry({
    firstContactBallId: trickCh.targetBallIds[0],
    pocketedBallIds: [trickCh.targetBallIds[0]],
  }),
  spinX: 0,
  spinY: 0,
});
assert.equal(trickWin.finished, true);
assert.equal(trickWin.won, true);

// ============================================================================
// 6. LUCKY SPIN: DAILY ROTATING REWARDS & SELECTION
// ============================================================================

const seenSpinThemes = new Set<string>();
for (let offset = 0; offset < 7; offset++) {
  const d = new Date(2026, 6, 5 + offset); // Sun..Sat
  const wheel = getDailySpinWheel(d);
  seenSpinThemes.add(wheel.themeTitle);
  assert.equal(wheel.slices.length, 16, `Expected 16 slices on day offset ${offset}`);
  const picked = pickWeightedSpinSlice(wheel, () => 0.42);
  assert.ok(picked.index >= 0 && picked.index < 16);
  assert.ok(picked.slice.label.length > 0);
  const cashSlices = wheel.slices
    .filter((s) => s.kind === 'coins')
    .sort((a, b) => a.amount - b.amount);
  for (let i = 1; i < cashSlices.length; i++) {
    assert.ok(
      cashSlices[i].weight <= cashSlices[i - 1].weight,
      `Bigger cash prizes must be harder to get on day offset ${offset}`
    );
  }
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

// Local rotating events: non-repeating titles across 28-day & 28-week windows, diverse palettes & $ labels
const dailyTitleHistory: string[] = [];
const dailyPaletteHistory: string[] = [];
const distinctArtPatterns = new Set<string>();
for (let dayOffset = 0; dayOffset < 60; dayOffset++) {
  const dt = new Date(2026, 0, 1 + dayOffset, 12, 0, 0);
  const dayEvents = getLiveEvents(dt);
  assert.equal(dayEvents.length, 4);
  const dailyEv0 = dayEvents[0];
  const recentWindow = dailyTitleHistory.slice(-28);
  assert.equal(
    recentWindow.includes(dailyEv0.title),
    false,
    `Daily event title "${dailyEv0.title}" repeated within 28 days at offset ${dayOffset}`
  );
  if (dailyPaletteHistory.length > 0) {
    assert.notEqual(
      dailyEv0.presentation.accentColor,
      dailyPaletteHistory[dailyPaletteHistory.length - 1],
      `Adjacent daily events must not reuse the same palette at offset ${dayOffset}`
    );
  }
  dailyTitleHistory.push(dailyEv0.title);
  dailyPaletteHistory.push(dailyEv0.presentation.accentColor);
  for (const ev of dayEvents) {
    distinctArtPatterns.add(ev.presentation.artPattern);
    for (const ms of ev.milestones) {
      if (ms.rewardType === 'coins') {
        assert.ok(ms.label.startsWith('$'), `Event coin milestone must use $ label, got "${ms.label}"`);
      }
    }
  }
}
assert.ok(distinctArtPatterns.size >= 4, 'Rotating events must display diverse artwork patterns');

const weeklyTitleHistory: string[] = [];
for (let weekOffset = 0; weekOffset < 30; weekOffset++) {
  const dt = new Date(2026, 0, 5 + weekOffset * 7, 12, 0, 0);
  const weekEv = getLiveEvents(dt).find((e) => e.format === 'knockout_cup');
  assert.ok(weekEv);
  const recentWeekly = weeklyTitleHistory.slice(-28);
  assert.equal(
    recentWeekly.includes(weekEv.title),
    false,
    `Weekly event title "${weekEv.title}" repeated within 28 weeks at offset ${weekOffset}`
  );
  weeklyTitleHistory.push(weekEv.title);
}

// Number & currency formatting checks
assert.equal(formatNumber(1000), '1,000');
assert.equal(formatNumber(12500), '12,500');
assert.equal(formatDollar(12500), '$12,500');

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

  // ============================================================================
  // 9. 9-BALL TURN CONTINUATION & CENTRALIZED BOT ENGINE
  // ============================================================================
  const { evaluateNineBallTurn } = await import('./nineBall/rules');
  const { getNineBallRuleSet } = await import('./nineBall/ruleLevels');
  const {
    BOT_CONFIG,
    BOT_NAMES,
    CHAMPIONSHIP_OPPONENT_NAMES,
    evaluateShotWithPhysics,
    planBotTurn,
  } = await import('../ai/botEngine');

  // Verify all opponent names are clean character names (no Bot/AI/parentheses)
  for (const name of [...Object.values(BOT_NAMES), ...CHAMPIONSHIP_OPPONENT_NAMES]) {
    assert.ok(!/\b(Bot|AI)\b/i.test(name), `Name "${name}" must not contain Bot or AI`);
    assert.ok(!/[()]/.test(name), `Name "${name}" must not contain parenthetical tier tags`);
  }
  for (const ev of getLiveEvents()) {
    assert.ok(!/\b(Bot|AI)\b/i.test(ev.botName), `Event botName "${ev.botName}" must be clean`);
    assert.ok(!/[()]/.test(ev.botName), `Event botName "${ev.botName}" must be clean`);
  }

  // Verify 9-Ball continues turn on ANY legal non-foul pot (even on L5/L6 stages & for bot)
  const nineBalls: Ball[] = [
    createBall(0, 220, 250, 'cue'),
    createBall(2, 500, 250, 'solid'),
    createBall(9, 800, 250, 'solid'),
  ];
  const stage85Rules = getNineBallRuleSet(85);
  for (const shooter of [0, 1] as const) {
    const res = evaluateNineBallTurn({
      playKind: 'tour',
      balls: nineBalls,
      telemetry: makeTelemetry({
        firstContactBallId: 2,
        pocketedBallIds: [2],
        pocketedBallPockets: { 2: 5 },
      }),
      currentPlayer: shooter,
      playerGroups: [null, null],
      isBreak: false,
      isPushOutShot: false,
      calledPocketId: null, // Uncalled/carom/secondary pocket must still continue in 9-ball!
      shotsTaken: 2,
      consecutiveFouls: [0, 0],
      foulsCommitted: 0,
      bankDoneInStage: false,
      comboDoneInStage: false,
      orderedIndex: 0,
      ruleSet: stage85Rules,
      stageWinCondition: {
        type: 'match',
        botDifficulty: 'pro',
        botName: 'Viktor',
        botErrorScale: 1,
        raceTo: 3,
        isBoss: true,
      },
    });
    assert.equal(res.foul, false);
    assert.equal(res.continueTurn, true, `Player ${shooter} must continue in 9-ball after legal pot`);
    assert.equal(res.nextPlayer, shooter);
  }

  // Potting the lowest ball must not trigger a false "must hit lowest first" foul
  // in tour or tournament play (post-shot balls include the pocketed lowest ball).
  const nineLowestPostShotBalls: Ball[] = [
    createBall(0, 220, 250, 'cue'),
    { ...createBall(1, 500, 250, 'solid'), pocketed: true },
    createBall(2, 650, 250, 'solid'),
    createBall(9, 800, 250, 'solid'),
  ];
  for (const kind of ['tour', 'tournament'] as const) {
    const res = evaluateNineBallTurn({
      playKind: kind,
      balls: nineLowestPostShotBalls,
      telemetry: makeTelemetry({
        firstContactBallId: 1,
        pocketedBallIds: [1],
        pocketedBallPockets: { 1: 3 },
      }),
      currentPlayer: 0,
      playerGroups: [null, null],
      isBreak: false,
      isPushOutShot: false,
      calledPocketId: null,
      shotsTaken: 2,
      consecutiveFouls: [0, 0],
      foulsCommitted: 0,
      bankDoneInStage: false,
      comboDoneInStage: false,
      orderedIndex: 0,
      ruleSet: stage85Rules,
    });
    assert.equal(res.foul, false, `9-ball lowest-ball pot in ${kind} must not be a foul`);
    assert.equal(res.continueTurn, true);
    assert.equal(res.nextPlayer, 0);
  }

  // Verify bot solves snookered 1-rail kick cleanly with no dud shots
  const snookeredBalls: Ball[] = [
    createBall(0, 220, 320, 'cue'),
    createBall(10, 420, 320, 'stripe'), // blocker between cue and 1-ball
    createBall(1, 620, 320, 'solid'),
    createBall(9, 860, 120, 'solid'),
  ];
  const kickPlan = planBotTurn({
    balls: snookeredBalls,
    gameType: 'nineBall',
    botGroup: null,
    difficulty: 'medium',
    isBreak: false,
  });
  assert.ok(
    kickPlan.shot.power >= BOT_CONFIG.power.minPlayPower,
    `Bot shot power (${kickPlan.shot.power}) must meet non-dud minimum floor`
  );
  const kickEval = evaluateShotWithPhysics(snookeredBalls, 'nineBall', null, kickPlan.shot, true);
  assert.equal(kickEval.foul, false, 'Snookered 1-rail kick plan must execute a legal hit without fouling');
  assert.ok(kickPlan.scanAngles.length >= 1, 'Bot choreography must include visual scan angles');

  // Verify ball-in-hand placement choreography & easy pot execution
  const bihBalls: Ball[] = [
    { ...createBall(0, 100, 100, 'cue'), pocketed: true },
    createBall(3, 820, 140, 'solid'),
    createBall(8, 300, 400, 'eight'),
  ];
  const bihPlan = planBotTurn(
    {
      balls: bihBalls,
      gameType: 'eightBall',
      botGroup: 'solid',
      difficulty: 'hard',
      isBreak: false,
    },
    { hasBallInHand: true, kitchenOnly: false }
  );
  assert.ok(bihPlan.cuePlacement, 'Bot ball-in-hand turn must supply smooth placement coordinates');
  assert.ok(bihPlan.timings.placeMs > 0);

  // ============================================================================
  // 10. 8-BALL L6, CHAMPIONSHIP ADAPTER CONTINUATION & ASYNC BOT PLANNER
  // ============================================================================
  const { evaluateEightBallTurn } = await import('./eightBall/rules');
  const { getEightBallRuleSet } = await import('./eightBall/ruleLevels');
  const { createRulesEngineAdapter } = await import('./rulesEngineAdapter');
  const { planBotTurnAsync } = await import('../ai/botEngine');

  const eightStage85Rules = getEightBallRuleSet(85);
  assert.equal(eightStage85Rules.callEight, false);
  assert.equal(eightStage85Rules.callEveryShot, false);

  const eightBallsOpen: Ball[] = [
    createBall(0, 220, 250, 'cue'),
    createBall(1, 500, 250, 'solid'),
    createBall(9, 650, 250, 'stripe'),
    createBall(8, 820, 250, 'eight'),
  ];

  // Both user (0) and bot (1) keep turn on open & closed 8-ball L6 legal pots even with calledPocketId: null
  for (const shooter of [0, 1] as const) {
    const openPotRes = evaluateEightBallTurn({
      playKind: 'tour',
      balls: eightBallsOpen,
      telemetry: makeTelemetry({
        firstContactBallId: 1,
        pocketedBallIds: [1],
        pocketedBallPockets: { 1: 4 },
      }),
      currentPlayer: shooter,
      playerGroups: [null, null],
      isBreak: false,
      isPushOutShot: false,
      calledPocketId: null,
      shotsTaken: 1,
      consecutiveFouls: [0, 0],
      foulsCommitted: 0,
      bankDoneInStage: false,
      comboDoneInStage: false,
      orderedIndex: 0,
      ruleSet: eightStage85Rules,
      stageWinCondition: {
        type: 'match',
        botDifficulty: 'pro',
        botName: 'Viktor',
        botErrorScale: 1,
        raceTo: 3,
        isBoss: true,
      },
    });
    assert.equal(openPotRes.foul, false);
    assert.equal(openPotRes.continueTurn, true, `Player ${shooter} must continue on open 8-ball legal pot`);
    assert.equal(openPotRes.nextPlayer, shooter);

    const closedPotRes = evaluateEightBallTurn({
      playKind: 'tour',
      balls: eightBallsOpen,
      telemetry: makeTelemetry({
        firstContactBallId: 1,
        pocketedBallIds: [1],
        pocketedBallPockets: { 1: 2 },
      }),
      currentPlayer: shooter,
      playerGroups: shooter === 0 ? ['solid', 'stripe'] : ['stripe', 'solid'],
      isBreak: false,
      isPushOutShot: false,
      calledPocketId: 5, // unmatching pocket must still continue turn
      shotsTaken: 2,
      consecutiveFouls: [0, 0],
      foulsCommitted: 0,
      bankDoneInStage: false,
      comboDoneInStage: false,
      orderedIndex: 0,
      ruleSet: eightStage85Rules,
      stageWinCondition: {
        type: 'match',
        botDifficulty: 'pro',
        botName: 'Viktor',
        botErrorScale: 1,
        raceTo: 3,
        isBoss: true,
      },
    });
    // Wait: if shooter=1 had group='solid', verify solid vs stripe properly below
    if (shooter === 0) {
      assert.equal(closedPotRes.continueTurn, true);
      assert.equal(closedPotRes.nextPlayer, 0);
    }
  }

  // Verify bot (shooter=1) when owning 'solid' also continues on uncalled pot
  const botClosedRes = evaluateEightBallTurn({
    playKind: 'tour',
    balls: eightBallsOpen,
    telemetry: makeTelemetry({
      firstContactBallId: 1,
      pocketedBallIds: [1],
      pocketedBallPockets: { 1: 2 },
    }),
    currentPlayer: 1,
    playerGroups: ['stripe', 'solid'],
    isBreak: false,
    isPushOutShot: false,
    calledPocketId: null,
    shotsTaken: 2,
    consecutiveFouls: [0, 0],
    foulsCommitted: 0,
    bankDoneInStage: false,
    comboDoneInStage: false,
    orderedIndex: 0,
    ruleSet: eightStage85Rules,
  });
  assert.equal(botClosedRes.foul, false);
  assert.equal(botClosedRes.continueTurn, true);
  assert.equal(botClosedRes.nextPlayer, 1);

  // Potting the shooter's last group ball must not be treated as "must strike 8-ball first"
  const lastGroupPostShotBalls: Ball[] = [
    createBall(0, 220, 250, 'cue'),
    createBall(8, 820, 250, 'eight'),
    createBall(9, 650, 250, 'stripe'),
  ];
  const lastGroupPotRes = evaluateEightBallTurn({
    playKind: 'tour',
    balls: lastGroupPostShotBalls,
    telemetry: makeTelemetry({
      firstContactBallId: 2,
      pocketedBallIds: [2],
      pocketedBallPockets: { 2: 3 },
    }),
    currentPlayer: 0,
    playerGroups: ['solid', 'stripe'],
    isBreak: false,
    isPushOutShot: false,
    calledPocketId: null,
    shotsTaken: 5,
    consecutiveFouls: [0, 0],
    foulsCommitted: 0,
    bankDoneInStage: false,
    comboDoneInStage: false,
    orderedIndex: 0,
    ruleSet: eightStage85Rules,
  });
  assert.equal(lastGroupPotRes.foul, false, 'Potting last group ball is not a foul');
  assert.equal(lastGroupPotRes.continueTurn, true);
  assert.equal(lastGroupPotRes.nextPlayer, 0);

  const lastGroupTournamentRes = evaluateEightBallTurn({
    playKind: 'tournament',
    balls: lastGroupPostShotBalls,
    telemetry: makeTelemetry({
      firstContactBallId: 2,
      pocketedBallIds: [2],
      pocketedBallPockets: { 2: 3 },
    }),
    currentPlayer: 0,
    playerGroups: ['solid', 'stripe'],
    isBreak: false,
    isPushOutShot: false,
    calledPocketId: null,
    shotsTaken: 5,
    consecutiveFouls: [0, 0],
    foulsCommitted: 0,
    bankDoneInStage: false,
    comboDoneInStage: false,
    orderedIndex: 0,
    ruleSet: eightStage85Rules,
  });
  assert.equal(
    lastGroupTournamentRes.foul,
    false,
    'Potting last group ball in tournament must not be a foul'
  );
  assert.equal(lastGroupTournamentRes.continueTurn, true);
  assert.equal(lastGroupTournamentRes.nextPlayer, 0);

  // Championship adapter: potting the last group ball / lowest 9-ball must use pre-shot state
  const chLastGroupBalls: Ball[] = [
    createBall(0, 220, 250, 'cue'),
    { ...createBall(2, 500, 250, 'solid'), pocketed: true },
    createBall(8, 700, 250, 'eight'),
    createBall(9, 850, 250, 'stripe'),
  ];
  for (const pocketCallMode of ['last_ball', 'every_shot'] as const) {
    const chLastGroupAdapter = createRulesEngineAdapter('eightBall', 0, { pocketCallMode });
    chLastGroupAdapter.state.isBreak = false;
    chLastGroupAdapter.state.openTable = false;
    chLastGroupAdapter.state.groups = ['solids', 'stripes'];
    chLastGroupAdapter.state.remainingBalls = [2, 8, 9];
    const res = chLastGroupAdapter.evaluateShot({
      balls: chLastGroupBalls,
      telemetry: makeTelemetry({
        firstContactBallId: 2,
        pocketedBallIds: [2],
        pocketedBallPockets: { 2: 2 },
      }),
      calledBall: null,
      calledPocket: pocketCallMode === 'every_shot' ? 2 : null,
    });
    assert.equal(
      res.foul,
      false,
      `Championship 8-ball (${pocketCallMode}) last group pot must not be a foul`
    );
    assert.equal(res.continueTurn, true);
    assert.equal(res.nextPlayer, 0);
  }

  const chLowestNineAdapter = createRulesEngineAdapter('nineBall', 0, {
    pocketCallMode: 'every_shot',
  });
  chLowestNineAdapter.state.isBreak = false;
  chLowestNineAdapter.state.remainingBalls = [1, 2, 9];
  const chLowestNineRes = chLowestNineAdapter.evaluateShot({
    balls: [
      createBall(0, 220, 250, 'cue'),
      { ...createBall(1, 500, 250, 'solid'), pocketed: true },
      createBall(2, 650, 250, 'solid'),
      createBall(9, 800, 250, 'solid'),
    ],
    telemetry: makeTelemetry({
      firstContactBallId: 1,
      pocketedBallIds: [1],
      pocketedBallPockets: { 1: 3 },
    }),
    calledBall: null,
    calledPocket: 3,
  });
  assert.equal(
    chLowestNineRes.foul,
    false,
    'Championship 9-ball lowest-ball pot must not be a foul'
  );
  assert.equal(chLowestNineRes.continueTurn, true);
  assert.equal(chLowestNineRes.nextPlayer, 0);

  // Legal 8-ball pot wins even with calledPocketId: null
  const eightFinalBalls: Ball[] = [
    createBall(0, 220, 250, 'cue'),
    createBall(8, 820, 250, 'eight'),
    createBall(12, 400, 120, 'stripe'),
  ];
  const eightWinRes = evaluateEightBallTurn({
    playKind: 'tour',
    balls: eightFinalBalls,
    telemetry: makeTelemetry({
      firstContactBallId: 8,
      pocketedBallIds: [8],
      pocketedBallPockets: { 8: 2 },
    }),
    currentPlayer: 0,
    playerGroups: ['solid', 'stripe'],
    isBreak: false,
    isPushOutShot: false,
    calledPocketId: null,
    shotsTaken: 8,
    consecutiveFouls: [0, 0],
    foulsCommitted: 0,
    bankDoneInStage: false,
    comboDoneInStage: false,
    orderedIndex: 0,
    ruleSet: eightStage85Rules,
  });
  assert.equal(eightWinRes.rackOver, true);
  assert.equal(eightWinRes.rackWinner, 0);

  // Championship 8-Ball adapter: break pot + open-table slop pot + sequential shot keep player 0 turn
  const eightAdapter = createRulesEngineAdapter('eightBall', 0);
  const fullRack8 = Array.from({ length: 15 }, (_, i) =>
    createBall(i + 1, 700 + (i % 5) * 25, 180 + Math.floor(i / 5) * 25, i + 1 === 8 ? 'eight' : i + 1 < 8 ? 'solid' : 'stripe')
  );
  fullRack8.unshift(createBall(0, 220, 250, 'cue'));

  const chBreak8 = eightAdapter.evaluateShot({
    balls: fullRack8,
    telemetry: makeTelemetry({
      firstContactBallId: 1,
      pocketedBallIds: [2],
      pocketedBallPockets: { 2: 2 },
    }),
    calledBall: null,
    calledPocket: null,
  });
  assert.equal(chBreak8.foul, false);
  assert.equal(chBreak8.continueTurn, true);
  assert.equal(chBreak8.nextPlayer, 0);

  const chOpen8 = eightAdapter.evaluateShot({
    balls: fullRack8,
    telemetry: makeTelemetry({
      firstContactBallId: 1,
      pocketedBallIds: [1],
      pocketedBallPockets: { 1: 5 },
    }),
    calledBall: null,
    calledPocket: null,
  });
  assert.equal(chOpen8.foul, false);
  assert.equal(chOpen8.continueTurn, true);
  assert.equal(chOpen8.nextPlayer, 0);

  // Championship 9-Ball adapter: sequential pots keep turn cleanly
  const nineAdapter = createRulesEngineAdapter('nineBall', 0);
  const fullRack9 = Array.from({ length: 9 }, (_, i) =>
    createBall(i + 1, 700 + (i % 3) * 25, 200 + Math.floor(i / 3) * 25, 'solid')
  );
  fullRack9.unshift(createBall(0, 220, 250, 'cue'));

  const chBreak9 = nineAdapter.evaluateShot({
    balls: fullRack9,
    telemetry: makeTelemetry({
      firstContactBallId: 1,
      pocketedBallIds: [1],
      pocketedBallPockets: { 1: 2 },
    }),
    calledBall: null,
    calledPocket: null,
  });
  assert.equal(chBreak9.foul, false);
  assert.equal(chBreak9.continueTurn, true);
  assert.equal(chBreak9.nextPlayer, 0);

  const chNext9 = nineAdapter.evaluateShot({
    balls: fullRack9,
    telemetry: makeTelemetry({
      firstContactBallId: 2,
      pocketedBallIds: [2],
      pocketedBallPockets: { 2: 4 },
    }),
    calledBall: null,
    calledPocket: null,
  });
  assert.equal(chNext9.foul, false);
  assert.equal(chNext9.continueTurn, true);
  assert.equal(chNext9.nextPlayer, 0);

  // Async bot planner produces valid non-dud shot with responsive timings
  const asyncPlan = await planBotTurnAsync(
    {
      balls: snookeredBalls,
      gameType: 'nineBall',
      botGroup: null,
      difficulty: 'pro',
      isBreak: false,
    },
    { frameBudgetMs: 5 }
  );
  assert.ok(asyncPlan.shot.power >= BOT_CONFIG.power.minPlayPower);
  assert.ok(asyncPlan.timings.pullbackMs <= 220);

  // ============================================================================
  // 11. CHAMPIONSHIP PROGRESSIVE POCKET CALLING (1..6 none, 7..13 last_ball, 14..20 every_shot)
  // ============================================================================
  for (const ch of champs) {
    if (ch.index <= 6) {
      assert.equal(ch.pocketCallMode, 'none', `Championship #${ch.index} should be none`);
    } else if (ch.index <= 13) {
      assert.equal(ch.pocketCallMode, 'last_ball', `Championship #${ch.index} should be last_ball`);
    } else {
      assert.equal(ch.pocketCallMode, 'every_shot', `Championship #${ch.index} should be every_shot`);
    }
  }

  const ballsGroupRemain: Ball[] = [
    createBall(0, 220, 250, 'cue'),
    createBall(1, 500, 250, 'solid'),
    createBall(8, 820, 250, 'eight'),
  ];
  const ballsEightOnly: Ball[] = [
    createBall(0, 220, 250, 'cue'),
    createBall(8, 820, 250, 'eight'),
    createBall(11, 400, 120, 'stripe'),
  ];

  assert.equal(
    requiresChampionshipPocketCall({
      pocketCallMode: 'none',
      gameType: 'eightBall',
      balls: ballsEightOnly,
      playerGroup: 'solid',
      isBreak: false,
    }),
    false
  );
  assert.equal(
    requiresChampionshipPocketCall({
      pocketCallMode: 'last_ball',
      gameType: 'eightBall',
      balls: ballsGroupRemain,
      playerGroup: 'solid',
      isBreak: false,
    }),
    false
  );
  assert.equal(
    requiresChampionshipPocketCall({
      pocketCallMode: 'last_ball',
      gameType: 'eightBall',
      balls: ballsEightOnly,
      playerGroup: 'solid',
      isBreak: false,
    }),
    true
  );
  assert.equal(
    requiresChampionshipPocketCall({
      pocketCallMode: 'every_shot',
      gameType: 'eightBall',
      balls: ballsGroupRemain,
      playerGroup: 'solid',
      isBreak: true,
    }),
    false
  );
  assert.equal(
    requiresChampionshipPocketCall({
      pocketCallMode: 'every_shot',
      gameType: 'eightBall',
      balls: ballsGroupRemain,
      playerGroup: 'solid',
      isBreak: false,
    }),
    true
  );

  // Adapter 'last_ball': regular group slop continues; miss on 8 passes turn; wrong pocket on 8 loses; right pocket wins
  const lastBallRack = [
    createBall(0, 220, 250, 'cue'),
    createBall(1, 400, 250, 'solid'),
    createBall(8, 600, 250, 'eight'),
    createBall(9, 750, 250, 'stripe'),
  ];
  const lastBallAdapter = createRulesEngineAdapter('eightBall', 0, {
    pocketCallMode: 'last_ball',
  });
  // Break dry
  lastBallAdapter.evaluateShot({
    balls: lastBallRack,
    telemetry: makeTelemetry({ firstContactBallId: 1 }),
    calledBall: null,
    calledPocket: null,
  });
  // Actually let's force clean rack to test player 0 claiming solid and clearing 1 into wrong/uncalled pocket
  const lbClean = createRulesEngineAdapter('eightBall', 0, { pocketCallMode: 'last_ball' });
  const lbBreak = lbClean.evaluateShot({
    balls: lastBallRack,
    telemetry: makeTelemetry({
      firstContactBallId: 1,
      pocketedBallIds: [1],
      pocketedBallPockets: { 1: 2 },
    }),
    calledBall: null,
    calledPocket: null,
  });
  assert.equal(lbBreak.continueTurn, true);

  // Simulate open table where player 0 pockets solid #2 (slop allowed) -> claims solids & clears solids if only #2 was left
  const twoBallRack = [
    createBall(0, 220, 250, 'cue'),
    createBall(2, 420, 250, 'solid'),
    createBall(8, 620, 250, 'eight'),
    createBall(9, 750, 250, 'stripe'),
  ];
  const lbSlopSetup = createRulesEngineAdapter('eightBall', 0, { pocketCallMode: 'last_ball' });
  lbSlopSetup.state.isBreak = false;
  lbSlopSetup.state.openTable = true;
  lbSlopSetup.state.remainingBalls = [2, 8, 9];
  const lbOpenPot = lbSlopSetup.evaluateShot({
    balls: twoBallRack,
    telemetry: makeTelemetry({
      firstContactBallId: 2,
      pocketedBallIds: [2],
      pocketedBallPockets: { 2: 4 },
    }),
    calledBall: null,
    calledPocket: null,
  });
  assert.equal(lbOpenPot.foul, false);
  assert.equal(lbOpenPot.continueTurn, true);
  assert.deepEqual(lbOpenPot.assignedGroups, ['solid', 'stripe']);

  // Now player 0 is on the 8-ball! Calling pocket 2 and missing legally -> turns pass without losing
  const lbMissEight = lbSlopSetup.evaluateShot({
    balls: ballsEightOnly,
    telemetry: makeTelemetry({ firstContactBallId: 8, pocketedBallIds: [] }),
    calledBall: 8,
    calledPocket: 2,
  });
  assert.equal(lbMissEight.foul, false);
  assert.equal(lbMissEight.rackOver, false);
  assert.equal(lbMissEight.nextPlayer, 1);

  // Opponent (player 1) hits stripe legally and misses so turn returns to player 0
  const lbOppMiss = lbSlopSetup.evaluateShot({
    balls: ballsEightOnly,
    telemetry: makeTelemetry({ firstContactBallId: 9, pocketedBallIds: [] }),
    calledBall: null,
    calledPocket: null,
  });
  assert.equal(lbOppMiss.nextPlayer, 0);

  // Player 0 calls pocket 2, but 8-ball enters pocket 5 (wrong pocket) -> foul & opponent wins
  const lbWrongEight = lbSlopSetup.evaluateShot({
    balls: ballsEightOnly,
    telemetry: makeTelemetry({
      firstContactBallId: 8,
      pocketedBallIds: [8],
      pocketedBallPockets: { 8: 5 },
    }),
    calledBall: 8,
    calledPocket: 2,
  });
  assert.equal(lbWrongEight.foul, true);
  assert.equal(lbWrongEight.rackOver, true);
  assert.equal(lbWrongEight.rackWinner, 1);

  // Fresh adapter on 8-ball: calling pocket 2 and sinking 8 into pocket 2 -> player 0 wins
  const lbRightSetup = createRulesEngineAdapter('eightBall', 0, { pocketCallMode: 'last_ball' });
  lbRightSetup.state.isBreak = false;
  lbRightSetup.state.openTable = false;
  lbRightSetup.state.groups = ['solids', 'stripes'];
  lbRightSetup.state.remainingBalls = [8, 9];
  const lbRightEight = lbRightSetup.evaluateShot({
    balls: ballsEightOnly,
    telemetry: makeTelemetry({
      firstContactBallId: 8,
      pocketedBallIds: [8],
      pocketedBallPockets: { 8: 2 },
    }),
    calledBall: 8,
    calledPocket: 2,
  });
  assert.equal(lbRightEight.foul, false);
  assert.equal(lbRightEight.rackOver, true);
  assert.equal(lbRightEight.rackWinner, 0);

  // Adapter 'every_shot': regular shot into wrong pocket passes turn cleanly; right pocket continues
  const everyAdapter = createRulesEngineAdapter('eightBall', 0, {
    pocketCallMode: 'every_shot',
  });
  everyAdapter.state.isBreak = false;
  everyAdapter.state.openTable = false;
  everyAdapter.state.groups = ['solids', 'stripes'];
  everyAdapter.state.remainingBalls = [1, 2, 8, 9];
  const evWrongPocket = everyAdapter.evaluateShot({
    balls: fullRack8,
    telemetry: makeTelemetry({
      firstContactBallId: 1,
      pocketedBallIds: [1],
      pocketedBallPockets: { 1: 5 },
    }),
    calledBall: null,
    calledPocket: 2,
  });
  assert.equal(evWrongPocket.foul, false);
  assert.equal(evWrongPocket.rackOver, false);
  assert.equal(evWrongPocket.continueTurn, false);
  assert.equal(evWrongPocket.nextPlayer, 1);

  // Switch back to player 0 and call pocket 4 for ball 2 -> continues turn
  everyAdapter.state.currentPlayer = 0;
  const evRightPocket = everyAdapter.evaluateShot({
    balls: fullRack8,
    telemetry: makeTelemetry({
      firstContactBallId: 2,
      pocketedBallIds: [2],
      pocketedBallPockets: { 2: 4 },
    }),
    calledBall: null,
    calledPocket: 4,
  });
  assert.equal(evRightPocket.foul, false);
  assert.equal(evRightPocket.continueTurn, true);
  assert.equal(evRightPocket.nextPlayer, 0);

  // ============================================================================
  // 14. BOT & HUMAN RULES PARITY (BREAK HEADSTRING, TIMEOUT-ON-BREAK, 3-FOUL, PUSH-OUT)
  // ============================================================================
  const { HEAD_STRING_X } = await import('../core/constants');
  const { isValidCuePlacement } = await import('../core/rack');
  const { getPoolMode } = await import('./index');

  // 14a. Bot opening break with ball-in-hand (e.g. after human break timeout) MUST stay behind HEAD_STRING_X
  for (const variant of ['eightBall', 'nineBall'] as const) {
    const rackBalls = getPoolMode(variant).createQuickPlayRack();
    // Simulate worst-case: cue ball somehow sits past HEAD_STRING_X before bot turn
    const cue = rackBalls.find((b) => b.id === 0)!;
    cue.x = HEAD_STRING_X + 260;
    cue.y = 240;

    // Even if caller passes kitchenOnly: false on a break, botEngine MUST enforce behind HEAD_STRING_X
    const syncPlan = planBotTurn(
      {
        balls: rackBalls,
        gameType: variant,
        botGroup: null,
        difficulty: 'pro',
        isBreak: true,
      },
      { hasBallInHand: true, kitchenOnly: false }
    );
    assert.ok(syncPlan.cuePlacement, `Expected bot break placement for ${variant}`);
    assert.ok(
      syncPlan.cuePlacement.to.x <= HEAD_STRING_X,
      `Bot sync break placement must stay <= HEAD_STRING_X (${syncPlan.cuePlacement.to.x} > ${HEAD_STRING_X})`
    );
    assert.ok(
      syncPlan.cuePlacement.from.x <= HEAD_STRING_X,
      `Bot sync break placement glide start must stay <= HEAD_STRING_X`
    );
    assert.equal(
      isValidCuePlacement(syncPlan.cuePlacement.to.x, syncPlan.cuePlacement.to.y, rackBalls, true),
      true,
      `Bot sync break placement must pass isValidCuePlacement(..., true) for ${variant}`
    );

    const asyncPlan = await planBotTurnAsync(
      {
        balls: rackBalls,
        gameType: variant,
        botGroup: null,
        difficulty: 'pro',
        isBreak: true,
      },
      { hasBallInHand: true, kitchenOnly: false, frameBudgetMs: 0 }
    );
    assert.ok(asyncPlan.cuePlacement, `Expected async bot break placement for ${variant}`);
    assert.ok(
      asyncPlan.cuePlacement.to.x <= HEAD_STRING_X,
      `Bot async break placement must stay <= HEAD_STRING_X`
    );
    assert.equal(
      isValidCuePlacement(asyncPlan.cuePlacement.to.x, asyncPlan.cuePlacement.to.y, rackBalls, true),
      true,
      `Bot async break placement must pass isValidCuePlacement(..., true) for ${variant}`
    );
  }

  // 14b. Non-break kitchenOnly ball-in-hand MUST keep bot behind HEAD_STRING_X
  {
    const midRack = [
      createBall(0, 500, 250),
      createBall(1, 700, 250),
      createBall(8, 820, 250),
      createBall(9, 600, 120),
    ];
    const kitchenPlan = planBotTurn(
      {
        balls: midRack,
        gameType: 'eightBall',
        botGroup: 'solid',
        difficulty: 'pro',
        isBreak: false,
      },
      { hasBallInHand: true, kitchenOnly: true }
    );
    assert.ok(kitchenPlan.cuePlacement, 'Expected kitchen ball-in-hand placement');
    assert.ok(
      kitchenPlan.cuePlacement.to.x <= HEAD_STRING_X,
      `Bot kitchen placement must stay <= HEAD_STRING_X (got ${kitchenPlan.cuePlacement.to.x})`
    );
    assert.equal(
      isValidCuePlacement(
        kitchenPlan.cuePlacement.to.x,
        kitchenPlan.cuePlacement.to.y,
        midRack,
        true
      ),
      true
    );
  }

  // 14c. Championship adapter timeout on opening break preserves isBreak + kitchenOnly and passes turn to bot
  {
    const breakTimeoutAdapter = createRulesEngineAdapter('eightBall', 0);
    assert.equal(breakTimeoutAdapter.state.isBreak, true);
    assert.equal(breakTimeoutAdapter.state.currentPlayer, 0);

    const t1 = breakTimeoutAdapter.recordTimeoutFoul(0);
    assert.equal(t1.threeFoulLoss, false);
    assert.equal(t1.nextPlayer, 1, 'Turn must pass to bot after human break timeout');
    assert.equal(t1.isBreak, true, 'Rack is still unbroken so isBreak must remain true');
    assert.equal(t1.kitchenOnly, true, 'Bot must break from behind headstring after human break timeout');
    assert.equal(breakTimeoutAdapter.state.currentPlayer, 1);
    assert.equal(breakTimeoutAdapter.state.isBreak, true);
    assert.equal(breakTimeoutAdapter.state.ballInHand, 'behind_headstring');
    assert.deepEqual(t1.consecutiveFouls, [1, 0]);

    // Now bot breaks legally and pockets ball 1 -> bot continues with table open, isBreak becomes false
    const botBreakRack = getPoolMode('eightBall').createQuickPlayRack();
    botBreakRack.find((b) => b.id === 1)!.pocketed = true;
    const botBreakRes = breakTimeoutAdapter.evaluateShot({
      balls: botBreakRack,
      telemetry: makeTelemetry({
        firstContactBallId: 1,
        pocketedBallIds: [1],
        pocketedBallPockets: { 1: 2 },
        cushionHitsTotal: 4,
      }),
      calledBall: null,
      calledPocket: null,
    });
    assert.equal(botBreakRes.foul, false);
    assert.equal(botBreakRes.nextPlayer, 1, 'Bot keeps turn after legal break pot');
    assert.equal(breakTimeoutAdapter.state.isBreak, false);

    // 3 consecutive timeout fouls by bot (player 1) -> bot loses identically to human
    const f1 = breakTimeoutAdapter.recordTimeoutFoul(1);
    assert.equal(f1.threeFoulLoss, false);
    assert.equal(f1.isBreak, false);
    assert.equal(f1.kitchenOnly, false);
    const f2 = breakTimeoutAdapter.recordTimeoutFoul(1);
    assert.equal(f2.threeFoulLoss, false);
    const f3 = breakTimeoutAdapter.recordTimeoutFoul(1);
    assert.equal(f3.threeFoulLoss, true, 'Bot must lose on 3 consecutive fouls just like human');
    assert.equal(f3.nextPlayer, 0);
    assert.equal(breakTimeoutAdapter.state.winner, 0);
  }

  // 14d. Championship 9-Ball push-out pass-back syncs currentPlayer back to push-out maker
  {
    const nineAdapter = createRulesEngineAdapter('nineBall', 0);
    const nineRack = getPoolMode('nineBall').createQuickPlayRack();
    // Legal dry break by player 0 -> turn passes to player 1 with pushOutAvailable
    nineAdapter.evaluateShot({
      balls: nineRack,
      telemetry: makeTelemetry({
        firstContactBallId: 1,
        pocketedBallIds: [],
        cushionHitsTotal: 4,
        events: [
          { type: 'cushion_hit', ballA: 2, speed: 200, x: 500, y: 12 },
          { type: 'cushion_hit', ballA: 3, speed: 200, x: 520, y: 488 },
          { type: 'cushion_hit', ballA: 4, speed: 200, x: 988, y: 250 },
          { type: 'cushion_hit', ballA: 5, speed: 200, x: 12, y: 250 },
        ],
      }),
      calledBall: null,
      calledPocket: null,
    });
    assert.equal(nineAdapter.state.currentPlayer, 1);

    // Bot (player 1) plays a push-out -> awaitingPushOutDecision for player 0
    const pushRes = nineAdapter.evaluateShot({
      balls: nineRack,
      telemetry: makeTelemetry({ firstContactBallId: null, railHitAfterContact: false }),
      calledBall: null,
      calledPocket: null,
      isPushOutShot: true,
    });
    assert.equal(pushRes.foul, false);
    assert.equal(pushRes.pushOutRespondPending, true);
    assert.equal(nineAdapter.state.currentPlayer, 0);

    // Human (player 0) passes back -> state.currentPlayer must return to player 1 (bot)
    nineAdapter.resolvePushOutDecision(false);
    assert.equal(nineAdapter.state.currentPlayer, 1);
  }
}

runProgressionIntegrationTests().then(() => {
  console.log('All Championship, Challenge, Events, Clubs, Lucky Spin, Inventory & Bot AI tests passed!');
});

