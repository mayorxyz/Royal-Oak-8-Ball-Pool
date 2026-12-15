import { selectGame } from '../index.js';
import { assertEqual, assertDeepEqual, runSuite } from './_assert.js';

const game = selectGame('9-ball');

runSuite('nineBall', {
  rackLayout() {
    const r = game.rack();
    assertEqual(r.length, 9);
    assertEqual(r[0], 1, '1 at apex');
    assertEqual(r[4], 9, '9 in center');
  },
  scratch() {
    const s = game.setup();
    const res = game.resolveShot(s, {
      shotType: 'break',
      firstContactBall: 1,
      breakCushionCount: 4,
      cueBallPocketed: true,
      pocketedBalls: [9],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'anywhere');
    assertDeepEqual(res.spotBalls, [9], '9 spots on break foul');
    assertEqual(res.nextPlayer, 1);
  },
  wrongFirstBall() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 3,
      cushionAfterContact: true,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'wrong_first_ball');
    assertEqual(res.ballInHand, 'anywhere');
  },
  noCushion() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      cushionAfterContact: false,
      pocketedBalls: [],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'no_cushion');
  },
  lowestBallPot() {
    const s = game.setup();
    s.isBreak = false;
    s.remainingBalls = [1, 2, 9];
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      pocketedBalls: [{ ball: 1, pocket: 3 }],
    });
    assertEqual(res.foul, false, 'potting lowest ball must not be a wrong-first-ball foul');
    assertEqual(res.nextPlayer, 0);
  },
  winOnCombo() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      pocketedBalls: [{ ball: 9, pocket: 2 }],
    });
    assertEqual(res.foul, false);
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 0);
  },
  lossOfGameAndThreeConsecutiveFouls() {
    const s = game.setup();
    s.isBreak = false;
    game.resolveShot(s, { firstContactBall: null });
    s.currentPlayer = 0;
    const warn = game.resolveShot(s, { firstContactBall: null });
    assertEqual(warn.message.includes('Warning'), true);
    s.currentPlayer = 0;
    const res = game.resolveShot(s, { firstContactBall: null });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'three_consecutive_fouls');
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 1);
  },
});
