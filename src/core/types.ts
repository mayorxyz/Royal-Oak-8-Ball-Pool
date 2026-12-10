export type BallGroup = 'cue' | 'solid' | 'stripe' | 'eight';

export interface Ball {
  id: number; // 0 = cue ball, 1-7 = solids, 8 = 8-ball, 9-15 = stripes
  group: BallGroup;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spinVx: number;
  spinVy: number;
  spinZ: number;
  visualAngle: number;
  orientation: number[]; // row-major 3x3 rotation matrix
  pocketed: boolean;
  sinking: boolean;
  sinkProgress: number; // 0 -> 1
  sinkPocketId: number | null;
}

export interface Pocket {
  id: number;
  name: string;
  x: number;
  y: number;
  visualRadius: number;
  captureRadius: number;
  isCorner: boolean;
}

export interface CushionSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  nx: number; // inward unit normal X
  ny: number; // inward unit normal Y
  isJaw: boolean;
}

export interface PhysicsEvent {
  type: 'ball_hit' | 'cushion_hit' | 'pocket' | 'cue_strike';
  speed: number;
  ballA: number;
  ballB?: number;
  pocketId?: number;
  x: number;
  y: number;
}

export interface ShotInput {
  angle: number; // radians
  power: number; // 0..1
  spinX: number; // -1 (left) .. 1 (right)
  spinY: number; // -1 (back/draw) .. 1 (top/follow)
}

export interface ShotTelemetry {
  firstContactBallId: number | null;
  pocketedBallIds: number[];
  pocketedBallPockets: Record<number, number>; // ballId -> pocketId
  cueScratched: boolean;
  railHitAfterContact: boolean;
  cushionHitsTotal: number;
  ballOffTable: boolean;
  events: PhysicsEvent[];
}
