export interface CueGuideMetricsInput {
  aimLength: number;
  isProSetting: boolean;
  stageGuideMultiplier?: number;
  guideDisabled?: boolean;
  firstContactOnly?: boolean;
  hideCueBallPathGuide?: boolean;
}

export interface CueGuideMetrics {
  maxGuideDistance: number;
  objectPathLength: number;
  deflectionLength: number;
  bounceLength: number;
  showCushionBounce: boolean;
}

export const UNCAPPED_GUIDE_REACH = 2600;

/**
 * Maps a cue's power rating (1.00 .. 1.20) to its shot-speed multiplier.
 * Neutral rating 1.00 maps to exactly 1.00 so bot and validator physics stay unchanged.
 */
export function getEffectivePowerMultiplier(cuePower: number): number {
  const safe = Number.isFinite(cuePower) && cuePower > 0 ? cuePower : 1;
  return Math.max(0.5, 1 + (safe - 1) * 1.25);
}

/**
 * Maps a cue's spin rating (1.00 .. 1.40) to its follow, draw, and side-English authority.
 * Neutral rating 1.00 maps to exactly 1.00 so center-ball and bot physics stay unchanged.
 */
export function getEffectiveSpinMultiplier(cueSpin: number): number {
  const safe = Number.isFinite(cueSpin) && cueSpin > 0 ? cueSpin : 1;
  return Math.max(0.5, 1 + (safe - 1) * 1.25);
}

/**
 * Computes exact aim-guide line lengths from the equipped cue's `aimLength` (1.00 .. 1.70)
 * and the active mode/stage/pro restrictions.
 */
export function computeCueGuideMetrics(input: CueGuideMetricsInput): CueGuideMetrics {
  const {
    aimLength,
    isProSetting,
    stageGuideMultiplier = 1,
    guideDisabled = false,
    firstContactOnly = false,
    hideCueBallPathGuide = false,
  } = input;

  if (guideDisabled) {
    return {
      maxGuideDistance: 0,
      objectPathLength: 0,
      deflectionLength: 0,
      bounceLength: 0,
      showCushionBounce: false,
    };
  }

  const safeAim = Number.isFinite(aimLength) && aimLength > 0 ? aimLength : 1;
  const safeGm =
    Number.isFinite(stageGuideMultiplier) && stageGuideMultiplier >= 0
      ? stageGuideMultiplier
      : 1;
  const aimBonus = Math.max(0, safeAim - 1);

  const isReducedStage = safeGm < 0.999;
  const isRestricted = isProSetting || isReducedStage;

  let baseGuide = UNCAPPED_GUIDE_REACH;
  let scaleFactor = 1;

  if (isRestricted) {
    const userProCap = isProSetting ? 0.42 : 1;
    baseGuide = isReducedStage ? 880 * safeGm * userProCap : 340;
    scaleFactor = safeGm * userProCap;
  }

  const maxGuideDistance = isRestricted ? Math.round(baseGuide * safeAim) : UNCAPPED_GUIDE_REACH;
  const objectPathLength = Math.round((72 + aimBonus * 455) * scaleFactor);
  const deflectionLength = Math.round((46 + aimBonus * 215) * scaleFactor);
  const bounceLength = Math.round((85 + aimBonus * 535) * scaleFactor);

  const showCushionBounce =
    !isProSetting &&
    !firstContactOnly &&
    !hideCueBallPathGuide &&
    safeGm >= 0.85;

  return {
    maxGuideDistance,
    objectPathLength,
    deflectionLength,
    bounceLength,
    showCushionBounce,
  };
}
