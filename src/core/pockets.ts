import {
  CORNER_CUT,
  POCKET_CAPTURE_CORNER,
  POCKET_CAPTURE_SIDE,
  SIDE_CUT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from './constants';
import { CushionSegment, Pocket } from './types';

function makeSegment(x1: number, y1: number, x2: number, y2: number, isJaw: boolean): CushionSegment {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x1,
    y1,
    x2,
    y2,
    nx: -dy / len,
    ny: dx / len,
    isJaw,
  };
}

// Recess the pocket centers slightly from the playing surface toward the frame.
const POCKET_FRAME_OFFSET = 16;

export const POCKETS: Pocket[] = [
  {
    id: 0,
    name: 'Top-Left',
    x: -3 - POCKET_FRAME_OFFSET,
    y: -3 - POCKET_FRAME_OFFSET,
    visualRadius: 24.5,
    captureRadius: POCKET_CAPTURE_CORNER,
    isCorner: true,
  },
  {
    id: 1,
    name: 'Top-Middle',
    x: TABLE_WIDTH / 2,
    y: -10 - POCKET_FRAME_OFFSET,
    visualRadius: 22.5,
    captureRadius: POCKET_CAPTURE_SIDE,
    isCorner: false,
  },
  {
    id: 2,
    name: 'Top-Right',
    x: TABLE_WIDTH + 3 + POCKET_FRAME_OFFSET,
    y: -3 - POCKET_FRAME_OFFSET,
    visualRadius: 24.5,
    captureRadius: POCKET_CAPTURE_CORNER,
    isCorner: true,
  },
  {
    id: 3,
    name: 'Bottom-Left',
    x: -3 - POCKET_FRAME_OFFSET,
    y: TABLE_HEIGHT + 3 + POCKET_FRAME_OFFSET,
    visualRadius: 24.5,
    captureRadius: POCKET_CAPTURE_CORNER,
    isCorner: true,
  },
  {
    id: 4,
    name: 'Bottom-Middle',
    x: TABLE_WIDTH / 2,
    y: TABLE_HEIGHT + 10 + POCKET_FRAME_OFFSET,
    visualRadius: 22.5,
    captureRadius: POCKET_CAPTURE_SIDE,
    isCorner: false,
  },
  {
    id: 5,
    name: 'Bottom-Right',
    x: TABLE_WIDTH + 3 + POCKET_FRAME_OFFSET,
    y: TABLE_HEIGHT + 3 + POCKET_FRAME_OFFSET,
    visualRadius: 24.5,
    captureRadius: POCKET_CAPTURE_CORNER,
    isCorner: true,
  },
];

const midX = TABLE_WIDTH / 2;
const jawDepth = 22;
const sideJawFlare = 6;

export const CUSHION_SEGMENTS: CushionSegment[] = [
  makeSegment(CORNER_CUT, 0, midX - SIDE_CUT, 0, false),
  makeSegment(midX - SIDE_CUT, 0, midX - SIDE_CUT + sideJawFlare, -jawDepth, true),
  makeSegment(midX + SIDE_CUT - sideJawFlare, -jawDepth, midX + SIDE_CUT, 0, true),
  makeSegment(midX + SIDE_CUT, 0, TABLE_WIDTH - CORNER_CUT, 0, false),

  makeSegment(TABLE_WIDTH - CORNER_CUT, 0, TABLE_WIDTH - CORNER_CUT + 22, -22, true),
  makeSegment(TABLE_WIDTH + 22, CORNER_CUT - 22, TABLE_WIDTH, CORNER_CUT, true),

  makeSegment(TABLE_WIDTH, CORNER_CUT, TABLE_WIDTH, TABLE_HEIGHT - CORNER_CUT, false),

  makeSegment(TABLE_WIDTH, TABLE_HEIGHT - CORNER_CUT, TABLE_WIDTH + 22, TABLE_HEIGHT - CORNER_CUT + 22, true),
  makeSegment(TABLE_WIDTH - CORNER_CUT + 22, TABLE_HEIGHT + 22, TABLE_WIDTH - CORNER_CUT, TABLE_HEIGHT, true),

  makeSegment(TABLE_WIDTH - CORNER_CUT, TABLE_HEIGHT, midX + SIDE_CUT, TABLE_HEIGHT, false),
  makeSegment(midX + SIDE_CUT, TABLE_HEIGHT, midX + SIDE_CUT - sideJawFlare, TABLE_HEIGHT + jawDepth, true),
  makeSegment(midX - SIDE_CUT + sideJawFlare, TABLE_HEIGHT + jawDepth, midX - SIDE_CUT, TABLE_HEIGHT, true),
  makeSegment(midX - SIDE_CUT, TABLE_HEIGHT, CORNER_CUT, TABLE_HEIGHT, false),

  makeSegment(CORNER_CUT, TABLE_HEIGHT, CORNER_CUT - 22, TABLE_HEIGHT + 22, true),
  makeSegment(-22, TABLE_HEIGHT - CORNER_CUT + 22, 0, TABLE_HEIGHT - CORNER_CUT, true),

  makeSegment(0, TABLE_HEIGHT - CORNER_CUT, 0, CORNER_CUT, false),

  makeSegment(0, CORNER_CUT, -22, CORNER_CUT - 22, true),
  makeSegment(CORNER_CUT - 22, -22, CORNER_CUT, 0, true),
];

export function checkPocketCapture(x: number, y: number): Pocket | null {
  for (let i = 0; i < POCKETS.length; i++) {
    const p = POCKETS[i];
    const dx = x - p.x;
    const dy = y - p.y;
    if (dx * dx + dy * dy <= p.captureRadius * p.captureRadius) {
      return p;
    }
  }
  return null;
}
