import { selectGame } from '../index.js';
import { assertEqual, assertDeepEqual, runSuite } from './_assert.js';

const game = selectGame('onePocket');

runSuite('onePocket', {
  scratch() {
    const s = game.setup();
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      cueBallPocketed: true,
      pocketedBalls: [{ ball: 3, pocket: 0 }],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'behind_headstring');
    assertDeepEqual(res.spotBalls, [3]);
    assertEqual(s.scores[0], -1, 'owes 1 ball');
  },
  wrongFirstBall() {
    const s = game.setup();
    const res = game.resolveShot(s, {
      firstContactBall: null,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'wrong_first_ball');
    assertEqual(res.ballInHand, false);
  },
  noCushion() {
    const s = game.setup();
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      cushionAfterContact: false,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'no_cushion');
  },
  win() {
    const s = game.setup({ playerPockets: [0, 5] });
    s.scores = [7, 2];
    const res = game.resolveShot(s, {
      firstContactBall: 4,
      pocketedBalls: [{ ball: 4, pocket: 0 }],
    });
    assertEqual(res.foul, false);
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 0);
  },
  lossByOpponentScoring() {
    const s = game.setup({ playerPockets: [0, 5] });
    s.scores = [2, 7];
    const res = game.resolveShot(s, {
      firstContactBall: 4,
      pocketedBalls: [{ ball: 4, pocket: 5 }],
    });
    assertEqual(res.foul, false);
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 1, 'potting in opponent pocket gives them the win');
  },
  threeConsecutiveFouls() {
    const s = game.setup();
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
