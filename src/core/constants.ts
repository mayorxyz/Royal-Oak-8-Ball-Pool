export const TABLE_WIDTH = 1000;
export const TABLE_HEIGHT = 500;
export const RAIL_THICKNESS = 56;
export const OUTER_WIDTH = TABLE_WIDTH + RAIL_THICKNESS * 2;
export const OUTER_HEIGHT = TABLE_HEIGHT + RAIL_THICKNESS * 2;

export const BALL_RADIUS = 13.5;
export const BALL_DIAMETER = BALL_RADIUS * 2;

// Head string (kitchen line) and foot spot (rack apex)
export const HEAD_STRING_X = TABLE_WIDTH * 0.25; // 250
export const FOOT_SPOT_X = TABLE_WIDTH * 0.75; // 750
export const CENTER_Y = TABLE_HEIGHT * 0.5; // 250

// Fixed 120Hz physics constants
export const FIXED_HZ = 120;
export const FIXED_DT = 1 / FIXED_HZ;
export const PHYSICS_SUBSTEPS = 3; // 360Hz effective collision resolution

// Restitution & friction
export const BALL_RESTITUTION = 0.95;
export const CUSHION_RESTITUTION = 0.85; // hard hits lose more in collisions.ts
export const JAW_RESTITUTION = 0.72;

// Rolling & sliding friction (px/s^2 and damping)
export const ROLLING_DECEL = 70;
export const SLIDING_DECEL = 700; // cloth grip while a ball skids
export const LINEAR_DAMPING = 0.998;
export const SPIN_TRANSFER_RATE = 4.2;
export const SPIN_Z_DECAY = 0.992;
export const SLEEP_SPEED = 4;

// Shot power limits
export const MIN_SHOT_SPEED = 120;
export const MAX_SHOT_SPEED = 2600;

// Pocket geometry
export const CORNER_CUT = 38; // mouth about 2 ball widths
export const SIDE_CUT = 29; // slightly wider than corners, as on a real table
export const POCKET_CAPTURE_CORNER = 21.5;
export const POCKET_CAPTURE_SIDE = 20.0;