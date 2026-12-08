export const HARD_MIN_SHOT_TIME_SEC = 15;

export function enforceShotTimeFloor(seconds: number): number {
  return Math.max(HARD_MIN_SHOT_TIME_SEC, Math.round(seconds));
}

export function computeTourShotTimeSec(
  stageNumber: number,
  maxSeconds = 60,
  minSeconds = HARD_MIN_SHOT_TIME_SEC
): number {
  const clampedStage = Math.max(1, Math.min(100, stageNumber));
  const raw = Math.round(maxSeconds - ((maxSeconds - minSeconds) * (clampedStage - 1)) / 99);
  return enforceShotTimeFloor(raw);
}

export interface ShotTimerTick {
  remainingSec: number;
  isUrgent: boolean; // <= 5s
  timedOut: boolean;
  tickSecond: number | null; // whole second when crossing 5,4,3,2,1
  hapticAtThree: boolean;
}

export function stepShotTimer(
  currentRemainingSec: number,
  dt: number,
  isBallsMoving: boolean,
  isPaused: boolean,
  lastTickedWholeSec: number | null
): ShotTimerTick {
  if (isBallsMoving || isPaused) {
    const ceilVal = Math.max(0, Math.ceil(currentRemainingSec));
    return {
      remainingSec: currentRemainingSec,
      isUrgent: ceilVal <= 5,
      timedOut: false,
      tickSecond: null,
      hapticAtThree: false,
    };
  }

  const next = Math.max(0, currentRemainingSec - dt);
  const prevWhole = Math.ceil(currentRemainingSec);
  const nextWhole = Math.ceil(next);
  const crossedSecond = nextWhole !== prevWhole && nextWhole > 0 && nextWhole <= 5;
  const tickSecond =
    crossedSecond && nextWhole !== lastTickedWholeSec ? nextWhole : null;

  return {
    remainingSec: next,
    isUrgent: nextWhole <= 5,
    timedOut: next <= 0,
    tickSecond,
    hapticAtThree: tickSecond === 3,
  };
}
