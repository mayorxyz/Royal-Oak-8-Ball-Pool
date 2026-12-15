import { selectGame } from '../index.js';
import { assertEqual, runSuite } from './_assert.js';

const game = selectGame('eightBall');

function dryBreak(state) {
  return game.resolveShot(state, {
    shotType: 'break',
    firstContactBall: 1,
    breakCushionCount: 4,
    pocketedBalls: [],
  });
}

runSuite('eightBall', {
  rackLayout() {
    const r = game.rack();
    assertEqual(r.length, 15);
    assertEqual(r[4], 8, '8-ball must be in center');
    const c1 = r[10] <= 7 ? 'solid' : 'stripe';
    const c2 = r[14] <= 7 ? 'solid' : 'stripe';
    assertEqual(c1 !== c2, true, 'back corners must have one solid and one stripe');
  },
  scratch() {
    const s = game.setup();
    dryBreak(s);
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      cueBallPocketed: true,
      cushionAfterContact: true,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'anywhere');
    assertEqual(res.nextPlayer, 0);
  },
  wrongFirstBall() {
    const s = game.setup();
    dryBreak(s);
    s.openTable = false;
    s.groups = ['stripes', 'solids']; // Player 1 has solids (1-7)
    const res = game.resolveShot(s, {
      firstContactBall: 9,
      cushionAfterContact: true,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'wrong_first_ball');
    assertEqual(res.ballInHand, 'anywhere');
  },
  noCushion() {
    const s = game.setup();
    dryBreak(s);
    const res = game.resolveShot(s, {
      firstContactBall: 2,
      cushionAfterContact: false,
      pocketedBalls: [],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'no_cushion');
  },
  win() {
    const s = game.setup();
    s.isBreak = false;
    s.openTable = false;
    s.groups = ['solids', 'stripes'];
    s.remainingBalls = [8, 9, 10];
    const res = game.resolveShot(s, {
      firstContactBall: 8,
      calledBall: 8,
      calledPocket: 0,
      pocketedBalls: [{ ball: 8, pocket: 0 }],
    });
    assertEqual(res.foul, false);
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 0);
    assertEqual(game.checkWin(s).winner, 0);
  },
  lastGroupBallPot() {
    const s = game.setup();
    dryBreak(s);
    s.currentPlayer = 0;
    s.openTable = false;
    s.groups = ['solids', 'stripes'];
    s.remainingBalls = [2, 8, 9];
    const res = game.resolveShot(s, {
      firstContactBall: 2,
      calledBall: 2,
      calledPocket: 2,
      pocketedBalls: [{ ball: 2, pocket: 2 }],
    });
    assertEqual(res.foul, false, 'potting last group ball must not be a wrong-first-ball foul');
    assertEqual(res.nextPlayer, 0);
  },
  lossOfGameEarly8() {
    const s = game.setup();
    s.isBreak = false;
    s.openTable = false;
    s.groups = ['solids', 'stripes'];
    s.remainingBalls = [1, 8, 9];
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      calledBall: 8,
      calledPocket: 0,
      pocketedBalls: [
        { ball: 1, pocket: 1 },
        { ball: 8, pocket: 0 },
      ],
    });
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 1, 'potting 8 + last group ball same stroke loses');
  },
  threeConsecutiveFouls() {
    const s = game.setup();
    s.isBreak = false;
    s.currentPlayer = 0;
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
