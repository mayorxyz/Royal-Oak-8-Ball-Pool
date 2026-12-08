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
export const CUSHION_RESTITUTION = 0.8;
export const JAW_RESTITUTION = 0.72;

// Rolling & sliding friction (px/s^2 and damping)
export const ROLLING_DECEL = 115;
export const LINEAR_DAMPING = 0.9965;
export const SPIN_TRANSFER_RATE = 4.2;
export const SPIN_Z_DECAY = 0.992;
export const SLEEP_SPEED = 4.5;

// Shot power limits
export const MIN_SHOT_SPEED = 140;
export const MAX_SHOT_SPEED = 1480;

// Pocket geometry
export const CORNER_CUT = 33;
export const SIDE_CUT = 25.5;
export const POCKET_CAPTURE_CORNER = 21.5;
export const POCKET_CAPTURE_SIDE = 20.0;
