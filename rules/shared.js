/**
 * Shared Pure-Logic Pool Rules Utilities
 * Handles event normalization, standard fouls, legal-shot checks,
 * ball-in-hand zones, 3-foul tracking, call-shot checks, and spotting.
 */

export const FOUL_SEVERITY = {
  loss_of_game: 100,
  three_consecutive_fouls: 95,
  cue_ball_pocketed: 80,
  cue_ball_off_table: 80,
  ball_off_table: 70,
  out_of_turn: 65,
  bad_placement: 60,
  double_hit: 55,
  balls_moving: 55,
  touched_ball: 50,
  jump_foul: 50,
  wrong_first_ball: 45,
  no_cushion: 40,
  illegal_break: 35,
  foot_off_floor: 30,
  cue_on_table: 30,
  template_foul: 30,
  shot_clock_expired: 25,
};

/**
 * Normalize pocketed ball entries to `{ ball: number, pocket: number | null, cushionsBeforePocket?: number }`.
 * Accepts numbers (`3`) or objects (`{ ball: 3, pocket: 0 }` / `{ id: 3, pocket: 0 }`).
 */
export function normalizePocketedBalls(rawList = []) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((item) => {
      if (typeof item === 'number') {
        return { ball: item, pocket: null, cushionsBeforePocket: undefined };
      }
      if (item && typeof item === 'object') {
        const ball = item.ball ?? item.id;
        if (typeof ball !== 'number') return null;
        return {
          ball,
          pocket: item.pocket ?? null,
          cushionsBeforePocket: item.cushionsBeforePocket ?? item.cushions_before_pocket,
        };
      }
      return null;
    })
    .filter(Boolean);
}

/**
 * Normalize shotEvents supporting both camelCase and snake_case inputs.
 */
export function normalizeShotEvents(raw = {}) {
  const firstContactBall = raw.firstContactBall ?? raw.first_contact_ball ?? null;
  const pocketedBalls = normalizePocketedBalls(raw.pocketedBalls ?? raw.pocketed_balls ?? []);
  const cushionAfterContact = Boolean(
    raw.cushionAfterContact ?? raw.cushion_after_contact ?? false
  );
  const cueBallPocketed = Boolean(raw.cueBallPocketed ?? raw.cue_ball_pocketed ?? false);
  const ballsOffTable = Array.isArray(raw.ballsOffTable ?? raw.balls_off_table)
    ? [...(raw.ballsOffTable ?? raw.balls_off_table)]
    : [];
  const cueBallOffTable = Boolean(
    raw.cueBallOffTable ?? raw.cue_ball_off_table ?? ballsOffTable.includes(0)
  );
  const objectBallsOffTable = ballsOffTable.filter((b) => b !== 0);

  return {
    firstContactBall,
    pocketedBalls,
    cushionAfterContact,
    cueBallPocketed,
    cueBallOffTable,
    ballsOffTable: objectBallsOffTable,
    rawBallsOffTable: ballsOffTable,
    calledBall: raw.calledBall ?? raw.called_ball ?? null,
    calledPocket: raw.calledPocket ?? raw.called_pocket ?? null,
    shotType: raw.shotType ?? raw.shot_type ?? 'normal', // 'normal' | 'break' | 'push_out' | 'safety'
    breakCushionCount: raw.breakCushionCount ?? raw.break_cushion_count ?? 0,
    breakCueBallCushion: Boolean(raw.breakCueBallCushion ?? raw.break_cue_ball_cushion ?? false),
    breakBallsCrossedHeadstring:
      raw.breakBallsCrossedHeadstring ?? raw.break_balls_crossed_headstring ?? 0,
    bankCushionCountBeforePocket:
      raw.bankCushionCountBeforePocket ?? raw.bank_cushion_count_before_pocket ?? null,
    isKickShot: Boolean(raw.isKickShot ?? raw.is_kick_shot ?? false),
    isComboOrCarom: Boolean(raw.isComboOrCarom ?? raw.is_combo_or_carom ?? false),
    comboContainedEight: Boolean(raw.comboContainedEight ?? raw.combo_contained_eight ?? false),
    cueBallTouched: Boolean(raw.cueBallTouched ?? raw.cue_ball_touched ?? false),
    ballTouched: Boolean(raw.ballTouched ?? raw.ball_touched ?? false),
    doubleHit: Boolean(raw.doubleHit ?? raw.double_hit ?? false),
    pushShot: Boolean(raw.pushShot ?? raw.push_shot ?? false),
    footOffFloor: Boolean(raw.footOffFloor ?? raw.foot_off_floor ?? false),
    ballsMoving: Boolean(raw.ballsMoving ?? raw.balls_moving ?? false),
    outOfTurn: Boolean(raw.outOfTurn ?? raw.out_of_turn ?? false),
    badPlacement: Boolean(raw.badPlacement ?? raw.bad_placement ?? false),
    jumpScoop: Boolean(raw.jumpScoop ?? raw.jump_scoop ?? false),
    isJumpShot: Boolean(raw.isJumpShot ?? raw.is_jump_shot ?? false),
    shotClockExpired: Boolean(raw.shotClockExpired ?? raw.shot_clock_expired ?? false),
    shotTimeSec: raw.shotTimeSec ?? raw.shot_time_sec ?? null,
    cueOnTable: Boolean(raw.cueOnTable ?? raw.cue_on_table ?? false),
    templateFoul: Boolean(raw.templateFoul ?? raw.template_foul ?? false),
    opponentAccepts: raw.opponentAccepts ?? raw.opponent_accepts ?? null,
    incomingChoice: raw.incomingChoice ?? raw.incoming_choice ?? null, // 'shoot' | 'pass'
    eightOnBreakChoice: raw.eightOnBreakChoice ?? raw.eight_on_break_choice ?? null, // 'rerack' | 'spot'
    filipinoOptionChoice: raw.filipinoOptionChoice ?? raw.filipino_option_choice ?? null,
    stalemate: Boolean(raw.stalemate ?? false),
  };
}

