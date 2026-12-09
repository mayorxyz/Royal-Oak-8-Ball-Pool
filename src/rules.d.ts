declare module '../../rules/index.js' {
  export interface RulesConfig {
    [key: string]: unknown;
  }

  export interface RulesState {
    game: string;
    config: RulesConfig;
    currentPlayer: 0 | 1;
    breaker: 0 | 1;
    groups?: [string | null, string | null];
    openTable?: boolean;
    isBreak: boolean;
    awaitingBreakDecision?: boolean;
    ballInHand: false | 'anywhere' | 'behind_headstring';
    remainingBalls: number[];
    fouls: [number, number];
    shotCount: number;
    gameOver: boolean;
    winner: number | null;
    [key: string]: unknown;
  }

  export interface PocketedBallEvent {
    ball: number;
    pocket: number | null;
    cushionsBeforePocket?: number;
  }

  export interface RulesShotEvents {
    firstContactBall?: number | null;
    pocketedBalls?: Array<number | PocketedBallEvent>;
    cushionAfterContact?: boolean;
    cueBallPocketed?: boolean;
    cueBallOffTable?: boolean;
    ballsOffTable?: number[];
    calledBall?: number | null;
    calledPocket?: number | null;
    shotType?: 'normal' | 'break' | 'push_out' | 'safety';
    breakCushionCount?: number;
    breakCueBallCushion?: boolean;
    breakBallsCrossedHeadstring?: number;
    opponentAccepts?: boolean | null;
    incomingChoice?: 'shoot' | 'pass' | null;
    eightOnBreakChoice?: 'rerack' | 'spot' | null;
  }

  export interface RulesShotResult {
    foul: boolean;
    foulType: string | null;
    ballInHand: false | 'anywhere' | 'behind_headstring';
    spotBalls: number[];
    nextPlayer: number;
    gameOver: boolean;
    winner: number | null;
    message: string;
  }

  export interface RulesGameModule {
    setup: (options?: { config?: Partial<RulesConfig>; breaker?: 0 | 1 }) => RulesState;
    rack: () => number[];
    resolveShot: (state: RulesState, rawEvents?: RulesShotEvents) => RulesShotResult;
    checkWin: (state: RulesState) => { gameOver: boolean; winner: number | null };
  }

  export function selectGame(name: string): RulesGameModule;
  export function createConfig(overrides?: Partial<RulesConfig>): RulesConfig;
}
