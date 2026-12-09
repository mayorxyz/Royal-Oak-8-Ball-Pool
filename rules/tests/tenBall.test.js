import { selectGame } from '../index.js';
import { assertEqual, assertDeepEqual, runSuite } from './_assert.js';

const game = selectGame('tenBall');

runSuite('tenBall', {
  rackLayout() {
    const r = game.rack();
    assertEqual(r.length, 10);
    assertEqual(r[0], 1, '1 at apex');
    assertEqual(r[4], 10, '10 in center');
  },
  scratch() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      cueBallPocketed: true,
      pocketedBalls: [{ ball: 10, pocket: 1 }],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'anywhere');
    assertDeepEqual(res.spotBalls, [10]);
  },
  wrongFirstBall() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 4,
      cushionAfterContact: true,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'wrong_first_ball');
  },
  noCushion() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      cushionAfterContact: false,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'no_cushion');
  },
  flukeAndEarly10Spot() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      calledBall: 1,
      calledPocket: 0,
      pocketedBalls: [{ ball: 10, pocket: 2 }],
      cushionAfterContact: true,
    });
    assertEqual(res.foul, false);
    assertEqual(res.gameOver, false);
    assertDeepEqual(res.spotBalls, [10], 'early 10 spots');
    assertEqual(res.nextPlayer, 1, 'unmade call ends turn without BIH');
    assertEqual(res.ballInHand, false);
  },
  win() {
    const s = game.setup();
    s.isBreak = false;
    s.remainingBalls = [10];
    const res = game.resolveShot(s, {
      firstContactBall: 10,
      calledBall: 10,
      calledPocket: 3,
      pocketedBalls: [{ ball: 10, pocket: 3 }],
    });
    assertEqual(res.foul, false);
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 0);
  },
  lossAndThreeConsecutiveFouls() {
    const s = game.setup();
    s.isBreak = false;
    game.resolveShot(s, { firstContactBall: null });
    s.currentPlayer = 0;
    game.resolveShot(s, { firstContactBall: null });
    s.currentPlayer = 0;
    const res = game.resolveShot(s, { firstContactBall: null });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'three_consecutive_fouls');
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 1);
  },
});
