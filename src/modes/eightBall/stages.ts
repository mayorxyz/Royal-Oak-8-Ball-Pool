import {
  BALL_RADIUS,
  CENTER_Y,
  FOOT_SPOT_X,
  HEAD_STRING_X,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from '../../core/constants';
import { createBall, seededRng } from '../../core/rack';
import { computeTourShotTimeSec } from '../../core/shotTimer';
import { Ball } from '../../core/types';
import { stageReward } from '../../economy/formulas';
import {
  BotTier,
  BreakOwnerMode,
  CustomBallPlacement,
  StageDef,
  StageObjectiveType,
  StageWinCondition,
} from '../types';
import { EIGHT_BALL_CONFIG } from './config';
import { getEightBallRuleSet } from './ruleLevels';
import { getEightBallWorld } from './worlds';

type RawStageDef = Omit<StageDef, 'rewardCoins'>;

const r = BALL_RADIUS;

export function getEightBallBotTier(stageId: number): BotTier {
  const { easyMax, mediumMax, hardMax } = EIGHT_BALL_CONFIG.tierCutoffs;
  if (stageId <= easyMax) return 'easy';
  if (stageId <= mediumMax) return 'medium';
  if (stageId <= hardMax) return 'hard';
  return 'pro';
}

export function getEightBallBotErrorScale(stageId: number, isBoss = false): number {
  let pos = 0;
  if (stageId <= 20) pos = (stageId - 1) / 19;
  else if (stageId <= 45) pos = (stageId - 21) / 24;
  else if (stageId <= 75) pos = (stageId - 46) / 29;
  else pos = (stageId - 76) / 24;

  // Lerp down 20% within tier
  let scale = 1 - EIGHT_BALL_CONFIG.withinTierLerpDrop * Math.max(0, Math.min(1, pos));
  // Balance hard & pro error scales so mid-skill human player wins >= 25% of frames
  if (stageId > 75) scale *= 2.0;
  else if (stageId > 45) scale *= 1.3;
  return Number((scale * (isBoss ? EIGHT_BALL_CONFIG.bossErrorMultiplier : 1)).toFixed(3));
}

export function getEightBallGuideMultiplier(stageId: number): number {
  const d = Math.max(0, Math.min(1, (stageId - 1) / 99));
  return Number(
    (
      EIGHT_BALL_CONFIG.guideMaxMultiplier -
      (EIGHT_BALL_CONFIG.guideMaxMultiplier - EIGHT_BALL_CONFIG.guideMinMultiplier) * d
    ).toFixed(3)
  );
}

export function getEightBallBreakOwner(stageId: number): BreakOwnerMode {
  if (stageId <= EIGHT_BALL_CONFIG.playerBreakMaxStage) return 'player';
  if (stageId <= EIGHT_BALL_CONFIG.alternateBreakMaxStage) return 'alternate';
  return 'bot_on_boss';
}

function getStageShotLimit(stageId: number, baseShots: number): number {
  const d = Math.max(0, Math.min(1, (stageId - 1) / 99));
  return baseShots + Math.round(2 * (1 - d));
}

function generateSeededEightBallSpread(
  seed: number,
  ballIds: number[],
  cueStart: { x: number; y: number },
  stageNum: number
): CustomBallPlacement[] {
  const rng = seededRng(seed * 7919 + 101);
  const placements: CustomBallPlacement[] = [];
  const d = Math.max(0, Math.min(1, (stageNum - 1) / 99));
  const minGap = BALL_RADIUS * (4.4 - d * 1.4); // Tighter later
  const railBias = d > 0.55;

  for (let i = 0; i < ballIds.length; i++) {
    const id = ballIds[i];
    let placed = false;
    for (let attempt = 0; attempt < 90; attempt++) {
      const x = Math.round(260 + rng() * 620);
      let y = Math.round(70 + rng() * 360);
      if (railBias && i % 2 === 0) {
        y = rng() < 0.5 ? Math.round(32 + rng() * 44) : Math.round(TABLE_HEIGHT - 32 - rng() * 44);
      }
      if (Math.hypot(x - cueStart.x, y - cueStart.y) < BALL_RADIUS * 5) continue;
      if (placements.some((p) => Math.hypot(p.x - x, p.y - y) < minGap)) continue;
      placements.push({ id, x, y });
      placed = true;
      break;
    }
    if (!placed) {
      placements.push({
        id,
        x: 340 + (i % 4) * 145,
        y: 120 + Math.floor(i / 4) * 135,
      });
    }
  }
  return placements;
}

function makeBankLayout(variant: number): {
  cue: { x: number; y: number };
  balls: CustomBallPlacement[];
} {
  const m = variant % 4;
  if (m === 0) {
    return {
      cue: { x: 220, y: 150 },
      balls: [
        { id: 3, x: 520, y: 150 },
        { id: 6, x: 780, y: 355 },
      ],
    };
  }
  if (m === 1) {
    return {
      cue: { x: 210, y: 350 },
      balls: [
        { id: 5, x: 510, y: 345 },
        { id: 2, x: 800, y: 145 },
      ],
    };
  }
  if (m === 2) {
    return {
      cue: { x: 500, y: CENTER_Y },
      balls: [
        { id: 4, x: 320, y: 72 },
        { id: 7, x: 700, y: TABLE_HEIGHT - 72 },
        { id: 10, x: 830, y: 130 },
      ],
    };
  }
  return {
    cue: { x: 250, y: CENTER_Y },
    balls: [
      { id: 9, x: 520, y: 145 },
      { id: 11, x: 790, y: 355 },
    ],
  };
}

function makeComboKickLayout(variant: number): {
  cue: { x: number; y: number };
  balls: CustomBallPlacement[];
} {
  const m = variant % 3;
  if (m === 0) {
    return {
      cue: { x: 200, y: CENTER_Y },
      balls: [
        { id: 1, x: 580, y: CENTER_Y - 12 },
        { id: 2, x: 745, y: CENTER_Y - 46 },
        { id: 5, x: 460, y: 380 },
      ],
    };
  }
  if (m === 1) {
    return {
      cue: { x: 220, y: 165 },
      balls: [
        { id: 3, x: 540, y: 165 },
        { id: 4, x: 740, y: 130 },
        { id: 7, x: 780, y: 375 },
      ],
    };
  }
  return {
    cue: { x: 240, y: 340 },
    balls: [
      { id: 9, x: 550, y: 340 },
      { id: 10, x: 750, y: 375 },
      { id: 12, x: 760, y: 125 },
    ],
  };
}

function makeRunOutLayout(
  variant: number,
  count: number
): {
  cue: { x: number; y: number };
  balls: CustomBallPlacement[];
  order: number[];
} {
  const presets: Array<Array<{ x: number; y: number }>> = [
    [
      { x: 350, y: 140 },
      { x: 510, y: 110 },
      { x: 740, y: 125 },
      { x: 760, y: 365 },
      { x: 490, y: 375 },
      { x: 290, y: 355 },
    ],
    [
      { x: 360, y: 140 },
      { x: 560, y: 120 },
      { x: 820, y: 135 },
      { x: 820, y: 370 },
      { x: 540, y: 365 },
      { x: 340, y: 355 },
    ],
    [
      { x: 340, y: 360 },
      { x: 500, y: 375 },
      { x: 740, y: 360 },
      { x: 840, y: 145 },
      { x: 520, y: 120 },
      { x: 310, y: 145 },
    ],
  ];
  const coords = presets[variant % presets.length].slice(0, count);
  return {
    cue: { x: 190, y: CENTER_Y },
    balls: coords.map((p, i) => ({ id: i + 1, x: p.x, y: p.y })),
    order: coords.map((_, i) => i + 1),
  };
}

function makeBreakAndRunLayout(world: number): {
  cue: { x: number; y: number };
  balls: CustomBallPlacement[];
} {
  const d = BALL_RADIUS * 2 + 0.35;
  const apexX = 580;
  const apexY = 213;
  const vx = 996 - apexX;
  const vy = 4 - apexY;
  const vLen = Math.hypot(vx, vy);
  const ux = vx / vLen;
  const uy = vy / vLen;
  const cueX = 240;
  const t = (apexX - cueX) / ux;
  const cueY = Math.min(TABLE_HEIGHT - BALL_RADIUS - 12, Math.round(apexY - uy * t));

  const balls: CustomBallPlacement[] = [
    { id: 1, x: apexX, y: apexY },
    { id: 2, x: Math.round((apexX + ux * d) * 10) / 10, y: Math.round((apexY + uy * d) * 10) / 10 },
    { id: world >= 7 ? 8 : 9, x: 515, y: 380 },
  ];
  return {
    cue: { x: cueX, y: cueY },
    balls,
  };
}

function buildMetaFields(numericId: number, world: number, stageNumber: number, isBoss = false) {
  const ruleSet = getEightBallRuleSet(numericId);
  const worldDef = getEightBallWorld(world);
  return {
    id: String(numericId),
    numericId,
    tourId: 'eightBall' as const,
    world,
    stageNumber,
    tableSkinId: worldDef.worldTableId,
    botTier: getEightBallBotTier(numericId),
    botErrorScale: getEightBallBotErrorScale(numericId, isBoss),
    shotTimeSec: computeTourShotTimeSec(
      numericId,
      EIGHT_BALL_CONFIG.stageShotTimeMax,
      EIGHT_BALL_CONFIG.stageShotTimeMin
    ),
    guideMultiplier: getEightBallGuideMultiplier(numericId),
    firstContactGuideOnly: numericId >= EIGHT_BALL_CONFIG.firstContactOnlyFromStage,
    guideDisabled: isBoss && numericId >= EIGHT_BALL_CONFIG.guideOffOnBossFromStage,
    breakOwner: getEightBallBreakOwner(numericId),
    safetyEnabled: numericId >= EIGHT_BALL_CONFIG.safetyUnlockStage,
    snookerEnabled: numericId >= EIGHT_BALL_CONFIG.snookerUnlockStage,
    ruleSet,
  };
}

function matchCondition(numericId: number, botName: string, isBoss = false): StageWinCondition {
  const ruleSet = getEightBallRuleSet(numericId);
  const botDifficulty = getEightBallBotTier(numericId);
  return {
    type: 'match',
    botDifficulty,
    botName,
    botErrorScale: getEightBallBotErrorScale(numericId, isBoss),
    raceTo: isBoss ? ruleSet.bossRaceTo : 1,
    isBoss,
    allowSafety: numericId >= EIGHT_BALL_CONFIG.safetyUnlockStage,
    allowSnooker: numericId >= EIGHT_BALL_CONFIG.snookerUnlockStage,
  };
}

const MATCH_TITLE_POOL = [
  'Table Duel',
  'Club Match',
  'Challenge Match',
  'Ranked Match',
  'Showcase Match',
  'Round Match',
  'Pro Match',
  'Title Match',
  'Main Event',
  'Grand Match',
];

const FALLBACK_BOT_POOL = [
  'Alex',
  'Jordan',
  'Taylor',
  'Casey',
  'Morgan',
  'Riley',
  'Jamie',
  'Avery',
  'Quinn',
  'Rowan',
  'Skyler',
  'Dakota',
];

const DRILL_TITLE_PATTERN =
  /(run[- ]?out|bank|combo|safety|clear|sequence|rotation|break\s*&\s*run|break\s+and\s+run|lineup|cluster|rail|cushion|carom|kick|drill|test|precision|control|zero-foul|push-out|ball-in-hand|order)/i;

// Every tour stage is a standard 8-ball match. Legacy drill stages are converted
// into full matches and their custom racks are removed so the standard rack is used.
function toProperMatchStage(stage: RawStageDef): RawStageDef {
  const isBoss = stage.stageNumber === 10;
  const worldDef = getEightBallWorld(stage.world);
  const wc = stage.winCondition;
  const colonName = stage.title.includes(':')
    ? stage.title.split(':').slice(1).join(':').trim()
    : '';

  if (wc.type === 'match') {
    if (!DRILL_TITLE_PATTERN.test(stage.title) || isBoss) return stage;
    const botName = wc.botName;
    return {
      ...stage,
      title: `${MATCH_TITLE_POOL[(stage.numericId - 1) % MATCH_TITLE_POOL.length]}: ${botName}`,
      subtitle: `Defeat ${botName} in a standard 8-ball match on ${worldDef.name} cloth.`,
    };
  }

  const botName =
    colonName || FALLBACK_BOT_POOL[(stage.numericId - 1) % FALLBACK_BOT_POOL.length];
  const matchWc = matchCondition(stage.numericId, botName, isBoss);
  const raceTo = matchWc.type === 'match' ? matchWc.raceTo : 1;
  const { customBalls: _customBalls, cueBallStart: _cueBallStart, ...rest } = stage;

  return {
    ...rest,
    title: isBoss
      ? stage.title
      : `${MATCH_TITLE_POOL[(stage.numericId - 1) % MATCH_TITLE_POOL.length]}: ${botName}`,
    subtitle: isBoss
      ? `Race to ${raceTo} racks against ${botName} on ${worldDef.name} cloth.`
      : `Defeat ${botName} in a standard 8-ball match on ${worldDef.name} cloth.`,
    winCondition: matchWc,
  };
}

// Worlds 1–3 retain existing stage identity & legacy IDs (w1_s1..w3_s10)
const WORLDS_1_TO_3: RawStageDef[] = [
  // World 1
  {
    ...buildMetaFields(1, 1, 1),
    legacyId: 'w1_s1',
    title: 'Straight In',
    subtitle: 'Sink 3 object balls cleanly within 5 shots.',
    winCondition: { type: 'clear_shots', maxShots: 5 },
    cueBallStart: { x: 220, y: CENTER_Y },
    customBalls: [
      { id: 1, x: 520, y: CENTER_Y },
      { id: 2, x: 780, y: 120 },
      { id: 3, x: 780, y: 380 },
    ],
  },
  {
    ...buildMetaFields(2, 1, 2),
    legacyId: 'w1_s2',
    title: 'Corner Cuts',
    subtitle: 'Clear 4 angled shots in 6 shots or fewer.',
    winCondition: { type: 'clear_shots', maxShots: 6 },
    cueBallStart: { x: 240, y: CENTER_Y },
    customBalls: [
      { id: 1, x: 460, y: 120 },
      { id: 4, x: 520, y: 390 },
      { id: 6, x: 850, y: 110 },
      { id: 7, x: 860, y: 390 },
    ],
  },
  {
    ...buildMetaFields(3, 1, 3),
    legacyId: 'w1_s3',
    title: 'First Challenger',
    subtitle: 'Defeat Rookie Sam in a standard 8-ball match.',
    winCondition: matchCondition(3, 'Sam'),
  },
  {
    ...buildMetaFields(4, 1, 4),
    legacyId: 'w1_s4',
    title: 'Side Pocket Rhythm',
    subtitle: 'Clear 4 balls positioned around the side pockets in 6 shots.',
    winCondition: { type: 'clear_shots', maxShots: 6 },
    cueBallStart: { x: 190, y: 250 },
    customBalls: [
      { id: 2, x: 460, y: 110 },
      { id: 3, x: 540, y: 110 },
      { id: 5, x: 460, y: 390 },
      { id: 6, x: 540, y: 390 },
    ],
  },
  {
    ...buildMetaFields(5, 1, 5),
    legacyId: 'w1_s5',
    title: 'Lineup Drill',
    subtitle: 'Pocket all 5 mid-table balls within 7 shots.',
    winCondition: { type: 'clear_shots', maxShots: 7 },
    cueBallStart: { x: 160, y: CENTER_Y },
    customBalls: [
      { id: 1, x: 380, y: 150 },
      { id: 2, x: 500, y: 250 },
      { id: 3, x: 640, y: 160 },
      { id: 4, x: 640, y: 340 },
      { id: 5, x: 840, y: 250 },
    ],
  },
  {
    ...buildMetaFields(6, 1, 6),
    legacyId: 'w1_s6',
    title: 'Local Regular',
    subtitle: 'Win an 8-ball match against Elena.',
    winCondition: matchCondition(6, 'Elena'),
  },
  {
    ...buildMetaFields(7, 1, 7),
    legacyId: 'w1_s7',
    title: 'Cluster Breakup',
    subtitle: 'Clear the 5-ball diamond cluster in 9 shots.',
    winCondition: { type: 'clear_shots', maxShots: 9 },
    cueBallStart: { x: HEAD_STRING_X, y: CENTER_Y },
    customBalls: [
      { id: 1, x: FOOT_SPOT_X - r * 2.2, y: CENTER_Y },
      { id: 2, x: FOOT_SPOT_X, y: CENTER_Y - r * 2.2 },
      { id: 3, x: FOOT_SPOT_X, y: CENTER_Y + r * 2.2 },
      { id: 6, x: FOOT_SPOT_X + r * 2.2, y: CENTER_Y },
      { id: 7, x: 870, y: 110 },
    ],
  },
  {
    ...buildMetaFields(8, 1, 8),
    legacyId: 'w1_s8',
    title: 'Rail Runner',
    subtitle: 'Sink 4 cushion-hugging balls in 6 shots.',
    winCondition: { type: 'clear_shots', maxShots: 6 },
    cueBallStart: { x: 260, y: CENTER_Y },
    customBalls: [
      { id: 9, x: 350, y: 26 },
      { id: 10, x: 750, y: 26 },
      { id: 11, x: 350, y: TABLE_HEIGHT - 26 },
      { id: 12, x: 750, y: TABLE_HEIGHT - 26 },
    ],
  },
  {
    ...buildMetaFields(9, 1, 9),
    legacyId: 'w1_s9',
    title: 'Bank Shot Clinic',
    subtitle: 'Use a cushion bank to clear the 2 balls in 5 shots.',
    winCondition: { type: 'bank_shot', maxShots: 5 },
    cueBallStart: { x: 220, y: 140 },
    customBalls: [
      { id: 3, x: 540, y: 145 },
      { id: 6, x: 760, y: 360 },
    ],
  },
  {
    ...buildMetaFields(10, 1, 10, true),
    legacyId: 'w1_s10',
    title: 'Hall Boss: Marcus',
    subtitle: 'Beat Neighborhood Hall boss Marcus to claim the hall crown and unlock World 2.',
    winCondition: matchCondition(10, 'Marcus', true),
  },

  // World 2
  {
    ...buildMetaFields(11, 2, 1),
    legacyId: 'w2_s1',
    title: 'Club Welcome',
    subtitle: 'Defeat Metropolitan member Priya in 8-ball.',
    winCondition: matchCondition(11, 'Priya'),
  },
  {
    ...buildMetaFields(12, 2, 2),
    legacyId: 'w2_s2',
    title: 'Tight Four-Ball',
    subtitle: 'Clear all 4 spread balls in 6 shots.',
    winCondition: { type: 'clear_shots', maxShots: 6 },
    cueBallStart: { x: 180, y: 180 },
    customBalls: [
      { id: 1, x: 380, y: 120 },
      { id: 2, x: 640, y: 140 },
      { id: 4, x: 420, y: 370 },
      { id: 7, x: 840, y: 350 },
    ],
  },
  {
    ...buildMetaFields(13, 2, 3),
    legacyId: 'w2_s3',
    title: 'Draw Back Run',
    subtitle: 'Clear 5 balls using position control within 7 shots.',
    winCondition: { type: 'clear_shots', maxShots: 7 },
    cueBallStart: { x: 240, y: 250 },
    customBalls: [
      { id: 10, x: 460, y: 250 },
      { id: 11, x: 220, y: 90 },
      { id: 12, x: 760, y: 100 },
      { id: 13, x: 820, y: 250 },
      { id: 14, x: 760, y: 400 },
    ],
  },
  {
    ...buildMetaFields(14, 2, 4),
    legacyId: 'w2_s4',
    title: 'Tactical Match',
    subtitle: 'Outsmart Julian in a full 8-ball game.',
    winCondition: matchCondition(14, 'Julian'),
  },
  {
    ...buildMetaFields(15, 2, 5),
    legacyId: 'w2_s5',
    title: 'Double Cross Bank',
    subtitle: 'Clear both balls in 4 shots with at least one rail bank.',
    winCondition: { type: 'bank_shot', maxShots: 4 },
    cueBallStart: { x: 200, y: 360 },
    customBalls: [
      { id: 5, x: 500, y: 350 },
      { id: 2, x: 820, y: 140 },
    ],
  },
  {
    ...buildMetaFields(16, 2, 6),
    legacyId: 'w2_s6',
    title: 'Six-Ball Sprint',
    subtitle: 'Clear all 6 balls in 8 shots (must call the 8).',
    winCondition: { type: 'clear_shots', maxShots: 8 },
    cueBallStart: { x: 150, y: 250 },
    customBalls: [
      { id: 1, x: 350, y: 120 },
      { id: 2, x: 500, y: 170 },
      { id: 3, x: 720, y: 100 },
      { id: 4, x: 350, y: 380 },
      { id: 5, x: 560, y: 330 },
      { id: 6, x: 860, y: 390 },
    ],
  },
  {
    ...buildMetaFields(17, 2, 7),
    legacyId: 'w2_s7',
    title: 'Sharp Contender',
    subtitle: 'Defeat Corner Club contender Nadia in 8-ball.',
    winCondition: matchCondition(17, 'Nadia'),
  },
  {
    ...buildMetaFields(18, 2, 8),
    legacyId: 'w2_s8',
    title: 'Precision Triangle',
    subtitle: 'Clear a compact 6-ball rack in 10 shots.',
    winCondition: { type: 'clear_shots', maxShots: 10 },
    cueBallStart: { x: HEAD_STRING_X, y: CENTER_Y },
    customBalls: [
      { id: 1, x: 700, y: CENTER_Y },
      { id: 2, x: 700 + r * 1.9, y: CENTER_Y - r * 1.1 },
      { id: 3, x: 700 + r * 1.9, y: CENTER_Y + r * 1.1 },
      { id: 4, x: 700 + r * 3.8, y: CENTER_Y - r * 2.2 },
      { id: 5, x: 700 + r * 3.8, y: CENTER_Y },
      { id: 6, x: 700 + r * 3.8, y: CENTER_Y + r * 2.2 },
    ],
  },
  {
    ...buildMetaFields(19, 2, 9),
    legacyId: 'w2_s9',
    title: 'Club Carom Combo',
    subtitle: 'Sink a combo or kick pot and clear the spread in 6 shots.',
    winCondition: { type: 'combo_kick', maxShots: 6 },
    ...(() => {
      const l = makeComboKickLayout(0);
      return { cueBallStart: l.cue, customBalls: l.balls };
    })(),
  },
  {
    ...buildMetaFields(20, 2, 10, true),
    legacyId: 'w2_s10',
    title: 'Club Boss: Viktor',
    subtitle: 'Claim the Metropolitan Club title against Viktor.',
    winCondition: matchCondition(20, 'Viktor', true),
  },

  // World 3
  {
    ...buildMetaFields(21, 3, 1),
    legacyId: 'w3_s1',
    title: 'Tour Qualifier',
    subtitle: 'Defeat Tour qualifier Claire in 8-ball.',
    winCondition: matchCondition(21, 'Claire'),
  },
  {
    ...buildMetaFields(22, 3, 2),
    legacyId: 'w3_s2',
    title: 'Seven-Ball Clear',
    subtitle: 'Run 7 scattered balls in 10 shots or fewer.',
    winCondition: { type: 'clear_shots', maxShots: 10 },
    cueBallStart: { x: 200, y: CENTER_Y },
    customBalls: [
      { id: 1, x: 340, y: 110 },
      { id: 2, x: 480, y: 390 },
      { id: 3, x: 560, y: 130 },
      { id: 4, x: 660, y: 260 },
      { id: 5, x: 760, y: 120 },
      { id: 6, x: 790, y: 390 },
      { id: 7, x: 900, y: 250 },
    ],
  },
  {
    ...buildMetaFields(23, 3, 3),
    legacyId: 'w3_s3',
    title: 'Rail Master',
    subtitle: 'Clear 3 rail-locked balls in 6 shots with a bank shot.',
    winCondition: { type: 'bank_shot', maxShots: 6 },
    cueBallStart: { x: 500, y: 250 },
    customBalls: [
      { id: 3, x: 260, y: 40 },
      { id: 6, x: 740, y: 40 },
      { id: 2, x: 500, y: TABLE_HEIGHT - 45 },
    ],
  },
  {
    ...buildMetaFields(24, 3, 4),
    legacyId: 'w3_s4',
    title: 'Quarterfinal',
    subtitle: 'Beat veteran tactician Arthur in 8-ball.',
    winCondition: matchCondition(24, 'Arthur'),
  },
  {
    ...buildMetaFields(25, 3, 5),
    legacyId: 'w3_s5',
    title: 'Perimeter Safety',
    subtitle: 'Clear 5 perimeter balls with zero fouls in 8 shots.',
    winCondition: { type: 'safety_stage', maxShots: 8 },
    cueBallStart: { x: 500, y: CENTER_Y },
    customBalls: [
      { id: 1, x: 140, y: 90 },
      { id: 2, x: 500, y: 75 },
      { id: 3, x: 860, y: 90 },
      { id: 4, x: 140, y: 410 },
      { id: 6, x: 860, y: 410 },
    ],
  },
  {
    ...buildMetaFields(26, 3, 6),
    legacyId: 'w3_s6',
    title: 'Semifinalist',
    subtitle: 'Challenge Harbor Lounge specialist Kenji.',
    winCondition: matchCondition(26, 'Kenji'),
  },
  {
    ...buildMetaFields(27, 3, 7),
    legacyId: 'w3_s7',
    title: 'Mirror Banks',
    subtitle: 'Clear 4 balls within 7 shots including a cushion bank.',
    winCondition: { type: 'bank_shot', maxShots: 7 },
    cueBallStart: { x: 260, y: 250 },
    customBalls: [
      { id: 9, x: 460, y: 120 },
      { id: 10, x: 460, y: 380 },
      { id: 11, x: 740, y: 140 },
      { id: 12, x: 740, y: 360 },
    ],
  },
  {
    ...buildMetaFields(28, 3, 8),
    legacyId: 'w3_s8',
    title: 'Harbor Run-Out',
    subtitle: 'Pocket balls 1 → 4 in exact order within 7 shots.',
    winCondition: { type: 'run_out', targetOrder: [1, 2, 3, 4], maxShots: 7 },
    ...(() => {
      const l = makeRunOutLayout(1, 4);
      return { cueBallStart: l.cue, customBalls: l.balls };
    })(),
  },
  {
    ...buildMetaFields(29, 3, 9),
    legacyId: 'w3_s9',
    title: 'Finalist',
    subtitle: 'Defeat tour finalist Sofia for a shot at the crown.',
    winCondition: matchCondition(29, 'Sofia'),
  },
  {
    ...buildMetaFields(30, 3, 10, true),
    legacyId: 'w3_s10',
    title: 'Tour Boss: Sterling',
    subtitle: 'Win the Harbor Lounge crown against Sterling.',
    winCondition: matchCondition(30, 'Sterling', true),
  },
];

// Worlds 4–10 (stages 31..100): 8 regular matches + 2 skill stages per world (or 7 matches + 2 skills + boss)
const WORLD_4_TO_10_TITLES: Record<number, string[]> = {
  4: [
    'Copper Opening',
    'Ball-in-Hand Test',
    'Copper Sequence',
    'Parlor Duel: Devon',
    'Brass Cushion Bank',
    'Parlor Frame: Lucas',
    'Copper Cluster',
    'Zero-Foul Safety',
    'Table Control: Hannah',
    'Parlor Boss: Camille',
  ],
  5: [
    'Last Call',
    'Called Shot Rule',
    'After-Hours Combo',
    'Night Owl: Mateo',
    'Midnight Discipline',
    'Velvet Break & Run',
    'Slate Frame: Chloe',
    'Shadow Rail',
    'Shark Qualifier: Omar',
    'Midnight Boss: Raven',
  ],
  6: [
    'Sunburst Opener',
    'Mesquite Run-Out',
    'Cantina Match: Diego',
    'High Noon Control',
    'Turquoise Bank',
    'Desert Clash: Mia',
    'Fiesta Break & Run',
    'Arroyo Frame: Liam',
    'Cantina Duel: Nora',
    'Cantina Boss: Valeria',
  ],
  7: [
    'Royal Tempo',
    'Cushion Law',
    'Crown Sequence',
    'Duchess Frame: Vivienne',
    'Chandelier Combo',
    'Royal Clash: Ethan',
    'Ballroom Break & Run',
    'Rosewood Frame: Zoe',
    'Sovereign Safety',
    'Royal Boss: Alistair',
  ],
  8: [
    'Frostbite Opener',
    'Ice Line Run-Out',
    'Lodge Match: Henrik',
    'Subzero Control',
    'Glacier Bank Shot',
    'Nordic Frame: Astrid',
    'Avalanche Break & Run',
    'Crystal Duel: Leo',
    'Tundra Clash: Tara',
    'Glacier Boss: Freya',
  ],
  9: [
    'Tournament Law',
    'Three-Foul Warning',
    'Cinder Sequence',
    'Arena Clash: Dante',
    'Ember Cross Bank',
    'Inferno Break & Run',
    'Charred Duel: Victor',
    'Flame Frame: Elena',
    'Torchlight Safety',
    'Ember Boss: Ignis',
  ],
  10: [
    'Grand Opening',
    'Champion Order',
    'World Contender: Orion',
    'Burl Rail Duel: Maya',
    'Championship Bank',
    'Masters Frame: Julian',
    'Final Break & Run',
    'Showcase Duel: Kai',
    'Crown Semi: Sofia',
    'Grand Boss: Aurelius',
  ],
};

const WORLD_4_TO_10_TYPES: Record<number, StageObjectiveType[]> = {
  4: ['match', 'clear_shots', 'run_out', 'match', 'bank_shot', 'match', 'match', 'safety_stage', 'match', 'match'],
  5: ['match', 'match', 'combo_kick', 'match', 'safety_stage', 'break_and_run', 'match', 'match', 'match', 'match'],
  6: ['match', 'run_out', 'match', 'match', 'bank_shot', 'match', 'break_and_run', 'match', 'match', 'match'],
  7: ['match', 'match', 'run_out', 'match', 'combo_kick', 'match', 'break_and_run', 'match', 'safety_stage', 'match'],
  8: ['match', 'run_out', 'match', 'match', 'bank_shot', 'match', 'break_and_run', 'match', 'match', 'match'],
  9: ['match', 'match', 'run_out', 'match', 'bank_shot', 'break_and_run', 'match', 'match', 'safety_stage', 'match'],
  10: ['match', 'run_out', 'match', 'match', 'bank_shot', 'match', 'break_and_run', 'match', 'match', 'match'],
};

const BOT_POOL: Record<number, string[]> = {
  4: ['Trevor', 'Caleb', 'Devon', 'Lucas', 'Hannah', 'Camille'],
  5: ['Sasha', 'Mateo', 'Chloe', 'Nico', 'Omar', 'Raven'],
  6: ['Mateo', 'Diego', 'Mia', 'Liam', 'Nora', 'Valeria'],
  7: ['Sebastian', 'Vivienne', 'Ethan', 'Zoe', 'Alistair'],
  8: ['Soren', 'Henrik', 'Astrid', 'Leo', 'Tara', 'Freya'],
  9: ['Cyrus', 'Dante', 'Victor', 'Elena', 'Roman', 'Ignis'],
  10: ['Damian', 'Orion', 'Maya', 'Julian', 'Kai', 'Sofia', 'Aurelius'],
};

function buildWorld4To10(): RawStageDef[] {
  const out: RawStageDef[] = [];
  for (let world = 4; world <= 10; world++) {
    const pattern = WORLD_4_TO_10_TYPES[world];
    const titles = WORLD_4_TO_10_TITLES[world];
    const bots = BOT_POOL[world];
    const worldDef = getEightBallWorld(world);
    let botIdx = 0;

    for (let stageNum = 1; stageNum <= 10; stageNum++) {
      const numericId = (world - 1) * 10 + stageNum;
      const obj = pattern[stageNum - 1];
      const title = titles[stageNum - 1];
      const isBoss = stageNum === 10;
      const meta = buildMetaFields(numericId, world, stageNum, isBoss);

      if (obj === 'match') {
        const botName = isBoss
          ? bots[bots.length - 1]
          : title.includes(':')
          ? title.split(':')[1].trim()
          : bots[botIdx++ % (bots.length - 1)];
        const wc = matchCondition(numericId, botName, isBoss);
        const raceText =
          wc.type === 'match' && wc.raceTo > 1 ? `Race to ${wc.raceTo} racks ` : '';
        out.push({
          ...meta,
          title,
          subtitle: isBoss
            ? `${raceText}8-ball boss showdown vs ${botName} on ${worldDef.name} cloth.`
            : `Defeat ${botName} (${meta.botTier}) on ${worldDef.name} cloth.`,
          winCondition: wc,
        });
        continue;
      }

      if (obj === 'clear_shots') {
        const count = world >= 8 ? 6 : 5;
        const maxShots = getStageShotLimit(numericId, count + 2);
        const cue = { x: 185, y: CENTER_Y };
        out.push({
          ...meta,
          title,
          subtitle: `Clear all ${count} balls within ${maxShots} shots.`,
          winCondition: { type: 'clear_shots', maxShots },
          cueBallStart: cue,
          customBalls: generateSeededEightBallSpread(
            numericId,
            [1, 2, 3, 4, 5, 6].slice(0, count),
            cue,
            numericId
          ),
        });
        continue;
      }

      if (obj === 'safety_stage') {
        const count = world >= 8 ? 5 : 4;
        const maxShots = getStageShotLimit(numericId, count + 3);
        const cue = { x: 185, y: CENTER_Y };
        out.push({
          ...meta,
          title,
          subtitle: `Zero-foul clearance of ${count} balls in ${maxShots} shots.`,
          winCondition: { type: 'safety_stage', maxShots },
          cueBallStart: cue,
          customBalls: generateSeededEightBallSpread(
            numericId + 400,
            [9, 10, 11, 12, 13].slice(0, count),
            cue,
            numericId
          ),
        });
        continue;
      }

      if (obj === 'bank_shot') {
        const l = makeBankLayout(world + stageNum);
        const maxShots = getStageShotLimit(numericId, l.balls.length + 4);
        out.push({
          ...meta,
          title,
          subtitle: `Sink a cushion bank shot and clear all ${l.balls.length} balls in ${maxShots} shots.`,
          winCondition: { type: 'bank_shot', maxShots },
          cueBallStart: l.cue,
          customBalls: l.balls,
        });
        continue;
      }

      if (obj === 'combo_kick') {
        const l = makeComboKickLayout(world + stageNum);
        const maxShots = getStageShotLimit(numericId, l.balls.length + 3);
        out.push({
          ...meta,
          title,
          subtitle: `Pocket a combo or kick shot and clear the spread in ${maxShots} shots.`,
          winCondition: { type: 'combo_kick', maxShots },
          cueBallStart: l.cue,
          customBalls: l.balls,
        });
        continue;
      }

      if (obj === 'run_out') {
        const count = world >= 8 ? 5 : 4;
        const l = makeRunOutLayout(world + stageNum, count);
        const maxShots = getStageShotLimit(numericId, count + 5);
        out.push({
          ...meta,
          title,
          subtitle: `Run out balls ${l.order.join(' → ')} in order within ${maxShots} shots.`,
          winCondition: { type: 'run_out', targetOrder: l.order, maxShots },
          cueBallStart: l.cue,
          customBalls: l.balls,
        });
        continue;
      }

      // break_and_run
      const bnr = makeBreakAndRunLayout(world);
      out.push({
        ...meta,
        title,
        subtitle: `Pocket on the break and clear all ${bnr.balls.length} balls without missing.`,
        winCondition: { type: 'break_and_run', ballCount: bnr.balls.length },
        cueBallStart: bnr.cue,
        customBalls: bnr.balls,
      });
    }
  }
  return out;
}

const RAW_STAGES: RawStageDef[] = [...WORLDS_1_TO_3, ...buildWorld4To10()].map(
  toProperMatchStage
);

export const EIGHT_BALL_STAGES: StageDef[] = RAW_STAGES.map((s) => {
  const out = { ...s } as StageDef;
  Object.defineProperty(out, 'rewardCoins', {
    enumerable: true,
    configurable: true,
    get: () => stageReward(s.world, 1, true),
  });
  return out;
});

const LEGACY_MAP = new Map<string, StageDef>();
for (const s of EIGHT_BALL_STAGES) {
  if (s.legacyId) LEGACY_MAP.set(s.legacyId, s);
}

export function normalizeEightBallStageId(id: string): string {
  return LEGACY_MAP.get(id)?.id ?? id;
}

export function getEightBallStageById(id: string): StageDef | undefined {
  const norm = normalizeEightBallStageId(id);
  return EIGHT_BALL_STAGES.find((s) => s.id === norm);
}

export function getEightBallWorldStages(worldNum: number): StageDef[] {
  return EIGHT_BALL_STAGES.filter((s) => s.world === worldNum).sort(
    (a, b) => a.stageNumber - b.stageNumber
  );
}

export function createEightBallQuickPlayRack(seed = 1): Ball[] {
  const balls: Ball[] = [];
  balls.push(createBall(0, HEAD_STRING_X, CENTER_Y));

  const rng = seededRng(seed * 997 + 13);
  const gap = seed > 40 ? 0.25 : 0.45;
  const spacingX = Math.sqrt(3) * (BALL_RADIUS + gap);
  const spacingY = (BALL_RADIUS + gap) * 2;

  const solids = [1, 2, 3, 4, 5, 6, 7];
  const stripes = [9, 10, 11, 12, 13, 14, 15];
  // Shuffle solids/stripes deterministically for later tour stages so breaks vary slightly
  if (seed > 1) {
    for (let i = solids.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [solids[i], solids[j]] = [solids[j], solids[i]];
    }
    for (let i = stripes.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [stripes[i], stripes[j]] = [stripes[j], stripes[i]];
    }
  }

  let sIdx = 0;
  let tIdx = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col <= row; col++) {
      const x = FOOT_SPOT_X + row * spacingX;
      const y = CENTER_Y + (col - row * 0.5) * spacingY;
      let id: number;
      if (row === 2 && col === 1) {
        id = 8;
      } else if (row === 4 && col === 0) {
        id = solids[sIdx++];
      } else if (row === 4 && col === 4) {
        id = stripes[tIdx++];
      } else if (sIdx < solids.length && (tIdx >= stripes.length || (row + col) % 2 === 0)) {
        id = solids[sIdx++];
      } else {
        id = stripes[tIdx++];
      }
      balls.push(createBall(id, x, y));
    }
  }
  return balls;
}

export function createEightBallStageRack(stage: StageDef): Ball[] {
  if (!stage.customBalls || stage.customBalls.length === 0) {
    return createEightBallQuickPlayRack(stage.numericId);
  }
  const cuePos = stage.cueBallStart ?? { x: HEAD_STRING_X, y: CENTER_Y };
  const balls: Ball[] = [createBall(0, cuePos.x, cuePos.y)];
  for (const b of stage.customBalls) {
    balls.push(createBall(b.id, b.x, b.y));
  }
  return balls;
}
