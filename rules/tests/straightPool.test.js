import { selectGame } from '../index.js';
import { assertEqual, assertDeepEqual, runSuite } from './_assert.js';

const game = selectGame('14.1');

runSuite('straightPool', {
  rackLayout() {
    const r = game.rack();
    assertEqual(r.length, 15);
    assertEqual(r[10], 5, '5 at back-left corner');
    assertEqual(r[14], 1, '1 at back-right corner');
  },
  scratch() {
    const s = game.setup();
    s.isOpeningBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 2,
      cueBallPocketed: true,
      pocketedBalls: [{ ball: 2, pocket: 0 }],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'behind_headstring');
    assertDeepEqual(res.spotBalls, [2]);
    assertEqual(s.scores[0], -1);
  },
  wrongFirstBall() {
    const s = game.setup();
    s.isOpeningBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: null,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'wrong_first_ball');
    assertEqual(res.ballInHand, false, 'non-scratch foul shoots as-is');
    assertEqual(s.scores[0], -1);
  },
  noCushion() {
    const s = game.setup();
    s.isOpeningBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 3,
      cushionAfterContact: false,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'no_cushion');
  },
  winAndRerack() {
    const s = game.setup({ targetScore: 5 });
    s.isOpeningBreak = false;
    s.scores = [4, 0];
    s.remainingBalls = [4, 7];
    const res = game.resolveShot(s, {
      firstContactBall: 4,
      calledBall: 4,
      calledPocket: 1,
      pocketedBalls: [{ ball: 4, pocket: 1 }],
    });
    assertEqual(res.foul, false);
    assertEqual(s.scores[0], 5);
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 0);
  },
  lossOfPointsOnOpeningBreakFoul() {
    const s = game.setup();
    const res = game.resolveShot(s, {
      shotType: 'break',
      firstContactBall: 1,
      breakCueBallCushion: false,
      breakCushionCount: 1,
    });
    assertEqual(res.foul, true);
    assertEqual(s.scores[0], -2, 'opening break foul is -2 pts');
  },
  threeConsecutiveFouls() {
    const s = game.setup();
    s.isOpeningBreak = false;
    game.resolveShot(s, { firstContactBall: null });
    s.currentPlayer = 0;
    game.resolveShot(s, { firstContactBall: null });
    s.currentPlayer = 0;
    const res = game.resolveShot(s, { firstContactBall: null });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'three_consecutive_fouls');
    assertEqual(s.scores[0], -18, '3 fouls = -1, -1, -16 (-18 total)');
    assertEqual(s.fouls[0], 0, 'streak clears after 3-foul penalty');
    assertEqual(s.remainingBalls.length, 15, 're-racked');
  },
});
