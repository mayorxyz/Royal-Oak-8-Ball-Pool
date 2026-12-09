/**
 * Pool Game Rules Engine Configuration
 * All rule flags default to WPA (World Pool-Billiard Association) standards where defined.
 * Flags marked `// TODO verify` represent league variants, assumed rules, or unstandardized options.
 */

export const DEFAULT_CONFIG = {
  // General / Shared WPA flags
  cb_fouls_only: false, // WPA 2025+ uses all-ball fouls; set true for cue-ball-fouls-only leagues // TODO verify
  jump_shots_allowed: true, // WPA allows legal jump shots; set false to ban jump shots // TODO verify
  break_alternates_or_winner_breaks: 'winner', // 'winner' | 'alternate' // TODO verify
  slop_counts: false, // WPA uses call-shot where applicable; set true for slop/APA-style // TODO verify
  three_ball_break_rule: false, // WPA uses 4-ball-to-cushion break; set true for 3-point break rule // TODO verify

  // 8-Ball flags
  three_foul_rule_8ball: true, // WPA 8-ball 3-consecutive-foul loss; false in many leagues // TODO verify
  open_table_8_combo_allowed: false, // WPA forbids 8-ball mid-combo on open table; true in VNEA // TODO verify
  eight_on_break_wins: false, // WPA spots 8 or re-racks on break; true in some leagues // TODO verify
  scratch_on_8_loses: false, // WPA loses only if 8 is potted on foul; true if any scratch on 8 loses // TODO verify
  bih_8ball_break_foul: 'behind_headstring', // 'behind_headstring' | 'anywhere' // TODO verify

  // 9-Ball & 10-Ball flags
  push_out_enabled: true, // WPA 9-ball / 10-ball push-out on shot 2 after legal break
  bih_9ball_break_foul: 'anywhere', // 'anywhere' | 'behind_headstring' // TODO verify
  ten_ball_early_combo_wins: false, // Per spec, 10 only wins as last ball in called pocket // TODO verify

  // 14.1 Straight Pool flags
  straight_pool_target_score: 125, // Configurable: 100 | 125 | 150
  straight_pool_spot_uncalled: false, // WPA leaves uncalled legal pots down; true to spot them // TODO verify
  straight_pool_opening_break_foul_rebreak: true, // Opponent may accept or force re-break on opening break foul // TODO verify

  // One Pocket flags
  one_pocket_rerack_if_any_ball_pocketed: false, // Optional variant: re-rack if ball pocketed on break // TODO verify
  one_pocket_jump_foul_exempt: false, // false = WPA; true = onepocket.org jump foul exemption // TODO verify
  one_pocket_stalemate_rerack: true, // Re-rack on stalemate // TODO verify

  // Bank Pool flags
  bank_pool_short_rack: false, // false = 15 balls (win at 8); true = 9 balls (win at 5)
  bank_pool_foul_penalty: -1, // Assumed -1 point from one-pocket // TODO verify
  bank_pool_stalemate_rerack: true, // Re-rack on stalemate // TODO verify

  // Blackball flags
  blackball_two_visits: true, // WPA/English 8-ball 2-visits penalty on foul // TODO verify
  blackball_shot_clock_sec: 60, // 60s shot clock in Blackball
  blackball_three_foul_loss: false, // Not standard in Blackball; enable via flag if desired // TODO verify

  // Rotation flags
  rotation_tie_bonus: true, // At 60-60, award bonus point to last legal potter // TODO verify
  rotation_filipino_option: true, // Allow incoming player after foul to spot/shoot from headstring // TODO verify

  // Cutthroat flags
  cutthroat_foul_mode: 'bih_anywhere', // 'bih_anywhere' | 'bih_behind_headstring' | 'spot_on_foul' // TODO verify
  cutthroat_three_foul_eliminates: false, // No governing standard for 3-foul in Cutthroat // TODO verify
};

/**
 * Merge user overrides onto DEFAULT_CONFIG without mutating defaults.
 * @param {Partial<typeof DEFAULT_CONFIG>} [overrides]
 */
export function createConfig(overrides = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...overrides,
  };
}
