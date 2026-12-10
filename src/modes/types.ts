import type { Ball, ShotInput, ShotTelemetry } from '../core/types';
import type { WorldTableSkin } from '../data/worldTables';

export type TourId = 'eightBall' | 'nineBall';
export type PoolVariant = 'eightBall' | 'nineBall';
export type BotTier = 'easy' | 'medium' | 'hard' | 'pro';
export type PlayKind =
  | 'tour'
  | 'vs_bot'
  | 'local_2p'
  | 'practice'
  | 'championship'
  | 'challenge'
  | 'event'
  | 'club'
  | 'tournament';

export type PlayerGroup = 'solid' | 'stripe' | null;

export type BreakOwnerMode = 'player' | 'alternate' | 'bot_on_boss';

export type StageObjectiveType =
  | 'match'
  | 'clear_shots'
  | 'bank_shot'
  | 'combo_kick'
  | 'safety_stage'
  | 'run_out'
  | 'break_and_run'
  | 'nine_on_combo';

export type StageWinCondition =
  | {
      type: 'match';
      botDifficulty: BotTier;
      botName: string;
      botErrorScale: number;
      raceTo: number; // racks needed to win (1 for regular, 3/5/7 for bosses)
      isBoss?: boolean;
      allowSafety?: boolean;
      allowSnooker?: boolean;
    }
  | { type: 'clear_shots'; maxShots: number }
  | { type: 'bank_shot'; maxShots: number }
  | { type: 'combo_kick'; maxShots: number }
  | { type: 'safety_stage'; maxShots: number }
  | { type: 'run_out'; targetOrder: number[]; maxShots: number }
  | { type: 'break_and_run'; ballCount: number }
  | { type: 'nine_on_combo'; maxShots: number };

export interface CustomBallPlacement {
  id: number;
  x: number;
  y: number;
}

export interface WorldDef {
  world: number; // 1..10
  tourId: TourId;
  name: string;
  subtitle: string;
  accentColor: string;
  worldTableId: string;
  worldTable: WorldTableSkin;
  requiredPrevStars: number;
}

export interface RuleSet {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  levelName: string;
  newRuleBanner?: string;
  bullets: string[];
  // Shared flags consumed selectively by UI and mode engines
  callEight?: boolean;
  callNine?: boolean;
  callEveryShot: boolean;
  ballInHandAnywhere: boolean;
  cushionRequired: boolean;
  threeFoulsLoss: boolean;
  scratchOnEightLoss?: boolean;
  pushOutAfterBreak?: boolean;
  alternatingBreak?: boolean;
  bossRaceTo: number;
}

export interface StageDef {
  id: string; // "1" .. "100"
  numericId: number; // 1 .. 100
  legacyId?: string;
  tourId: TourId;
  world: number; // 1 .. 10
  stageNumber: number; // 1 .. 10
  title: string;
  subtitle: string;
  tableSkinId: string;
  botTier: BotTier;
  botErrorScale: number;
  shotTimeSec: number; // >= 15
  guideMultiplier: number; // 1.0 -> 0.5
  firstContactGuideOnly: boolean; // stages 80+
  guideDisabled: boolean; // boss stages 90+
  breakOwner: BreakOwnerMode;
  safetyEnabled: boolean; // stages 40+
  snookerEnabled: boolean; // stages 70+
  ruleSet: RuleSet;
  winCondition: StageWinCondition;
  readonly rewardCoins: number;
  customBalls?: CustomBallPlacement[];
  cueBallStart?: { x: number; y: number };
}

export interface TurnContext {
  playKind: PlayKind;
  balls: Ball[];
  telemetry: ShotTelemetry;
  currentPlayer: 0 | 1;
  playerGroups: [PlayerGroup, PlayerGroup];
  isBreak: boolean;
  isPushOutShot?: boolean;
  calledPocketId: number | null;
  shotsTaken: number;
  consecutiveFouls: [number, number];
  foulsCommitted: number;
  bankDoneInStage: boolean;
  comboDoneInStage: boolean;
  orderedIndex: number;
  ruleSet: RuleSet;
  stageWinCondition?: StageWinCondition;
}

export interface TurnOutcome {
  foul: boolean;
  foulReason: string | null;
  ballInHand: boolean;
  kitchenOnly: boolean;
  nextPlayer: 0 | 1;
  continueTurn: boolean;
  assignedGroups: [PlayerGroup, PlayerGroup];
  consecutiveFouls: [number, number];
  rackOver: boolean;
  rackWinner: 0 | 1 | null;
  winReason: string | null;
  statusMessage: string;
  nextOrderedIndex: number;
  bankDoneAfterShot: boolean;
  comboDoneAfterShot: boolean;
  offerPushOut?: boolean;
  pushOutRespondPending?: boolean;
}

export interface StageProgressRecord {
  completed: boolean;
  stars: number;
}

export interface GameMode {
  id: TourId;
  label: string;
  shortLabel: string;
  description: string;
  worlds: WorldDef[];
  stages: StageDef[];
  getWorld: (worldNum: number) => WorldDef;
  getStage: (stageId: string) => StageDef | undefined;
  getWorldStages: (worldNum: number) => StageDef[];
  getRuleSetForStage: (stageNum: number) => RuleSet;
  getShotTimeForStage: (stageNum: number) => number;
  getQuickPlayShotTime: (tier: BotTier) => number;
  getQuickPlayRuleSet: () => RuleSet;
  createStageRack: (stage: StageDef) => Ball[];
  createQuickPlayRack: (seed?: number) => Ball[];
  getLegalTargetIds: (balls: Ball[], playerGroup: PlayerGroup, isBreak: boolean) => number[] | null;
  requiresPocketCall: (
    balls: Ball[],
    playerGroup: PlayerGroup,
    isBreak: boolean,
    ruleSet: RuleSet,
    winCondition?: StageWinCondition
  ) => boolean;
  evaluateTurn: (ctx: TurnContext) => TurnOutcome;
  computeStars: (params: {
    won: boolean;
    stage: StageDef;
    balls: Ball[];
    shotsTaken: number;
    foulsCommitted: number;
    avgShotRatioUsed: number;
  }) => number;
  computeBotShot: (params: {
    balls: Ball[];
    botGroup: PlayerGroup;
    difficulty: BotTier;
    isBreak: boolean;
    errorScale: number;
    safetyEnabled?: boolean;
    snookerEnabled?: boolean;
    ruleSet?: RuleSet;
    pushOutAvailable?: boolean;
  }) => { shot: ShotInput; calledPocketId: number | null; isPushOut?: boolean };
  botDecidePushOutAccept?: (balls: Ball[], difficulty: BotTier) => boolean;
  botPlaceCueBall: (
    balls: Ball[],
    botGroup: PlayerGroup,
    kitchenOnly: boolean
  ) => { x: number; y: number };
}
