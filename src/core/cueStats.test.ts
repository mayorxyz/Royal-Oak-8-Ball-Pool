import assert from 'node:assert/strict';
import {
  computeCueGuideMetrics,
  getEffectivePowerMultiplier,
  getEffectiveSpinMultiplier,
} from './cueStats';
import { MAX_SHOT_SPEED, TABLE_HEIGHT } from './constants';
import { createEmptyTelemetry, stepPhysicsFrame, strikeCueBall } from './physics';
import { createBall } from './rack';
import { CUE_SKINS, getCueSkin } from '../data/skins';

function simulateStraightShot(cuePower: number, cueSpin: number, spinX: number, spinY: number, power = 0.75) {
  const cue = createBall(0, 140, TABLE_HEIGHT / 2, 'cue');
  const balls = [cue];
  const tel = createEmptyTelemetry();
  const ev = strikeCueBall(balls, { angle: 0, power, spinX, spinY }, cuePower, cueSpin);
  assert.ok(ev, 'Expected cue strike event');
  const initialSpeed = Math.hypot(cue.vx, cue.vy);
  for (let f = 0; f < 900; f++) {
    const res = stepPhysicsFrame(balls, tel);
    if (!res.active) break;
  }
  return { initialSpeed, finalX: cue.x, finalY: cue.y, offTable: tel.ballOffTable };
}

function simulateHeadOnFollowOrDraw(cueSpin: number, spinY: number) {
  const cue = createBall(0, 220, TABLE_HEIGHT / 2, 'cue');
  const target = createBall(1, 360, TABLE_HEIGHT / 2, 'solid');
  const balls = [cue, target];
  const tel = createEmptyTelemetry();
  strikeCueBall(balls, { angle: 0, power: 0.25, spinX: 0, spinY }, 1, cueSpin);
  for (let f = 0; f < 900; f++) {
    const res = stepPhysicsFrame(balls, tel);
    if (!res.active) break;
  }
  const ballHits = tel.events.filter((e) => e.type === 'ball_hit').length;
  assert.equal(ballHits, 1, 'Expected clean single ball-to-ball collision without rebound');
  return { cueX: cue.x, targetX: target.x, firstContact: tel.firstContactBallId };
}

function simulateRailEnglish(cueSpin: number, spinX: number) {
  // Shoot straight up at the flat top rail (away from the side pocket at x = 500) with side English
  const cue = createBall(0, 300, 220, 'cue');
  const balls = [cue];
  const tel = createEmptyTelemetry();
  strikeCueBall(balls, { angle: -Math.PI / 2, power: 0.6, spinX, spinY: 0 }, 1, cueSpin);
  let reboundVx = 0;
  let reboundVy = 0;
  for (let f = 0; f < 300; f++) {
    const res = stepPhysicsFrame(balls, tel);
    if (tel.cushionHitsTotal > 0 && reboundVy === 0) {
      reboundVx = cue.vx;
      reboundVy = cue.vy;
      break;
    }
    if (!res.active) break;
  }
  const angleDeg = Math.abs((Math.atan2(reboundVx, Math.max(1, reboundVy)) * 180) / Math.PI);
  return { reboundVx, reboundVy, angleDeg };
}

// 1. Validate every cue in CUE_SKINS has valid, working aim, power, and spin attributes
assert.ok(CUE_SKINS.length >= 25, `Expected at least 25 cues, got ${CUE_SKINS.length}`);

const starter = getCueSkin('cue_maple_classic');
const rareAsh = getCueSkin('cue_ash_snooker');
const rareWalnut = getCueSkin('cue_walnut_break');
const epicEbony = getCueSkin('cue_ebony_pro');
const epicPearl = getCueSkin('cue_pearl_phantom');
const legRoyal = getCueSkin('cue_royal_oak');
const legNebula = getCueSkin('cue_galaxy');

for (const cue of CUE_SKINS) {
  assert.ok(cue.aimLength >= 1.0 && cue.aimLength <= 1.8, `${cue.id}: invalid aimLength`);
  assert.ok(cue.power >= 1.0 && cue.power <= 1.3, `${cue.id}: invalid power`);
  assert.ok(cue.spin >= 1.0 && cue.spin <= 1.5, `${cue.id}: invalid spin`);

  const stdGuide = computeCueGuideMetrics({ aimLength: cue.aimLength, isProSetting: false });
  const proGuide = computeCueGuideMetrics({ aimLength: cue.aimLength, isProSetting: true });
  assert.ok(stdGuide.objectPathLength >= 70, `${cue.id}: standard objectPathLength too small`);
  assert.ok(stdGuide.deflectionLength >= 45, `${cue.id}: standard deflectionLength too small`);
  assert.ok(stdGuide.bounceLength >= 80, `${cue.id}: standard bounceLength too small`);
  assert.ok(proGuide.maxGuideDistance >= 340, `${cue.id}: pro maxGuideDistance too small`);
}