/**
 * Check standard WPA fouls against normalized events and game context.
 * @param {ReturnType<typeof normalizeShotEvents>} events
 * @param {object} context
 * @param {object} config
 * @returns {string[]} array of foul type identifiers
 */
export function detectStandardFouls(events, context = {}, config = {}) {
  const fouls = [];
  const {
    validFirstBalls = null, // array of valid object ball IDs, or null if any OB on table is valid
    requireFirstContact = true,
    requireCushionOrPot = true,
    jumpFoulExempt = false,
    shotClockLimitSec = null,
  } = context;

  if (events.cueBallPocketed) {
    fouls.push('cue_ball_pocketed');
  }
  if (events.cueBallOffTable) {
    fouls.push('cue_ball_off_table');
  }
  if (events.ballsOffTable.length > 0) {
    fouls.push('ball_off_table');
  }

  if (events.outOfTurn) {
    fouls.push('out_of_turn');
  }
  if (events.badPlacement) {
    fouls.push('bad_placement');
  }
  if (events.doubleHit || events.pushShot) {
    fouls.push('double_hit');
  }
  if (events.ballsMoving) {
    fouls.push('balls_moving');
  }
  if (events.cueBallTouched || (events.ballTouched && !config.cb_fouls_only)) {
    fouls.push('touched_ball');
  }
  if (events.footOffFloor) {
    fouls.push('foot_off_floor');
  }
  if (events.cueOnTable) {
    fouls.push('cue_on_table');
  }
  if (events.templateFoul) {
    fouls.push('template_foul');
  }

  const jumpBanned = events.isJumpShot && !config.jump_shots_allowed && !jumpFoulExempt;
  if (events.jumpScoop || jumpBanned) {
    fouls.push('jump_foul');
  }

  const clockExpired =
    events.shotClockExpired ||
    (shotClockLimitSec !== null &&
      typeof events.shotTimeSec === 'number' &&
      events.shotTimeSec > shotClockLimitSec);
  if (clockExpired) {
    fouls.push('shot_clock_expired');
  }

  // First contact check
  if (requireFirstContact) {
    if (events.firstContactBall === null || events.firstContactBall === undefined) {
      fouls.push('wrong_first_ball');
    } else if (Array.isArray(validFirstBalls) && !validFirstBalls.includes(events.firstContactBall)) {
      fouls.push('wrong_first_ball');
    }
  }

  // Cushion or pocket check (only meaningful if first contact was made; if no contact, wrong_first_ball already covers)
  if (
    requireCushionOrPot &&
    events.firstContactBall !== null &&
    events.firstContactBall !== undefined &&
    !events.cushionAfterContact &&
    events.pocketedBalls.length === 0
  ) {
    fouls.push('no_cushion');
  }

  return fouls;
}

