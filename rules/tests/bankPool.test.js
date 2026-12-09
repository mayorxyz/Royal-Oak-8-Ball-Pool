import { selectGame } from '../index.js';
import { assertEqual, assertDeepEqual, runSuite } from './_assert.js';

const game = selectGame('bankPool');

runSuite('bankPool', {
  rackSizes() {
    assertEqual(game.rack().length, 15);
    assertEqual(game.rack({ bank_pool_short_rack: true }).length, 9);
  },
  scratch() {
    const s = game.setup();
    const res = game.resolveShot(s, {
      firstContactBall: 2,
      cueBallPocketed: true,
      calledBall: 2,
      calledPocket: 1,
      pocketedBalls: [{ ball: 2, pocket: 1, cushionsBeforePocket: 1 }],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'behind_headstring');
    assertDeepEqual(res.spotBalls, [2]);
    assertEqual(s.scores[0], -1);
  },
  wrongFirstBall() {
    const s = game.setup();
    const res = game.resolveShot(s, {
      firstContactBall: null,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'wrong_first_ball');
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
  invalidKickAndWin() {
    const s = game.setup({ config: { bank_pool_short_rack: true } });
    // Kick shot does not score and spots ball without foul
    const kickRes = game.resolveShot(s, {
      firstContactBall: 3,
      calledBall: 3,
      calledPocket: 0,
      isKickShot: true,
      pocketedBalls: [{ ball: 3, pocket: 0, cushionsBeforePocket: 1 }],
    });
    assertEqual(kickRes.foul, false);
    assertDeepEqual(kickRes.spotBalls, [3]);
    assertEqual(kickRes.nextPlayer, 1);

    // Valid bank to win short rack (target 5)
    s.scores = [4, 0];
    s.currentPlayer = 0;
    const winRes = game.resolveShot(s, {
      firstContactBall: 3,
      calledBall: 3,
      calledPocket: 0,
      pocketedBalls: [{ ball: 3, pocket: 0, cushionsBeforePocket: 1 }],
    });
    assertEqual(winRes.foul, false);
    assertEqual(winRes.gameOver, true);
    assertEqual(winRes.winner, 0);
  },
  lossByThreeConsecutiveFouls() {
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