// 2. Aim guide scales strictly monotonically across starter -> rare -> epic -> legendary (no 1.35 cap!)
const aimProgression = [starter, rareWalnut, rareAsh, epicEbony, epicPearl, legRoyal, legNebula];
for (let i = 1; i < aimProgression.length; i++) {
  const prev = computeCueGuideMetrics({ aimLength: aimProgression[i - 1].aimLength, isProSetting: false });
  const curr = computeCueGuideMetrics({ aimLength: aimProgression[i].aimLength, isProSetting: false });
  assert.ok(
    curr.objectPathLength > prev.objectPathLength,
    `${aimProgression[i].id} objectPathLength (${curr.objectPathLength}) should exceed ${aimProgression[i - 1].id} (${prev.objectPathLength})`
  );
  assert.ok(
    curr.deflectionLength > prev.deflectionLength,
    `${aimProgression[i].id} deflectionLength (${curr.deflectionLength}) should exceed ${aimProgression[i - 1].id} (${prev.deflectionLength})`
  );
  assert.ok(
    curr.bounceLength > prev.bounceLength,
    `${aimProgression[i].id} bounceLength (${curr.bounceLength}) should exceed ${aimProgression[i - 1].id} (${prev.bounceLength})`
  );

  const prevPro = computeCueGuideMetrics({ aimLength: aimProgression[i - 1].aimLength, isProSetting: true });
  const currPro = computeCueGuideMetrics({ aimLength: aimProgression[i].aimLength, isProSetting: true });
  assert.ok(
    currPro.maxGuideDistance > prevPro.maxGuideDistance,
    `${aimProgression[i].id} pro guide (${currPro.maxGuideDistance}) should exceed ${aimProgression[i - 1].id} (${prevPro.maxGuideDistance})`
  );
}

// Legendary Nebula should have dramatically longer guides than House Maple
const starterGuide = computeCueGuideMetrics({ aimLength: starter.aimLength, isProSetting: false });
const nebulaGuide = computeCueGuideMetrics({ aimLength: legNebula.aimLength, isProSetting: false });
assert.ok(nebulaGuide.objectPathLength >= starterGuide.objectPathLength * 4);
assert.ok(nebulaGuide.bounceLength >= starterGuide.bounceLength * 4);

// 3. Power scales initial shot speed and travel distance monotonically without tunneling
assert.equal(getEffectivePowerMultiplier(1), 1);
const powerProgression = [starter, rareAsh, rareWalnut, legRoyal, legNebula];
let prevSpeed = 0;
let prevDist = 0;
for (const cue of powerProgression) {
  const res = simulateStraightShot(cue.power, 1, 0, 0, 0.55);
  assert.equal(res.offTable, false, `${cue.id}: ball should not leave table`);
  assert.ok(res.initialSpeed > prevSpeed, `${cue.id}: speed must increase with power`);
  assert.ok(res.finalX > prevDist, `${cue.id}: travel distance must increase with power`);
  prevSpeed = res.initialSpeed;
  prevDist = res.finalX;
}
// Full power check for starter (exact MAX_SHOT_SPEED) and max power cue (no tunneling)
const fullStarter = simulateStraightShot(starter.power, 1, 0, 0, 1);
const fullNebula = simulateStraightShot(legNebula.power, 1, 0, 0, 1);
assert.ok(Math.abs(fullStarter.initialSpeed - MAX_SHOT_SPEED) < 1e-6);
assert.ok(fullNebula.initialSpeed > fullStarter.initialSpeed * 1.2);
assert.equal(fullNebula.offTable, false);

// 4. Spin scales follow, draw, and cushion side English monotonically while keeping neutral spin unchanged
assert.equal(getEffectiveSpinMultiplier(1), 1);
const neutralStarter = simulateStraightShot(1, starter.spin, 0, 0, 0.6);
const neutralNebula = simulateStraightShot(1, legNebula.spin, 0, 0, 0.6);
assert.ok(
  Math.abs(neutralStarter.finalX - neutralNebula.finalX) < 1e-6,
  'Neutral spin (0, 0) must be identical regardless of cue spin rating'
);

const spinProgression = [starter, rareAsh, epicEbony, legRoyal, legNebula];
let prevFollowX = -Infinity;
let prevDrawX = Infinity;
let prevEnglishAngle = 0;
const followByCue: Record<string, number> = {};
const drawByCue: Record<string, number> = {};
const englishByCue: Record<string, number> = {};

for (const cue of spinProgression) {
  const follow = simulateHeadOnFollowOrDraw(cue.spin, 1.0);
  assert.equal(follow.firstContact, 1);
  assert.ok(
    follow.cueX > prevFollowX + 5,
    `${cue.id} follow X (${follow.cueX.toFixed(1)}) should advance past ${prevFollowX.toFixed(1)}`
  );
  prevFollowX = follow.cueX;
  followByCue[cue.id] = follow.cueX;

  const draw = simulateHeadOnFollowOrDraw(cue.spin, -1.0);
  assert.equal(draw.firstContact, 1);
  assert.ok(
    draw.cueX < prevDrawX - 5,
    `${cue.id} draw X (${draw.cueX.toFixed(1)}) should pull back past ${prevDrawX.toFixed(1)}`
  );
  prevDrawX = draw.cueX;
  drawByCue[cue.id] = draw.cueX;

  const english = simulateRailEnglish(cue.spin, 1.0);
  assert.ok(
    english.angleDeg > prevEnglishAngle + 0.2,
    `${cue.id} English rebound angle (${english.angleDeg.toFixed(2)}deg) should exceed ${prevEnglishAngle.toFixed(2)}deg`
  );
  prevEnglishAngle = english.angleDeg;
  englishByCue[cue.id] = english.angleDeg;
}

assert.ok(followByCue[legNebula.id] - followByCue[starter.id] > 60, 'Top spin cue must follow much further than starter');
assert.ok(drawByCue[starter.id] - drawByCue[legNebula.id] > 60, 'Top spin cue must draw much further than starter');
assert.ok(englishByCue[legNebula.id] - englishByCue[starter.id] > 2.0, 'Top spin cue must bend cushion English noticeably more than starter');

console.log(`All ${CUE_SKINS.length} cue attribute tests (aim guide, power, follow, draw, side English) passed!`);