/**
 * Pick the single most severe foul when multiple fouls happen on one stroke.
 * @param {string[]} fouls
 * @param {Record<string, number>} [customSeverity]
 * @returns {string | null}
 */
export function pickMostSevereFoul(fouls, customSeverity = FOUL_SEVERITY) {
  if (!fouls || fouls.length === 0) return null;
  let best = fouls[0];
  let bestScore = customSeverity[best] ?? 10;
  for (let i = 1; i < fouls.length; i += 1) {
    const f = fouls[i];
    const score = customSeverity[f] ?? 10;
    if (score > bestScore) {
      best = f;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Update the 3-consecutive-foul counter for a player.
 * Legal shot resets player's streak to 0.
 * Foul increments streak; warns at 2; triggers threeConsecutive at 3.
 */
export function updateFoulCounter(foulsArray, playerIndex, didFoul) {
  const next = [...foulsArray];
  if (didFoul) {
    next[playerIndex] = (next[playerIndex] || 0) + 1;
  } else {
    next[playerIndex] = 0;
  }
  const count = next[playerIndex];
  return {
    fouls: next,
    count,
    warning: didFoul && count === 2,
    threeConsecutive: didFoul && count >= 3,
  };
}

/**
 * Check if a specific ball was pocketed in the called pocket.
 */
export function isCalledBallInCalledPocket(pocketedBalls, calledBall, calledPocket) {
  if (calledBall === null || calledBall === undefined) return false;
  return pocketedBalls.some(
    (entry) =>
      entry.ball === calledBall &&
      (calledPocket === null || calledPocket === undefined || entry.pocket === calledPocket)
  );
}

/**
 * Check if a ball ID appears in normalized pocketedBalls.
 */
export function hasBallPocketed(pocketedBalls, ballId) {
  return pocketedBalls.some((entry) => entry.ball === ballId);
}

/**
 * Remove pocketed/off-table balls and add back spotted balls (preserving unique sorted order).
 */
export function updateRemainingBalls(remainingBalls, removedIds = [], spotIds = []) {
  const removedSet = new Set(removedIds);
  const nextSet = new Set(remainingBalls.filter((b) => !removedSet.has(b)));
  for (const s of spotIds) {
    if (s !== 0) nextSet.add(s);
  }
  return Array.from(nextSet).sort((a, b) => a - b);
}

/**
 * Return unique sorted spot list excluding cue ball (0).
 */
export function uniqueBalls(ballIds) {
  return Array.from(new Set(ballIds.filter((b) => typeof b === 'number' && b !== 0))).sort(
    (a, b) => a - b
  );
}

/**
 * Get next active player index (supports >2 players and eliminated flags).
 */
export function getNextPlayerIndex(currentPlayer, playerCount = 2, eliminated = []) {
  for (let offset = 1; offset <= playerCount; offset += 1) {
    const idx = (currentPlayer + offset) % playerCount;
    if (!eliminated[idx]) return idx;
  }
  return currentPlayer;
}

/**
 * Build standardized resolveShot return object.
 */
export function buildShotResult({
  foul = false,
  foulType = null,
  ballInHand = false,
  spotBalls = [],
  nextPlayer = 0,
  gameOver = false,
  winner = null,
  message = '',
}) {
  return {
    foul: Boolean(foul),
    foulType: foul ? foulType || 'foul' : null,
    ballInHand: ballInHand || false,
    spotBalls: Array.isArray(spotBalls) ? spotBalls : [],
    nextPlayer,
    gameOver: Boolean(gameOver),
    winner: winner ?? null,
    message,
  };
}
