import { selectGame } from '../index.js';
import { assertEqual, runSuite } from './_assert.js';

const game = selectGame('cutthroat');

runSuite('cutthroat', {
  rackLayout() {
    const r = game.rack();
    assertEqual(r.length, 15);
    assertEqual(r[0], 1);
    assertEqual(r[10], 6);
    assertEqual(r[14], 11);
  },
  scratch() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 6,
      cueBallPocketed: true,
      pocketedBalls: [1],
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'anywhere');
    assertEqual(s.remainingBalls.includes(1), false, 'own ball stays down');
    assertEqual(res.nextPlayer, 1);
  },
  wrongFirstBall() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: null,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'wrong_first_ball');
  },
  noCushion() {
    const s = game.setup();
    s.isBreak = false;
    const res = game.resolveShot(s, {
      firstContactBall: 6,
      cushionAfterContact: false,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'no_cushion');
  },
  winAndElimination() {
    const s = game.setup();
    s.isBreak = false;
    s.remainingBalls = [1, 6, 11];
    // Player 0 eliminates Player 1 (ball 6)
    const r1 = game.resolveShot(s, {
      firstContactBall: 6,
      pocketedBalls: [6],
    });
    assertEqual(s.eliminated[1], true);
    assertEqual(r1.gameOver, false);
    // Player 0 eliminates Player 2 (ball 11) and wins
    const r2 = game.resolveShot(s, {
      firstContactBall: 11,
      pocketedBalls: [11],
    });
    assertEqual(s.eliminated[2], true);
    assertEqual(r2.gameOver, true);
    assertEqual(r2.winner, 0);
  },
  lossByOwnBallsEliminated() {
    const s = game.setup();
    s.isBreak = false;
    s.remainingBalls = [1, 6];
    s.eliminated = [false, false, true];
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      pocketedBalls: [1],
    });
    assertEqual(s.eliminated[0], true);
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 1, 'last surviving player wins');
  },
  threeConsecutiveFouls() {
    const s = game.setup();
    s.isBreak = false;
    game.resolveShot(s, { firstContactBall: null });
    s.currentPlayer = 0;
    game.resolveShot(s, { firstContactBall: null });
    s.currentPlayer = 0;
    const res = game.resolveShot(s, { firstContactBall: null });
    assertEqual(res.foul, true);
    assertEqual(s.fouls[0], 3);
    assertEqual(res.gameOver, false, 'default cutthroat has no 3-foul elimination');

    const sFlag = game.setup({ config: { cutthroat_three_foul_eliminates: true } });
    sFlag.isBreak = false;
    game.resolveShot(sFlag, { firstContactBall: null });
    sFlag.currentPlayer = 0;
    game.resolveShot(sFlag, { firstContactBall: null });
    sFlag.currentPlayer = 0;
    const resFlag = game.resolveShot(sFlag, { firstContactBall: null });
    assertEqual(resFlag.foulType, 'three_consecutive_fouls');
    assertEqual(sFlag.eliminated[0], true);
  },
});
