import {
  BALL_RADIUS,
  CENTER_Y,
  FOOT_SPOT_X,
  HEAD_STRING_X,
  TABLE_HEIGHT,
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
import { NINE_BALL_CONFIG } from './config';
import { getNineBallRuleSet } from './ruleLevels';
import { getNineBallWorld } from './worlds';

type RawStageDef = Omit<StageDef, 'rewardCoins'>;

export function getNineBallBotTier(stageId: number): BotTier {
  const { easyMax, mediumMax, hardMax } = NINE_BALL_CONFIG.tierCutoffs;
  if (stageId <= easyMax) return 'easy';
  if (stageId <= mediumMax) return 'medium';
  if (stageId <= hardMax) return 'hard';
  return 'pro';
}

export function getNineBallBotErrorScale(stageId: number, isBoss = false): number {
  let pos = 0;
  if (stageId <= 20) pos = (stageId - 1) / 19;
  else if (stageId <= 45) pos = (stageId - 21) / 24;
  else if (stageId <= 75) pos = (stageId - 46) / 29;
  else pos = (stageId - 76) / 24;

  let scale = 1 - NINE_BALL_CONFIG.withinTierLerpDrop * Math.max(0, Math.min(1, pos));
  if (stageId > 75) scale *= 2.05;
  else if (stageId > 45) scale *= 1.32;
  return Number((scale * (isBoss ? NINE_BALL_CONFIG.bossErrorMultiplier : 1)).toFixed(3));
}

export function getNineBallGuideMultiplier(stageId: number): number {
  const d = Math.max(0, Math.min(1, (stageId - 1) / 99));
  return Number(
    (
      NINE_BALL_CONFIG.guideMaxMultiplier -
      (NINE_BALL_CONFIG.guideMaxMultiplier - NINE_BALL_CONFIG.guideMinMultiplier) * d
    ).toFixed(3)
  );
}

export function getNineBallBreakOwner(stageId: number): BreakOwnerMode {
  if (stageId <= NINE_BALL_CONFIG.playerBreakMaxStage) return 'player';
  if (stageId <= NINE_BALL_CONFIG.alternateBreakMaxStage) return 'alternate';
  return 'bot_on_boss';
}

function getShotLimit(stageId: number, base: number): number {
  const d = Math.max(0, Math.min(1, (stageId - 1) / 99));
  return base + Math.round(2 * (1 - d));
}

function generateNineBallSpread(
  seed: number,
  ballIds: number[],
  cueStart: { x: number; y: number },
  stageNum: number
): CustomBallPlacement[] {
  const rng = seededRng(seed * 6133 + 37);
  const placements: CustomBallPlacement[] = [];
  const d = Math.max(0, Math.min(1, (stageNum - 1) / 99));
  const minGap = BALL_RADIUS * (4.3 - d * 1.2);
  const railBias = d > 0.55;

  for (let i = 0; i < ballIds.length; i++) {
    const id = ballIds[i];
    let placed = false;
    for (let attempt = 0; attempt < 90; attempt++) {
      const x = Math.round(270 + rng() * 610);
      let y = Math.round(70 + rng() * 360);
      if (railBias && i % 2 === 1) {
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

function makeNineComboLayout(variant: number): {
  cue: { x: number; y: number };
  balls: CustomBallPlacement[];
} {
  const m = variant % 3;
  if (m === 0) {
    // 1-ball caroms 9-ball into Top-Right corner
    const d = BALL_RADIUS * 2 + 12;
    const vx = 996 - 680;
    const vy = 4 - 220;
    const len = Math.hypot(vx, vy);
    return {
      cue: { x: 240, y: 290 },
      balls: [
        { id: 1, x: 680, y: 220 },
        { id: 9, x: Math.round(680 + (vx / len) * d), y: Math.round(220 + (vy / len) * d) },
      ],
    };
  }
  if (m === 1) {
    // 1-ball -> 9-ball into Bottom-Right corner
    const d = BALL_RADIUS * 2 + 10;
    const vx = 996 - 670;
    const vy = 496 - 290;
    const len = Math.hypot(vx, vy);
    return {
      cue: { x: 230, y: 220 },
      balls: [
        { id: 1, x: 670, y: 290 },
        { id: 9, x: Math.round(670 + (vx / len) * d), y: Math.round(290 + (vy / len) * d) },
      ],
    };
  }
  // Top-Middle side combo
  const d = BALL_RADIUS * 2 + 10;
  const vx = 500 - 455;
  const vy = 4 - 165;
  const len = Math.hypot(vx, vy);
  return {
    cue: { x: 240, y: 310 },
    balls: [
      { id: 1, x: 455, y: 165 },
      { id: 9, x: Math.round(455 + (vx / len) * d), y: Math.round(165 + (vy / len) * d) },
    ],
  };
}

function makeNineBankLayout(variant: number): {
  cue: { x: number; y: number };
  balls: CustomBallPlacement[];
} {
  const m = variant % 3;
  if (m === 0) {
    return {
      cue: { x: 230, y: 150 },
      balls: [
        { id: 2, x: 520, y: 150 },
        { id: 9, x: 800, y: 360 },
      ],
    };
  }
  if (m === 1) {
    return {
      cue: { x: 220, y: 350 },
      balls: [
        { id: 3, x: 510, y: 345 },
        { id: 9, x: 810, y: 145 },
      ],
    };
  }
  return {
    cue: { x: 490, y: CENTER_Y },
    balls: [
      { id: 4, x: 310, y: 74 },
      { id: 9, x: 780, y: 365 },
    ],
  };
}

function makeNineRunOutLayout(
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
      { x: 540, y: 115 },
      { x: 810, y: 135 },
      { x: 810, y: 365 },
      { x: 520, y: 370 },
    ],
    [
      { x: 340, y: 360 },
      { x: 520, y: 375 },
      { x: 780, y: 355 },
      { x: 820, y: 145 },
      { x: 480, y: 120 },
    ],
  ];
  const coords = presets[variant % presets.length].slice(0, count);
  const ids = coords.map((_, i) => (i === coords.length - 1 ? 9 : i + 1));
  return {
    cue: { x: 190, y: CENTER_Y },
    balls: coords.map((p, i) => ({ id: ids[i], x: p.x, y: p.y })),
    order: ids,
  };
}

const WORLD_TITLES: Record<number, string[]> = {
  1: [
    'Rotation Warmup',
    'Low Ball First',
    'Lakeside Match: Maya',
    'Quick Run-Out',
    'Corner Nine Combo',
    'Club Duel: Ethan',
    'Lineup Rotation',
    'Lakeside Safety',
    'Bank to the Nine',
    'Lakeside Boss: Owen',
  ],
  2: [
    'Steel Opening',
    'Push-Out Lesson',
    'Wire Run-Out',
    'Iron Clash: Nadia',
    'Combo Trigger',
    'Mill Frame: Cole',
    'Rail Precision',
    'Clean Rotation',
    'Qualifier: Zoe',
    'Steel Boss: Viktor',
  ],
  3: [
    'Canopy Break',
    'Three-Foul Warning',
    'Vine Rotation',
    'Den Duel: Rafael',
    'Jade Cushion Bank',
    'Canopy Clash: Aria',
    'River Nine Combo',
    'Zero-Foul Clear',
    'Apex Match: Kai',
    'Jungle Boss: Dante',
  ],
  4: [
    'Pier Breeze',
    'Driftwood Run-Out',
    'Boardwalk: Elena',
    'Harbor Push-Out',
    'Sunset Carom Combo',
    'Coastal Frame: Leo',
    'Sandbar Rotation',
    'Tide Bank Shot',
    'Pier Semi: Chloe',
    'Sunset Boss: Camille',
  ],
  5: [
    'Velvet Call',
    'Called Nine Rule',
    'Plum Sequence',
    'Lounge Duel: Mateo',
    'Velvet Nine Combo',
    'Rose Gold: Hannah',
    'Ebony Control',
    'Shadow Bank',
    'Velvet Semi: Nico',
    'Velvet Boss: Raven',
  ],
  6: [
    'Cobalt Speed',
    'Arcade Run-Out',
    'Pinball: Liam',
    'Brass Pocket Cut',
    'Cobalt Nine Combo',
    'Neon-Free: Nora',
    'Precision Rotation',
    'Arcade Zero-Foul',
    'Quarterfinal: Omar',
    'Arcade Boss: Sterling',
  ],
  7: [
    'Alpine Opener',
    'Called Shot Law',
    'Glacier Rotation',
    'Highland: Astrid',
    'Birch Rail Bank',
    'Summit Duel: Henrik',
    'Snowline Combo',
    'Pure Rotation',
    'Alpine Semi: Tara',
    'Alpine Boss: Freya',
  ],
  8: [
    'Imperial Tempo',
    'Crimson Sequence',
    'Court Match: Vivienne',
    'Mahogany Control',
    'Imperial Nine Combo',
    'Sovereign: Julian',
    'Crown Rotation',
    'Gilded Cushion Bank',
    'Court Semi: Cyrus',
    'Imperial Boss: Alistair',
  ],
  9: [
    'Alternating Break',
    'Volcano Sequence',
    'Caldera Clash: Ignis',
    'Magma Rotation',
    'Charred Rail Bank',
    'Lava Frame: Damian',
    'Obsidian Combo',
    'Zero-Foul Furnace',
    'Crater Semi: Roman',
    'Volcano Boss: Valeria',
  ],
  10: [
    'Masters Opening',
    'Sapphire Rotation',
    'Contender: Orion',
    'Burl Rail Control',
    'Championship Combo',
    'Masters Frame: Sofia',
    'Crown Run-Out',
    'Final Bank Test',
    'Masters Semi: Kenji',
    'Masters Boss: Aurelius',
  ],
};

const WORLD_TYPES: Record<number, StageObjectiveType[]> = {
  1: ['clear_shots', 'match', 'match', 'run_out', 'nine_on_combo', 'match', 'clear_shots', 'safety_stage', 'bank_shot', 'match'],
  2: ['match', 'match', 'run_out', 'match', 'nine_on_combo', 'match', 'clear_shots', 'match', 'match', 'match'],
  3: ['match', 'match', 'run_out', 'match', 'bank_shot', 'match', 'nine_on_combo', 'safety_stage', 'match', 'match'],
  4: ['match', 'run_out', 'match', 'match', 'nine_on_combo', 'match', 'clear_shots', 'bank_shot', 'match', 'match'],
  5: ['match', 'match', 'run_out', 'match', 'nine_on_combo', 'match', 'match', 'bank_shot', 'match', 'match'],
  6: ['match', 'run_out', 'match', 'match', 'nine_on_combo', 'match', 'match', 'safety_stage', 'match', 'match'],
  7: ['match', 'match', 'run_out', 'match', 'bank_shot', 'match', 'nine_on_combo', 'match', 'match', 'match'],
  8: ['match', 'run_out', 'match', 'match', 'nine_on_combo', 'match', 'match', 'bank_shot', 'match', 'match'],
  9: ['match', 'run_out', 'match', 'match', 'bank_shot', 'match', 'nine_on_combo', 'safety_stage', 'match', 'match'],
  10: ['match', 'match', 'match', 'match', 'nine_on_combo', 'match', 'run_out', 'bank_shot', 'match', 'match'],
};

const BOT_POOL: Record<number, string[]> = {
  1: ['Maya', 'Ethan', 'Owen'],
  2: ['Nadia', 'Cole', 'Zoe', 'Viktor'],
  3: ['Rafael', 'Aria', 'Kai', 'Dante'],
  4: ['Elena', 'Leo', 'Chloe', 'Camille'],
  5: ['Mateo', 'Hannah', 'Nico', 'Raven'],
  6: ['Liam', 'Nora', 'Omar', 'Sterling'],
  7: ['Astrid', 'Henrik', 'Tara', 'Freya'],
  8: ['Vivienne', 'Julian', 'Cyrus', 'Alistair'],
  9: ['Ignis', 'Damian', 'Roman', 'Valeria'],
  10: ['Orion', 'Sofia', 'Kenji', 'Aurelius'],
};

function matchCondition(numericId: number, botName: string, isBoss = false): StageWinCondition {
  const ruleSet = getNineBallRuleSet(numericId);
  return {
    type: 'match',
    botDifficulty: getNineBallBotTier(numericId),
    botName,
    botErrorScale: getNineBallBotErrorScale(numericId, isBoss),
    raceTo: isBoss ? ruleSet.bossRaceTo : 1,
    isBoss,
    allowSafety: numericId >= NINE_BALL_CONFIG.safetyUnlockStage,
    allowSnooker: numericId >= NINE_BALL_CONFIG.snookerUnlockStage,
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

// Every tour stage is a standard 9-ball match. Legacy drill stages are converted
// into full matches and their custom racks are removed so the standard rack is used.
function toProperMatchStage(stage: RawStageDef): RawStageDef {
  const isBoss = stage.stageNumber === 10;
  const worldDef = getNineBallWorld(stage.world);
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
      subtitle: `Defeat ${botName} in a standard 9-ball match on ${worldDef.name} cloth.`,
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
      : `Defeat ${botName} in a standard 9-ball match on ${worldDef.name} cloth.`,
    winCondition: matchWc,
  };
}

function buildAllNineBallStages(): RawStageDef[] {
  const out: RawStageDef[] = [];
  for (let world = 1; world <= 10; world++) {
    const worldDef = getNineBallWorld(world);
    const pattern = WORLD_TYPES[world];
    const titles = WORLD_TITLES[world];
    const bots = BOT_POOL[world];
    let botIdx = 0;

    for (let stageNum = 1; stageNum <= 10; stageNum++) {
      const numericId = (world - 1) * 10 + stageNum;
      const obj = pattern[stageNum - 1];
      const title = titles[stageNum - 1];
      const isBoss = stageNum === 10;
      const ruleSet = getNineBallRuleSet(numericId);
      const base = {
        id: String(numericId),
        numericId,
        tourId: 'nineBall' as const,
        world,
        stageNumber: stageNum,
        tableSkinId: worldDef.worldTableId,
        botTier: getNineBallBotTier(numericId),
        botErrorScale: getNineBallBotErrorScale(numericId, isBoss),
        shotTimeSec: computeTourShotTimeSec(
          numericId,
          NINE_BALL_CONFIG.stageShotTimeMax,
          NINE_BALL_CONFIG.stageShotTimeMin
        ),
        guideMultiplier: getNineBallGuideMultiplier(numericId),
        firstContactGuideOnly: numericId >= NINE_BALL_CONFIG.firstContactOnlyFromStage,
        guideDisabled: isBoss && numericId >= NINE_BALL_CONFIG.guideOffOnBossFromStage,
        breakOwner: getNineBallBreakOwner(numericId),
        safetyEnabled: numericId >= NINE_BALL_CONFIG.safetyUnlockStage,
        snookerEnabled: numericId >= NINE_BALL_CONFIG.snookerUnlockStage,
        ruleSet,
      };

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
          ...base,
          title,
          subtitle: isBoss
            ? `${raceText}9-ball boss showdown vs ${botName} on ${worldDef.name} cloth.`
            : `Defeat ${botName} (${base.botTier}) in 9-ball on ${worldDef.name} cloth.`,
          winCondition: wc,
        });
        continue;
      }

      if (obj === 'clear_shots') {
        const count = world >= 4 ? 5 : 4;
        const maxShots = getShotLimit(numericId, count + 2);
        const cue = { x: 195, y: CENTER_Y };
        const ids = Array.from({ length: count - 1 }, (_, i) => i + 1).concat([9]);
        out.push({
          ...base,
          title,
          subtitle: `Clear ${count} balls ending with the 9 in ${maxShots} shots.`,
          winCondition: { type: 'clear_shots', maxShots },
          cueBallStart: cue,
          customBalls: generateNineBallSpread(numericId, ids, cue, numericId),
        });
        continue;
      }

      if (obj === 'safety_stage') {
        const count = 4;
        const maxShots = getShotLimit(numericId, count + 5);
        const cue = { x: 190, y: CENTER_Y };
        const ids = Array.from({ length: count - 1 }, (_, i) => i + 1).concat([9]);
        out.push({
          ...base,
          title,
          subtitle: `Zero-foul rotation clearance of ${count} balls in ${maxShots} shots.`,
          winCondition: { type: 'safety_stage', maxShots },
          cueBallStart: cue,
          customBalls: generateNineBallSpread(numericId + 300, ids, cue, Math.min(numericId, 50)),
        });
        continue;
      }

      if (obj === 'bank_shot') {
        const l = makeNineBankLayout(world + stageNum);
        const maxShots = getShotLimit(numericId, l.balls.length + 5);
        out.push({
          ...base,
          title,
          subtitle: `Sink a cushion bank pot and clear to the 9-ball in ${maxShots} shots.`,
          winCondition: { type: 'bank_shot', maxShots },
          cueBallStart: l.cue,
          customBalls: l.balls,
        });
        continue;
      }

      if (obj === 'run_out') {
        const count = world >= 7 ? 5 : 4;
        const l = makeNineRunOutLayout(world + stageNum, count);
        const maxShots = getShotLimit(numericId, count + 3);
        out.push({
          ...base,
          title,
          subtitle: `Run out ${l.order.join(' → ')} in exact rotation within ${maxShots} shots.`,
          winCondition: { type: 'run_out', targetOrder: l.order, maxShots },
          cueBallStart: l.cue,
          customBalls: l.balls,
        });
        continue;
      }

      // nine_on_combo
      const combo = makeNineComboLayout(world + stageNum);
      const maxShots = getShotLimit(numericId, 3);
      out.push({
        ...base,
        title,
        subtitle: `Strike the #1 ball to carom the 9-ball into a pocket in ${maxShots} shots.`,
        winCondition: { type: 'nine_on_combo', maxShots },
        cueBallStart: combo.cue,
        customBalls: combo.balls,
      });
    }
  }
  return out;
}

const RAW_NINE_BALL_STAGES = buildAllNineBallStages().map(toProperMatchStage);

export const NINE_BALL_STAGES: StageDef[] = RAW_NINE_BALL_STAGES.map((s) => {
  const out = { ...s } as StageDef;
  Object.defineProperty(out, 'rewardCoins', {
    enumerable: true,
    configurable: true,
    get: () => stageReward(s.world, 1, true),
  });
  return out;
});

export function getNineBallStageById(id: string): StageDef | undefined {
  return NINE_BALL_STAGES.find((s) => s.id === id);
}

export function getNineBallWorldStages(worldNum: number): StageDef[] {
  return NINE_BALL_STAGES.filter((s) => s.world === worldNum).sort(
    (a, b) => a.stageNumber - b.stageNumber
  );
}

/**
 * Standard 9-ball diamond rack: 1-ball at foot spot, 9-ball in the center, 2..8 around.
 */
export function createNineBallQuickPlayRack(seed = 1): Ball[] {
  const balls: Ball[] = [];
  balls.push(createBall(0, HEAD_STRING_X, CENTER_Y));

  const rng = seededRng(seed * 733 + 19);
  const gap = seed > 40 ? 0.25 : 0.45;
  const dx = Math.sqrt(3) * (BALL_RADIUS + gap);
  const dy = (BALL_RADIUS + gap) * 2;

  const others = [2, 3, 4, 5, 6, 7, 8];
  if (seed > 1) {
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
  }

  // Diamond positions: row 0 (1 ball), row 1 (2), row 2 (3, center=9), row 3 (2), row 4 (1)
  const slots: Array<{ row: number; offset: number; id: number }> = [
    { row: 0, offset: 0, id: 1 },
    { row: 1, offset: -0.5, id: others[0] },
    { row: 1, offset: 0.5, id: others[1] },
    { row: 2, offset: -1, id: others[2] },
    { row: 2, offset: 0, id: 9 },
    { row: 2, offset: 1, id: others[3] },
    { row: 3, offset: -0.5, id: others[4] },
    { row: 3, offset: 0.5, id: others[5] },
    { row: 4, offset: 0, id: others[6] },
  ];

  for (const s of slots) {
    const x = FOOT_SPOT_X + s.row * dx;
    const y = CENTER_Y + s.offset * dy;
    balls.push(createBall(s.id, x, y, s.id === 9 ? 'stripe' : 'solid'));
  }

  return balls;
}

export function createNineBallStageRack(stage: StageDef): Ball[] {
  if (!stage.customBalls || stage.customBalls.length === 0) {
    return createNineBallQuickPlayRack(stage.numericId);
  }
  const cuePos = stage.cueBallStart ?? { x: HEAD_STRING_X, y: CENTER_Y };
  const balls: Ball[] = [createBall(0, cuePos.x, cuePos.y)];
  for (const b of stage.customBalls) {
    balls.push(createBall(b.id, b.x, b.y, b.id === 9 ? 'stripe' : 'solid'));
  }
  return balls;
}
