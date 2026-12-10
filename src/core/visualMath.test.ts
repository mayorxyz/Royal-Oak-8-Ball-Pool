import assert from 'node:assert/strict';
import {
  createIdentityMat3,
  orthonormalizeMat3InPlace,
  rotateMat3AxisAngleInPlace,
} from './ballOrientation';
import { BALL_RADIUS, TABLE_HEIGHT, TABLE_WIDTH } from './constants';
import { createEmptyTelemetry, stepPhysicsFrame, strikeCueBall } from './physics';
import { createBall } from './rack';
import { makeSphereRenderer } from '../data/ballDesigns';
import { CUE_SKINS } from '../data/skins';
import { getCueTexture } from '../data/skinTextures';
import { eightBallMode } from '../modes/eightBall';
import { computeCueLightingProfile } from '../render/cue';
import { traceAimRay } from '../render/guideRenderer';

function assertMat3Orthonormal(m: number[], label: string): void {
  assert.equal(m.length, 9, `${label}: expected 9 elements`);
  // Row lengths = 1
  for (let r = 0; r < 3; r++) {
    const len = Math.hypot(m[r * 3], m[r * 3 + 1], m[r * 3 + 2]);
    assert.ok(Math.abs(len - 1) < 1e-4, `${label}: row ${r} length ${len} != 1`);
  }
  // Pairwise dot products = 0
  const d01 = m[0] * m[3] + m[1] * m[4] + m[2] * m[5];
  const d02 = m[0] * m[6] + m[1] * m[7] + m[2] * m[8];
  const d12 = m[3] * m[6] + m[4] * m[7] + m[5] * m[8];
  assert.ok(Math.abs(d01) < 1e-4, `${label}: dot01=${d01}`);
  assert.ok(Math.abs(d02) < 1e-4, `${label}: dot02=${d02}`);
  assert.ok(Math.abs(d12) < 1e-4, `${label}: dot12=${d12}`);
  // Determinant = +1
  const det =
    m[0] * (m[4] * m[8] - m[5] * m[7]) -
    m[1] * (m[3] * m[8] - m[5] * m[6]) +
    m[2] * (m[3] * m[7] - m[4] * m[6]);
  assert.ok(Math.abs(det - 1) < 1e-4, `${label}: det=${det}`);
}

// 1. Every racked ball starts with a distinct orthonormal 3x3 orientation
const rack = eightBallMode.createQuickPlayRack();
const orientationKeys = new Set<string>();
for (const b of rack) {
  assertMat3Orthonormal(b.orientation, `rack ball #${b.id}`);
  const sig = b.orientation.map((v) => v.toFixed(3)).join(',');
  orientationKeys.add(sig);
}
assert.equal(orientationKeys.size, rack.length, 'Every racked ball must start with a unique orientation');

// 2. Roll physics updates orientation cleanly and stays orthonormal over hundreds of substeps
const simBalls = [createBall(0, 220, 250, 'cue'), createBall(1, 680, 250, 'solid')];
const startOrient = [...simBalls[0].orientation];
const tel = createEmptyTelemetry();
strikeCueBall(simBalls, { angle: 0.02, power: 0.85, spinX: 0.8, spinY: -0.6 });
for (let f = 0; f < 300; f++) {
  const res = stepPhysicsFrame(simBalls, tel);
  if (!res.active) break;
}
assertMat3Orthonormal(simBalls[0].orientation, 'cue ball after spin + roll');
assert.ok(
  simBalls[0].orientation.some((v, idx) => Math.abs(v - startOrient[idx]) > 0.05),
  'Cue ball orientation must change meaningfully during motion'
);

// Verify axis (-vy, vx, 0): rolling in +X rotates +Z top toward +X around +Y
const rollTest = createIdentityMat3();
rotateMat3AxisAngleInPlace(rollTest, 0, 1, 0, Math.PI / 2);
// R_y(pi/2) rotates (0, 0, 1) -> (1, 0, 0)
const tx = rollTest[2], ty = rollTest[5], tz = rollTest[8];
assert.ok(Math.abs(tx - 1) < 1e-6 && Math.abs(ty) < 1e-6 && Math.abs(tz) < 1e-6);
orthonormalizeMat3InPlace(rollTest);
assertMat3Orthonormal(rollTest, 'orthonormalized rotation');

// 3. Sphere renderer 3x3 rotation sampling (front Lon=0 green vs back Lon=+/-PI blue)
const sw = 64;
const sh = 32;
const srcImg = {
  width: sw,
  height: sh,
  data: new Uint8ClampedArray(sw * sh * 4),
} as unknown as ImageData;
for (let y = 0; y < sh; y++) {
  for (let x = 0; x < sw; x++) {
    const i = (y * sw + x) * 4;
    const isFrontHalf = x >= sw * 0.25 && x < sw * 0.75;
    srcImg.data[i] = isFrontHalf ? 20 : 220;
    srcImg.data[i + 1] = isFrontHalf ? 210 : 30;
    srcImg.data[i + 2] = isFrontHalf ? 40 : 230;
    srcImg.data[i + 3] = 255;
  }
}
const renderer = makeSphereRenderer(srcImg, 24);
const centerOff = (12 * 24 + 12) * 4;

