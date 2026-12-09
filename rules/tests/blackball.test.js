import { selectGame } from '../index.js';
import { assertEqual, runSuite } from './_assert.js';

const game = selectGame('blackball');

function dryBreak(state) {
  return game.resolveShot(state, {
    shotType: 'break',
    firstContactBall: 1,
    breakCushionCount: 4,
    pocketedBalls: [],
  });
}

runSuite('blackball', {
  scratchGivesTwoVisits() {
    const s = game.setup();
    dryBreak(s);
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      cueBallPocketed: true,
      cushionAfterContact: true,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'cue_ball_pocketed');
    assertEqual(res.ballInHand, 'behind_headstring');
    assertEqual(s.remainingVisits, 2, 'opponent receives 2 visits');
    assertEqual(res.nextPlayer, 0);
  },
  wrongFirstBall() {
    const s = game.setup();
    dryBreak(s);
    s.currentPlayer = 0;
    s.openTable = false;
    s.groups = ['yellows', 'reds'];
    const res = game.resolveShot(s, {
      firstContactBall: 2, // red, not yellow
      cushionAfterContact: true,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'wrong_first_ball');
  },
  noCushion() {
    const s = game.setup();
    dryBreak(s);
    const res = game.resolveShot(s, {
      firstContactBall: 2,
      cushionAfterContact: false,
    });
    assertEqual(res.foul, true);
    assertEqual(res.foulType, 'no_cushion');
  },
  win() {
    const s = game.setup();
    s.isBreak = false;
    s.openTable = false;
    s.groups = ['reds', 'yellows'];
    s.remainingBalls = [8, 9, 10];
    const res = game.resolveShot(s, {
      firstContactBall: 8,
      pocketedBalls: [{ ball: 8, pocket: 0 }],
    });
    assertEqual(res.foul, false);
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 0);
  },
  lossOfFrame() {
    const s = game.setup();
    s.isBreak = false;
    s.openTable = false;
    s.groups = ['reds', 'yellows'];
    s.remainingBalls = [1, 8, 9];
    const res = game.resolveShot(s, {
      firstContactBall: 1,
      pocketedBalls: [{ ball: 8, pocket: 0 }],
    });
    assertEqual(res.gameOver, true);
    assertEqual(res.winner, 1, 'potting black early loses frame');
  },
  threeConsecutiveFouls() {
    // Standard Blackball does not end on 3 fouls; optional flag enables 3-foul loss
    const sDefault = game.setup();
    sDefault.isBreak = false;
    game.resolveShot(sDefault, { firstContactBall: null });
    sDefault.currentPlayer = 0;
    game.resolveShot(sDefault, { firstContactBall: null });
    sDefault.currentPlayer = 0;
    const resDefault = game.resolveShot(sDefault, { firstContactBall: null });
    assertEqual(resDefault.foul, true);
    assertEqual(resDefault.gameOver, false);

    const sFlagged = game.setup({ config: { blackball_three_foul_loss: true } });
    sFlagged.isBreak = false;
    game.resolveShot(sFlagged, { firstContactBall: null });
    sFlagged.currentPlayer = 0;
    game.resolveShot(sFlagged, { firstContactBall: null });
    sFlagged.currentPlayer = 0;
    const resFlagged = game.resolveShot(sFlagged, { firstContactBall: null });
    assertEqual(resFlagged.foulType, 'three_consecutive_fouls');
    assertEqual(resFlagged.gameOver, true);
    assertEqual(resFlagged.winner, 1);
  },
});
