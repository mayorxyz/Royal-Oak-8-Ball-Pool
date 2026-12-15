import { RuleSet } from '../types';

export function getEightBallRuleSet(stageNumber: number): RuleSet {
  const s = Math.max(1, Math.min(100, Math.round(stageNumber)));

  if (s <= 15) {
    return {
      level: 1,
      levelName: 'L1 · Open Table',
      newRuleBanner: s === 1 ? 'New: No pocket calls · Break behind line, fouls anywhere' : undefined,
      bullets: [
        'No pocket calls required — any legal pot counts.',
        'Opening break places behind the head string; fouls give ball-in-hand anywhere.',
        'Potting the 8-ball early or off the table is an instant loss.',
      ],
      callEight: false,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: false,
      threeFoulsLoss: false,
      scratchOnEightLoss: false,
      bossRaceTo: 1,
    };
  }

  if (s <= 30) {
    return {
      level: 2,
      levelName: 'L2 · Open Cut Rules',
      newRuleBanner: 'New: Legal pots always continue your turn',
      bullets: [
        'Any legal group pot or 8-ball clearance counts in any pocket.',
        'Any foul gives ball-in-hand anywhere on the table.',
        'Potting the 8-ball early or off the table is an instant loss.',
      ],
      callEight: false,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: false,
      threeFoulsLoss: false,
      scratchOnEightLoss: false,
      bossRaceTo: 1,
    };
  }

  if (s <= 45) {
    return {
      level: 3,
      levelName: 'L3 · Ball in Hand',
      newRuleBanner: 'New: Ball-in-hand anywhere after any foul',
      bullets: [
        'Any foul awards ball-in-hand anywhere on the table.',
        'Any legal pot continues your turn — no pocket calls required.',
        'Early 8-ball pot or scratch with the 8 loses.',
      ],
      callEight: false,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: false,
      threeFoulsLoss: false,
      scratchOnEightLoss: false,
      bossRaceTo: 1,
    };
  }

  if (s <= 60) {
    return {
      level: 4,
      levelName: 'L4 · Sharp Clearance',
      newRuleBanner: 'New: Multi-rack boss pressure at stage 50+',
      bullets: [
        'Any legal pot continues your turn until you miss or foul.',
        'Fouls award ball-in-hand anywhere on the table.',
        'Clear your group before pocketing the 8-ball to win.',
      ],
      callEight: false,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: false,
      threeFoulsLoss: false,
      scratchOnEightLoss: false,
      bossRaceTo: s >= 50 ? 2 : 1,
    };
  }

  if (s <= 80) {
    return {
      level: 5,
      levelName: 'L5 · Rail Contact',
      newRuleBanner: 'New: Cushion required after contact on every shot',
      bullets: [
        'After striking your target ball, a ball must reach a cushion or drop.',
        'Every legal pot continues your turn.',
        'Fouls award ball-in-hand anywhere.',
      ],
      callEight: false,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: true,
      threeFoulsLoss: false,
      scratchOnEightLoss: false,
      bossRaceTo: 2,
    };
  }

  const bossRaceTo = 3;
  return {
    level: 6,
    levelName: 'L6 · Tournament Rules',
    newRuleBanner: 'New: 3 consecutive fouls = loss · Scratch on the 8 = loss',
    bullets: [
      'Three consecutive fouls by the same player loses the rack.',
      'Scratching while on the 8-ball loses the rack immediately.',
      `Rail contact required; any legal pot continues your turn; bosses race to ${bossRaceTo} racks.`,
    ],
    callEight: false,
    callEveryShot: false,
    ballInHandAnywhere: true,
    cushionRequired: true,
    threeFoulsLoss: true,
    scratchOnEightLoss: true,
    bossRaceTo,
  };
}

export function getEightBallQuickPlayRuleSet(): RuleSet {
  return {
    level: 5,
    levelName: 'Standard 8-Ball',
    bullets: [
      'Any legal pot continues your turn; fouls give ball-in-hand anywhere.',
      'Cushion required after contact.',
    ],
    callEight: false,
    callEveryShot: false,
    ballInHandAnywhere: true,
    cushionRequired: true,
    threeFoulsLoss: false,
    scratchOnEightLoss: false,
    bossRaceTo: 1,
  };
}