const frontOut = renderer.render(createIdentityMat3());
assert.ok(frontOut.data[centerOff + 1] > 180, 'Identity matrix must sample front green hemisphere');

const flippedY = createIdentityMat3();
rotateMat3AxisAngleInPlace(flippedY, 0, 1, 0, Math.PI);
const backOut = renderer.render(flippedY);
assert.ok(backOut.data[centerOff] > 180 && backOut.data[centerOff + 2] > 180, 'PI rotation around Y must sample opposite magenta hemisphere');

// 4. Aim raycaster: full table reach, ball hit, cushion normal, and pocket rim hit
const cue = createBall(0, 40, TABLE_HEIGHT - 40, 'cue');
const farCornerBall = createBall(5, TABLE_WIDTH - 40, 40, 'solid');

const uncappedHit = traceAimRay(
  cue,
  Math.atan2(farCornerBall.y - cue.y, farCornerBall.x - cue.x),
  [cue, farCornerBall],
  2600
);
assert.ok(uncappedHit.hitBall && uncappedHit.hitBall.id === 5, 'Uncapped aim ray must reach object ball beyond 880px');
assert.ok(uncappedHit.distance > 950, `Expected ray distance > 950px, got ${uncappedHit.distance}`);

const cappedHit = traceAimRay(
  cue,
  Math.atan2(farCornerBall.y - cue.y, farCornerBall.x - cue.x),
  [cue, farCornerBall],
  340
);
assert.equal(cappedHit.hitBall, null, 'Pro capped ray (340px) must stop before distant ball');
assert.ok(Math.abs(cappedHit.distance - 340) < 1e-4);

// Cushion hit inward normal check (aim straight at bottom rail)
const wallHit = traceAimRay(cue, Math.PI / 2, [cue], 2600);
assert.equal(wallHit.hitWall, true);
assert.equal(wallHit.hitPocket, null);
assert.ok(wallHit.wallNy < -0.95, `Bottom rail hit must return upward inward normal, got ${wallHit.wallNy}`);
assert.ok(Math.abs(wallHit.ghostY - (TABLE_HEIGHT - BALL_RADIUS)) < 0.25);

// Pocket rim hit check (aim directly into Top-Middle pocket at (500, -10))
const midCue = createBall(0, TABLE_WIDTH * 0.5, TABLE_HEIGHT * 0.5, 'cue');
const pocketHit = traceAimRay(midCue, -Math.PI / 2, [midCue], 2600);
assert.ok(pocketHit.hitPocket && pocketHit.hitPocket.id === 1, 'Straight shot at side pocket must detect pocket hit');

// 5. Cue stick world-light 3D cylindrical lighting profile across aim quadrants
const lightRight = computeCueLightingProfile(0);
const lightLeft = computeCueLightingProfile(Math.PI);
assert.ok(lightRight.localLightY < 0, 'Aiming right (0 rad) must light sprite top (-Y)');
assert.ok(lightRight.specularT < 0, 'Aiming right must put specular streak on upper side');
assert.ok(lightRight.topShadowAlpha < lightRight.bottomShadowAlpha);

assert.ok(lightLeft.localLightY > 0, 'Aiming left (pi rad) must flip lighting to sprite bottom (+Y) to stay world-top-lit');
assert.ok(lightLeft.specularT > 0, 'Aiming left must shift specular streak to sprite bottom (+Y)');
assert.ok(lightLeft.bottomShadowAlpha < lightLeft.topShadowAlpha);

assert.ok(Math.abs(lightRight.specularT + lightLeft.specularT) < 1e-6, 'Opposite aim angles must mirror specular position');
assert.ok(Math.abs(lightRight.topShadowAlpha - lightLeft.bottomShadowAlpha) < 1e-6);

// Peak perpendicular alignment (-pi/4 vs +3pi/4)
const lightUpRight = computeCueLightingProfile(-Math.PI / 4);
const lightDownLeft = computeCueLightingProfile((3 * Math.PI) / 4);
assert.ok(lightUpRight.specularT < -0.4);
assert.ok(lightDownLeft.specularT > 0.4);

// 6. All cue skins have valid optical texture definitions
for (const cueSkin of CUE_SKINS) {
  const tex = getCueTexture(cueSkin.id);
  assert.ok(tex.gloss >= 0 && tex.gloss <= 1, `${cueSkin.id}: invalid gloss`);
  assert.ok(tex.edgeShade >= 0 && tex.edgeShade <= 1, `${cueSkin.id}: invalid edgeShade`);
}
assert.equal(getCueTexture('cue_dragon_scale').clearcoat, true);
assert.equal(getCueTexture('cue_marble_palace').jointRing, 'brass');

console.log('All 3D ball rolling, sphere projection, aim raycaster, and 3D cue lighting tests passed!');
