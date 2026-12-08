import assert from 'node:assert/strict';
import { BALL_SET_SKINS, CUE_SKINS, TABLE_SKINS, getPrice } from '../data/skins';
import { ECONOMY_CONFIG } from './config';
import {
  avgEarnPerMatch,
  entryFee,
  getReferenceEarn,
  isTierUnlocked,
  itemPrice,
  matchPayout,
  matchPrize,
  matchReward,
  rarityPosition,
  stageReward,
  statFactor,
} from './formulas';
import { runEconomySimulation } from './simulate';

// 1. avgEarnPerMatch & referenceEarn
const expectedMed =
  0.5 * 50 + 0.5 * 50 * 0.25 + (3 * 5 + 0.1 * 20); // 25 + 6.25 + 17 = 48.25
assert.equal(avgEarnPerMatch('medium'), expectedMed);
assert.equal(getReferenceEarn(), expectedMed);

// 2. statFactor
assert.equal(statFactor({ aimLength: 1.0, power: 1.0, spin: 1.0 }), 1);
assert.ok(
  Math.abs(statFactor({ aimLength: 1.65, power: 1.16, spin: 1.35 }) - 1.8) < 1e-9
);

// 3. rarityPosition
assert.equal(rarityPosition(1, 1), 0.5);
assert.equal(rarityPosition(1, 4), 0);
assert.equal(rarityPosition(4, 4), 1);
assert.ok(Math.abs(rarityPosition(2, 3) - 0.5) < 1e-9);

// 4. itemPrice & rounding
assert.equal(
  itemPrice({ rarity: 'common', tierRank: 1, countInRarity: 1 }),
  0
);
const rareMinPrice = itemPrice({ rarity: 'rare', tierRank: 1, countInRarity: 4 });
assert.equal(rareMinPrice % ECONOMY_CONFIG.roundTo, 0);
assert.ok(rareMinPrice > 0);

// 5. Strict price ordering within every skin category
for (const [label, list] of [
  ['cues', CUE_SKINS],
  ['tables', TABLE_SKINS],
  ['balls', BALL_SET_SKINS],
] as const) {
  for (let i = 1; i < list.length; i++) {
    const prev = getPrice(list[i - 1]);
    const curr = getPrice(list[i]);
    assert.ok(
      curr > prev,
      `${label}: expected ${list[i].id} (${curr}) > ${list[i - 1].id} (${prev})`
    );
  }
}

// 6. matchReward & matchPayout
const winRes = matchReward('win', 'medium', {
  ballsPotted: 7,
  cleanClearance: true,
  breakAndRun: true,
});
assert.equal(winRes.base, 50);
assert.equal(winRes.bonuses, 7 * 5 + 20 + 15);
assert.equal(winRes.total, 50 + 70);

const lossRes = matchReward('loss', 'medium', {
  ballsPotted: 5,
  cleanClearance: true,
});
assert.equal(lossRes.base, Math.round(50 * 0.25));
assert.equal(lossRes.bonuses, 0);

assert.equal(entryFee('medium'), 100);
assert.equal(matchPrize('medium'), 180);
assert.equal(
  matchPayout('win', 'medium', { ballsPotted: 2 }).prize,
  180
);
assert.equal(
  matchPayout('loss', 'medium', { ballsPotted: 2 }).prize,
  0
);

// 7. stageReward
assert.equal(stageReward(1, 0, true), 0);
assert.equal(stageReward(1, 1, true), 100);
assert.equal(stageReward(1, 2, true), 150);
assert.equal(stageReward(1, 3, true), 200);
assert.equal(stageReward(2, 3, true), 400);
assert.equal(stageReward(2, 3, false), 100);

// 8. isTierUnlocked
assert.equal(isTierUnlocked(179, 'easy'), false);
assert.equal(isTierUnlocked(180, 'easy'), true);
assert.equal(isTierUnlocked(299, 'medium'), false);
assert.equal(isTierUnlocked(300, 'medium'), true);
assert.equal(isTierUnlocked(479, 'hard'), false);
assert.equal(isTierUnlocked(480, 'hard'), true);
assert.equal(isTierUnlocked(719, 'pro'), false);
assert.equal(isTierUnlocked(720, 'pro'), true);

// 9. Simulator check
const sim = runEconomySimulation({ playersPerProfile: 30, days: 60 });
const baseline = sim.profiles.find((p) => p.winRate === 0.5 && p.matchesPerDay === 15);
assert.ok(baseline, 'Expected baseline 0.5/15 profile');
console.log('Formula tests passed!');
console.log('Baseline (0.5 WR, 15/day):', {
  coinsPerDay: baseline.coinsEarnedPerDay,
  rare: baseline.daysToFirstRare,
  epic: baseline.daysToFirstEpic,
  legendary: baseline.daysToFirstLegendary,
  buyAll: baseline.daysToBuyAll,
  warnings: sim.warnings,
});
