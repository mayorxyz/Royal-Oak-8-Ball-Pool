import { RuleSet } from '../types';

export function getNineBallRuleSet(stageNumber: number): RuleSet {
  const s = Math.max(1, Math.min(100, Math.round(stageNumber)));

  if (s <= 15) {
    return {
      level: 1,
      levelName: 'L1 · Rotation Basics',
      newRuleBanner: s === 1 ? 'New: Hit lowest ball first · 9 on break or combo wins' : undefined,
      bullets: [
        'Always strike the lowest-numbered ball on the table first.',
        'Pocket the 9-ball legally (on break, combo, or direct) to win.',
        'Any foul gives opponent ball-in-hand anywhere; a fouled 9 respots.',
      ],
      callNine: false,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: true,
      threeFoulsLoss: false,
      pushOutAfterBreak: false,
      alternatingBreak: false,
      bossRaceTo: 1,
    };
  }

  if (s <= 30) {
    return {
      level: 2,
      levelName: 'L2 · Push-Out',
      newRuleBanner: 'New: Push-out option available after the break',
      bullets: [
        'After the break, the shooter may declare a push-out shot.',
        'Push-out requires no rail or lowest-ball hit (scratches still foul).',
        'Opponent chooses to play from the push-out or pass the turn back.',
      ],
      callNine: false,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: true,
      threeFoulsLoss: false,
      pushOutAfterBreak: true,
      alternatingBreak: false,
      bossRaceTo: 1,
    };
  }

  if (s <= 45) {
    return {
      level: 3,
      levelName: 'L3 · Three-Foul Rule',
      newRuleBanner: 'New: 3 consecutive fouls loses the rack',
      bullets: [
        'Three consecutive fouls by the same player loses the rack.',
        'Push-out available right after the break; fouls give ball-in-hand anywhere.',
        'Legal combo or break 9-ball wins immediately.',
      ],
      callNine: false,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: true,
      threeFoulsLoss: true,
      pushOutAfterBreak: true,
      alternatingBreak: false,
      bossRaceTo: 1,
    };
  }

  if (s <= 60) {
    return {
      level: 4,
      levelName: 'L4 · Call the 9',
      newRuleBanner: 'New: Must call the 9-ball pocket',
      bullets: [
        'Must call the target pocket whenever attempting to pot the 9-ball.',
        'An uncalled 9-ball is respotted and ends your turn.',
        '3 consecutive fouls loses; push-out allowed after the break.',
      ],
      callNine: true,
      callEveryShot: false,
      ballInHandAnywhere: true,
      cushionRequired: true,
      threeFoulsLoss: true,
      pushOutAfterBreak: true,
      alternatingBreak: false,
      bossRaceTo: s >= 50 ? 2 : 1,
    };
  }

  if (s <= 80) {
    return {
      level: 5,
      levelName: 'L5 · Call Every Shot',
      newRuleBanner: 'New: Call every shot — slop pots end turn',
      bullets: [
        'Call the target pocket on every non-break, non-push-out shot.',
        'Slop pots end your turn (slop 9-ball respots on the foot spot).',
        '3 consecutive fouls loses; fouls give ball-in-hand anywhere.',
      ],
      callNine: true,
      callEveryShot: true,
      ballInHandAnywhere: true,
      cushionRequired: true,
      threeFoulsLoss: true,
      pushOutAfterBreak: true,
      alternatingBreak: false,
      bossRaceTo: s >= 80 ? 3 : 2,
    };
  }

  const bossRaceTo = s === 100 ? 7 : s >= 90 ? 5 : 3;
  return {
    level: 6,
    levelName: 'L6 · Masters Rules',
    newRuleBanner: 'New: Alternating break · Masters multi-rack bosses',
    bullets: [
      'Multi-rack matches alternate the break each rack.',
      'Call every shot, push-out after break, 3 consecutive fouls = loss.',
      `Bosses race to ${bossRaceTo} racks.`,
    ],
    callNine: true,
    callEveryShot: true,
    ballInHandAnywhere: true,
    cushionRequired: true,
    threeFoulsLoss: true,
    pushOutAfterBreak: true,
    alternatingBreak: true,
    bossRaceTo,
  };
}

export function getNineBallQuickPlayRuleSet(): RuleSet {
  return {
    level: 3,
    levelName: 'Standard 9-Ball',
    bullets: [
      'Strike the lowest-numbered ball first; 9-ball wins legally.',
      'Push-out allowed after break; 3 consecutive fouls loses.',
    ],
    callNine: false,
    callEveryShot: false,
    ballInHandAnywhere: true,
    cushionRequired: true,
    threeFoulsLoss: true,
    pushOutAfterBreak: true,
    alternatingBreak: false,
    bossRaceTo: 1,
  };
}
