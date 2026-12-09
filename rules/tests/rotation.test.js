import { selectGame } from '../index.js';
import { assertEqual, assertDeepEqual, runSuite } from './_assert.js';

const game = selectGame('rotation');

runSuite('rotation', {
  rackLayout() {
    const r = game.rack();
    assertEqual(r.length, 15);
    assertEqual(r[0], 1, '1 at apex');
    assertEqual(r[4], 15, '15 in center');
    assertEqual(r[10], 2, '2 at back corner');
    assertEqual(r[14], 3, '3 at back corner');
  },
  scratch() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      cueBallPocketed: true,
      pocketedBalls: [1],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'behind_headstring');
    assertDeepEqual(res.spotBalls, [1]);
    assertEqual(s.scores[0], 0, 'no point penalty on foul');
  },
  wrongFirstBall() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 5,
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
  winAnd60TieBonus() {
    const s = game.setup();
    s.isBreak = false;
    s.scores = [50, 40];
    s.remainingBalls = [11, 12];
    const winRes = game.resolveShot(s, {
      firstContactBall: 11,
      pocketedBalls: [11],
    });
    assertEqual(winRes.foul, false);
    assertEqual(winRes.gameOver, true);
    assertEqual(winRes.winner, 0);

    // 60-60 tie bonus
    const tie = game.setup();
    tie.isBreak = false;
    tie.scores = [45, 60];
    tie.remainingBalls = [15];
    const tieRes = game.resolveShot(tie, {
      firstContactBall: 15,
      pocketedBalls: [15],
    });
    assertEqual(tieRes.gameOver, true);
    assertEqual(tieRes.winner, 0, 'last legal potter gets bonus point at 60-60');
  },
  lossByThreeConsecutiveFouls() {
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
