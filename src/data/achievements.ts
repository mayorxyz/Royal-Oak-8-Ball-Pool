import { AchievementTier, ECONOMY_CONFIG } from '../economy/config';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  tier: AchievementTier;
  readonly rewardCoins: number;
  target: number;
}

type RawAchievementDef = Omit<AchievementDef, 'rewardCoins'>;

const RAW_ACHIEVEMENTS: RawAchievementDef[] = [
  // ============================================================================
  // BRONZE (Early Milestones - Requires actual effort, not just tutorials)
  // ============================================================================
  {
    id: 'first_10_wins',
    title: 'Proving Grounds',
    description: 'Secure 10 match victories against any opponent.',
    tier: 'bronze',
    target: 10,
  },
  {
    id: 'pots_100',
    title: 'Sharpshooter',
    description: 'Pocket 100 object balls across any game modes.',
    tier: 'bronze',
    target: 100,
  },
  {
    id: 'tournaments_entered_5',
    title: 'Circuit Rookie',
    description: 'Enter 5 official tournaments.',
    tier: 'bronze',
    target: 5,
  },

  // ============================================================================
  // SILVER (Mid-Game Mastery - Requires consistent play and skill development)
  // ============================================================================
  {
    id: 'wins_50',
    title: 'Veteran Player',
    description: 'Secure 50 match victories.',
    tier: 'silver',
    target: 50,
  },
  {
    id: 'pots_500',
    title: 'Pocket Protector',
    description: 'Pocket 500 object balls across your career.',
    tier: 'silver',
    target: 500,
  },
  {
    id: 'collector_10',
    title: 'Arsenal Builder',
    description: 'Own at least 10 different cosmetic items (cues, tables, or ball sets).',
    tier: 'silver',
    target: 10,
  },
  {
    id: 'streak_7',
    title: 'Break and Run',
    description: 'Pocket 7 balls in a single, uninterrupted turn.',
    tier: 'silver',
    target: 7,
  },
  {
    id: 'world_3_clear',
    title: 'Tour Contender',
    description: 'Complete all 10 stages of World 3: Championship Tour.',
    tier: 'silver',
    target: 10,
  },
  {
    id: 'nine_world_5_clear',
    title: '9-Ball Contender',
    description: 'Complete all 10 stages of 9-Ball World 5.',
    tier: 'silver',
    target: 10,
  },

  // ============================================================================
  // GOLD (Late Mid-Game Dedication - Requires strategic play and economy management)
  // ============================================================================
  {
    id: 'wins_150',
    title: 'Table Titan',
    description: 'Secure 150 match victories.',
    tier: 'gold',
    target: 150,
  },
  {
    id: 'pots_1500',
    title: 'Centurion Elite',
    description: 'Pocket 1,500 object balls across your career.',
    tier: 'gold',
    target: 1500,
  },
  {
    id: 'tournaments_won_3',
    title: 'Circuit Veteran',
    description: 'Claim victory in 3 official tournaments.',
    tier: 'gold',
    target: 3,
  },
  {
    id: 'world_6_clear',
    title: 'Desert Dominator',
    description: 'Complete all 10 stages of World 6: Desert Cantina.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'world_1_stars_30',
    title: 'Neighborhood Perfection',
    description: 'Earn a flawless 30 stars in World 1: Neighborhood Hall.',
    tier: 'gold',
    target: 30,
  },
  {
    id: 'world_4_stars_30',
    title: 'Copper Perfection',
    description: 'Earn a flawless 30 stars in World 4: Copper Parlor.',
    tier: 'gold',
    target: 30,
  },

  // ============================================================================
  // PLATINUM (End-Game Completionist - Reserved for the absolute best players)
  // ============================================================================
  {
    id: 'wins_500',
    title: 'Immortal Rack',
    description: 'Secure 500 match victories. A true master of the table.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'pots_5000',
    title: 'Infinite Break',
    description: 'Pocket 5,000 object balls across your career.',
    tier: 'platinum',
    target: 5000,
  },
  {
    id: 'tournaments_won_10',
    title: 'Circuit Legend',
    description: 'Claim victory in 10 official tournaments.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'wealth_100k',
    title: 'High Roller',
    description: 'Accumulate 100,000 total coins earned throughout your career.',
    tier: 'platinum',
    target: 100000,
  },
  {
    id: 'collector_30',
    title: 'Museum Curator',
    description: 'Own at least 30 different cosmetic items.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'world_8_clear',
    title: 'Glacier Master',
    description: 'Complete all 10 stages of World 8: Glacier Lodge.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'world_10_clear',
    title: 'Grand Champion',
    description: 'Complete all 10 stages of World 10: Grand Championship.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'nine_world_10_clear',
    title: '9-Ball Apex',
    description: 'Complete all 10 stages of 9-Ball World 10: Nine Ball Masters.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'world_8_stars_30',
    title: 'Glacier Perfection',
    description: 'Earn a flawless 30 stars in World 8: Glacier Lodge.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'world_10_stars_30',
    title: 'Grand Perfection',
    description: 'Earn a flawless 30 stars in World 10: Grand Championship.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'nine_world_10_stars_30',
    title: '9-Ball Perfection',
    description: 'Earn a flawless 30 stars in 9-Ball World 10: Nine Ball Masters.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'global_perfection',
    title: 'Undisputed Legend',
    description: 'Earn 3 stars on every single stage across all 10 Worlds (300 total stars).',
    tier: 'platinum',
    target: 300,
  },
  // Add these to your RAW_ACHIEVEMENTS array:

  // ============================================================================
  // BRONZE (Early Milestones - Skill Introduction)
  // ============================================================================
  {
    id: 'bank_shot_10',
    title: 'Angle Master',
    description: 'Successfully pocket 10 bank shots (cushion-first pots).',
    tier: 'bronze',
    target: 10,
  },
  {
    id: 'safety_20',
    title: 'Defensive Mind',
    description: 'Execute 20 successful safety shots that leave your opponent snookered.',
    tier: 'bronze',
    target: 20,
  },
  {
    id: 'break_pot_5',
    title: 'Break Shot Specialist',
    description: 'Pocket a ball on the break shot 5 times.',
    tier: 'bronze',
    target: 5,
  },
  {
    id: 'practice_time_30',
    title: 'Dedicated Student',
    description: 'Spend 30 minutes in practice mode.',
    tier: 'bronze',
    target: 30,
  },
  {
    id: 'different_tables_5',
    title: 'Table Explorer',
    description: 'Play matches on 5 different table skins.',
    tier: 'bronze',
    target: 5,
  },

  // ============================================================================
  // SILVER (Mid-Game Mastery - Advanced Techniques)
  // ============================================================================
  {
    id: 'kick_shot_15',
    title: 'Geometry Expert',
    description: 'Successfully execute 15 kick shots (cue ball hits cushion before object ball).',
    tier: 'silver',
    target: 15,
  },
  {
    id: 'combo_10',
    title: 'Combo King',
    description: 'Pocket 10 combo shots (one ball pots another into a pocket).',
    tier: 'silver',
    target: 10,
  },
  {
    id: 'win_streak_5',
    title: 'Hot Streak',
    description: 'Win 5 matches in a row without losing.',
    tier: 'silver',
    target: 5,
  },
  {
    id: 'beat_hard_bot_10',
    title: 'Bot Crusher',
    description: 'Defeat Hard difficulty bots 10 times.',
    tier: 'silver',
    target: 10,
  },
  {
    id: 'nine_ball_wins_20',
    title: '9-Ball Specialist',
    description: 'Win 20 matches in 9-Ball game mode.',
    tier: 'silver',
    target: 20,
  },
  {
    id: 'eight_ball_wins_20',
    title: '8-Ball Specialist',
    description: 'Win 20 matches in 8-Ball game mode.',
    tier: 'silver',
    target: 20,
  },
  {
    id: 'foul_force_25',
    title: 'Pressure Player',
    description: 'Force your opponent to commit 25 fouls through strategic safety play.',
    tier: 'silver',
    target: 25,
  },
  {
    id: 'daily_streak_7',
    title: 'Weekly Warrior',
    description: 'Log in and play at least one match for 7 consecutive days.',
    tier: 'silver',
    target: 7,
  },
  {
    id: 'coins_spent_10k',
    title: 'Big Spender',
    description: 'Spend 10,000 coins in the shop on cosmetics.',
    tier: 'silver',
    target: 10000,
  },

  // ============================================================================
  // GOLD (Late Mid-Game Dedication - Elite Skills)
  // ============================================================================
  {
    id: 'mass_shot_20',
    title: 'Massé Maestro',
    description: 'Successfully execute 20 massé shots (extreme curve on cue ball).',
    tier: 'gold',
    target: 20,
  },
  {
    id: 'jump_shot_15',
    title: 'Aerial Ace',
    description: 'Successfully execute 15 jump shots over obstructing balls.',
    tier: 'gold',
    target: 15,
  },
  {
    id: 'win_streak_10',
    title: 'Unstoppable Force',
    description: 'Win 10 matches in a row without losing.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'beat_legendary_bot_5',
    title: 'Legendary Slayer',
    description: 'Defeat Legendary difficulty bots 5 times.',
    tier: 'gold',
    target: 5,
  },
  {
    id: 'perfect_game_3',
    title: 'Flawless Victory',
    description: 'Win 3 matches where your opponent doesn\'t pocket a single ball.',
    tier: 'gold',
    target: 3,
  },
  {
    id: 'break_and_run_3',
    title: 'Break and Run Master',
    description: 'Win 3 matches by potting all your balls in a single continuous break (no opponent turns).',
    tier: 'gold',
    target: 3,
  },
  {
    id: 'long_bank_10',
    title: 'Long Range Sniper',
    description: 'Successfully pocket 10 long-distance bank shots (over 70% of table length).',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'nine_ball_9_on_break_5',
    title: 'Golden Break',
    description: 'Pocket the 9-ball on the break shot 5 times in 9-Ball mode.',
    tier: 'gold',
    target: 5,
  },
  {
    id: 'accuracy_80_20',
    title: 'Precision Player',
    description: 'Complete 20 matches with a pot accuracy of 80% or higher.',
    tier: 'gold',
    target: 20,
  },
  {
    id: 'comeback_wins_5',
    title: 'Clutch Performer',
    description: 'Win 5 matches where you were behind by 2+ balls with only 3 balls remaining.',
    tier: 'gold',
    target: 5,
  },

  // ============================================================================
  // PLATINUM (End-Game Completionist - Ultimate Mastery)
  // ============================================================================
  {
    id: 'bank_shot_200',
    title: 'Cushion Virtuoso',
    description: 'Successfully pocket 200 bank shots throughout your career.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'safety_500',
    title: 'Defensive Legend',
    description: 'Execute 500 successful safety shots that leave your opponent snookered.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'win_streak_20',
    title: 'Dominant Force',
    description: 'Win 20 matches in a row without losing.',
    tier: 'platinum',
    target: 20,
  },
  {
    id: 'beat_legendary_bot_25',
    title: 'Bot Annihilator',
    description: 'Defeat Legendary difficulty bots 25 times.',
    tier: 'platinum',
    target: 25,
  },
  {
    id: 'perfect_game_10',
    title: 'Untouchable',
    description: 'Win 10 matches where your opponent doesn\'t pocket a single ball.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'break_and_run_10',
    title: 'One-Break Wonder',
    description: 'Win 10 matches by potting all your balls in a single continuous break.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'different_cues_20',
    title: 'Cue Connoisseur',
    description: 'Win at least one match using 20 different cue sticks.',
    tier: 'platinum',
    target: 20,
  },
  {
    id: 'daily_streak_30',
    title: 'Monthly Master',
    description: 'Log in and play at least one match for 30 consecutive days.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'coins_spent_100k',
    title: 'Whale Status',
    description: 'Spend 100,000 coins in the shop on cosmetics.',
    tier: 'platinum',
    target: 100000,
  },
  {
    id: 'all_game_modes_50',
    title: 'Versatile Virtuoso',
    description: 'Win 50 matches each in 8-Ball, 9-Ball, and Tournament modes (150 total).',
    tier: 'platinum',
    target: 150,
  },
  {
    id: 'mass_shot_100',
    title: 'Curve Master',
    description: 'Successfully execute 100 massé shots throughout your career.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'jump_shot_75',
    title: 'Airborne Artist',
    description: 'Successfully execute 75 jump shots throughout your career.',
    tier: 'platinum',
    target: 75,
  },
  // Add these to your RAW_ACHIEVEMENTS array:

  // ============================================================================
  // BRONZE (Early Milestones - Skill Introduction)
  // ============================================================================
  {
    id: 'matches_played_25',
    title: 'Getting Started',
    description: 'Play 25 matches in any game mode.',
    tier: 'bronze',
    target: 25,
  },
  {
    id: 'play_time_1h',
    title: 'First Hour',
    description: 'Spend 1 hour total playing the game.',
    tier: 'bronze',
    target: 60, // minutes
  },
  {
    id: 'corner_pots_50',
    title: 'Corner Specialist',
    description: 'Pocket 50 balls into corner pockets.',
    tier: 'bronze',
    target: 50,
  },
  {
    id: 'side_pots_30',
    title: 'Middle Pocket Master',
    description: 'Pocket 30 balls into side (middle) pockets.',
    tier: 'bronze',
    target: 30,
  },
  {
    id: 'draw_shots_20',
    title: 'Backspin Beginner',
    description: 'Successfully execute 20 draw (backspin) shots.',
    tier: 'bronze',
    target: 20,
  },
  {
    id: 'follow_shots_20',
    title: 'Topspin Trainee',
    description: 'Successfully execute 20 follow (topspin) shots.',
    tier: 'bronze',
    target: 20,
  },
  {
    id: 'stun_shots_15',
    title: 'Stop Shot Starter',
    description: 'Successfully execute 15 stun (stop) shots.',
    tier: 'bronze',
    target: 15,
  },
  {
    id: 'scratch_free_10',
    title: 'Clean Break',
    description: 'Complete 10 matches without scratching the cue ball.',
    tier: 'bronze',
    target: 10,
  },
  {
    id: 'beat_attacker_3',
    title: 'Attacker Tamed',
    description: 'Defeat 3 Attacker-style bots.',
    tier: 'bronze',
    target: 3,
  },
  {
    id: 'beat_defender_3',
    title: 'Safety Breaker',
    description: 'Defeat 3 Safety Player-style bots.',
    tier: 'bronze',
    target: 3,
  },

  // ============================================================================
  // SILVER (Mid-Game Mastery - Advanced Techniques)
  // ============================================================================
  {
    id: 'matches_played_100',
    title: 'Table Regular',
    description: 'Play 100 matches in any game mode.',
    tier: 'silver',
    target: 100,
  },
  {
    id: 'play_time_5h',
    title: 'Dedicated Player',
    description: 'Spend 5 hours total playing the game.',
    tier: 'silver',
    target: 300, // minutes
  },
  {
    id: 'double_pots_15',
    title: 'Double Trouble',
    description: 'Pocket 2 balls in a single shot 15 times.',
    tier: 'silver',
    target: 15,
  },
  {
    id: 'cannon_shots_20',
    title: 'Cannon Commander',
    description: 'Execute 20 cannon shots (cue ball pots via object ball contact).',
    tier: 'silver',
    target: 20,
  },
  {
    id: 'draw_shots_100',
    title: 'Backspin Expert',
    description: 'Successfully execute 100 draw (backspin) shots.',
    tier: 'silver',
    target: 100,
  },
  {
    id: 'follow_shots_100',
    title: 'Topspin Expert',
    description: 'Successfully execute 100 follow (topspin) shots.',
    tier: 'silver',
    target: 100,
  },
  {
    id: 'stun_shots_75',
    title: 'Stop Shot Specialist',
    description: 'Successfully execute 75 stun (stop) shots.',
    tier: 'silver',
    target: 75,
  },
  {
    id: 'scratch_free_25',
    title: 'Controlled Chaos',
    description: 'Complete 25 matches without scratching the cue ball.',
    tier: 'silver',
    target: 25,
  },
  {
    id: 'beat_position_5',
    title: 'Position Punisher',
    description: 'Defeat 5 Position Player-style bots.',
    tier: 'silver',
    target: 5,
  },
  {
    id: 'beat_all_styles_10',
    title: 'Style Slayer',
    description: 'Defeat 10 bots of each style (Attacker, Safety, Position).',
    tier: 'silver',
    target: 30,
  },
  {
    id: 'win_on_final_ball_5',
    title: 'Clutch Finisher',
    description: 'Win 5 matches by potting the final game-winning ball.',
    tier: 'silver',
    target: 5,
  },
  {
    id: 'fast_win_10',
    title: 'Speed Demon',
    description: 'Win 10 matches in under 3 minutes each.',
    tier: 'silver',
    target: 10,
  },
  {
    id: 'long_session_2h',
    title: 'Marathon Player',
    description: 'Play for 2 hours in a single session.',
    tier: 'silver',
    target: 120, // minutes
  },
  {
    id: 'daily_wins_5',
    title: 'Daily Grinder',
    description: 'Win 5 matches in a single day.',
    tier: 'silver',
    target: 5,
  },

  // ============================================================================
  // GOLD (Late Mid-Game Dedication - Elite Skills)
  // ============================================================================
  {
    id: 'matches_played_300',
    title: 'Pool Veteran',
    description: 'Play 300 matches in any game mode.',
    tier: 'gold',
    target: 300,
  },
  {
    id: 'play_time_20h',
    title: 'Pool Addict',
    description: 'Spend 20 hours total playing the game.',
    tier: 'gold',
    target: 1200, // minutes
  },
  {
    id: 'corner_pots_500',
    title: 'Corner Conqueror',
    description: 'Pocket 500 balls into corner pockets.',
    tier: 'gold',
    target: 500,
  },
  {
    id: 'side_pots_300',
    title: 'Side Pocket Savant',
    description: 'Pocket 300 balls into side (middle) pockets.',
    tier: 'gold',
    target: 300,
  },
  {
    id: 'double_pots_50',
    title: 'Multi-Ball Master',
    description: 'Pocket 2 balls in a single shot 50 times.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'cannon_shots_100',
    title: 'Cannon King',
    description: 'Execute 100 cannon shots.',
    tier: 'gold',
    target: 100,
  },
  {
    id: 'draw_shots_500',
    title: 'Backspin Legend',
    description: 'Successfully execute 500 draw (backspin) shots.',
    tier: 'gold',
    target: 500,
  },
  {
    id: 'follow_shots_500',
    title: 'Topspin Legend',
    description: 'Successfully execute 500 follow (topspin) shots.',
    tier: 'gold',
    target: 500,
  },
  {
    id: 'scratch_free_75',
    title: 'Flawless Cue Control',
    description: 'Complete 75 matches without scratching the cue ball.',
    tier: 'gold',
    target: 75,
  },
  {
    id: 'win_tournament_no_loss',
    title: 'Undefeated Champion',
    description: 'Win a tournament without losing a single frame.',
    tier: 'gold',
    target: 1,
  },
  {
    id: 'win_all_tournaments',
    title: 'Circuit Conqueror',
    description: 'Win at least one victory in every tournament.',
    tier: 'gold',
    target: 1, // tracked as boolean
  },
  {
    id: 'eight_ball_final_10',
    title: 'Black Ball Hero',
    description: 'Win 10 8-Ball matches by potting the 8-ball as the final shot.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'nine_ball_combo_win_5',
    title: 'Combo Finisher',
    description: 'Win 5 9-Ball matches by potting the 9-ball via a combo shot.',
    tier: 'gold',
    target: 5,
  },
  {
    id: 'low_shot_win_10',
    title: 'Efficiency Expert',
    description: 'Win 10 matches in under 8 total shots.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'daily_wins_15',
    title: 'Unstoppable Day',
    description: 'Win 15 matches in a single day.',
    tier: 'gold',
    target: 15,
  },

  // ============================================================================
  // PLATINUM (End-Game Completionist - Ultimate Mastery)
  // ============================================================================
  {
    id: 'matches_played_1000',
    title: 'Pool Immortal',
    description: 'Play 1,000 matches in any game mode.',
    tier: 'platinum',
    target: 1000,
  },
  {
    id: 'play_time_100h',
    title: 'Lifetime Pool Player',
    description: 'Spend 100 hours total playing the game.',
    tier: 'platinum',
    target: 6000, // minutes
  },
  {
    id: 'corner_pots_2000',
    title: 'Corner God',
    description: 'Pocket 2,000 balls into corner pockets.',
    tier: 'platinum',
    target: 2000,
  },
  {
    id: 'side_pots_1000',
    title: 'Side Pocket Deity',
    description: 'Pocket 1,000 balls into side (middle) pockets.',
    tier: 'platinum',
    target: 1000,
  },
  {
    id: 'double_pots_200',
    title: 'Multiball Monarch',
    description: 'Pocket 2 balls in a single shot 200 times.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'cannon_shots_500',
    title: 'Cannon Emperor',
    description: 'Execute 500 cannon shots.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'draw_shots_2000',
    title: 'Backspin Deity',
    description: 'Successfully execute 2,000 draw (backspin) shots.',
    tier: 'platinum',
    target: 2000,
  },
  {
    id: 'follow_shots_2000',
    title: 'Topspin Deity',
    description: 'Successfully execute 2,000 follow (topspin) shots.',
    tier: 'platinum',
    target: 2000,
  },
  {
    id: 'stun_shots_500',
    title: 'Stop Shot Deity',
    description: 'Successfully execute 500 stun (stop) shots.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'scratch_free_250',
    title: 'Cue Ball Whisperer',
    description: 'Complete 250 matches without scratching the cue ball.',
    tier: 'platinum',
    target: 250,
  },
  {
    id: 'own_all_cues',
    title: 'Cue Collector Supreme',
    description: 'Own every single cue stick in the game.',
    tier: 'platinum',
    target: 1, // tracked as boolean
  },
  {
    id: 'own_all_tables',
    title: 'Table Hoarder',
    description: 'Own every single table skin in the game.',
    tier: 'platinum',
    target: 1, // tracked as boolean
  },
  {
    id: 'own_all_ball_sets',
    title: 'Ball Set Baron',
    description: 'Own every single ball set skin in the game.',
    tier: 'platinum',
    target: 1, // tracked as boolean
  },
  {
    id: 'beat_all_styles_50',
    title: 'Style Annihilator',
    description: 'Defeat 50 bots of each style (Attacker, Safety, Position).',
    tier: 'platinum',
    target: 150,
  },
  {
    id: 'win_tournament_no_loss_5',
    title: 'Dynasty Builder',
    description: 'Win 5 tournaments without losing a single frame.',
    tier: 'platinum',
    target: 5,
  },
  {
    id: 'eight_ball_final_50',
    title: 'Black Ball Legend',
    description: 'Win 50 8-Ball matches by potting the 8-ball as the final shot.',
    tier: 'platinum',
    target: 50,
  },
  {
    id: 'nine_ball_combo_win_25',
    title: 'Combo Finisher Supreme',
    description: 'Win 25 9-Ball matches by potting the 9-ball via a combo shot.',
    tier: 'platinum',
    target: 25,
  },
  {
    id: 'low_shot_win_50',
    title: 'Efficiency Master',
    description: 'Win 50 matches in under 8 total shots.',
    tier: 'platinum',
    target: 50,
  },
  {
    id: 'daily_wins_30',
    title: 'Godlike Day',
    description: 'Win 30 matches in a single day.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'win_with_every_cue',
    title: 'Cue Versatility',
    description: 'Win at least one match using every cue you own.',
    tier: 'platinum',
    target: 1, // tracked as all-owned-cues-used
  },
  // Add these to your RAW_ACHIEVEMENTS array:

  // ============================================================================
  // BRONZE (Still requires significant effort)
  // ============================================================================
  {
    id: 'accuracy_90_50',
    title: 'Sharpshooter Elite',
    description: 'Maintain 90%+ pot accuracy over 50 matches.',
    tier: 'bronze',
    target: 50,
  },
  {
    id: 'perfect_break_10',
    title: 'Break Specialist',
    description: 'Pot 4+ balls on the break shot 10 times.',
    tier: 'bronze',
    target: 10,
  },
  {
    id: 'triple_pot_5',
    title: 'Triple Threat',
    description: 'Pocket 3 balls in a single shot 5 times.',
    tier: 'bronze',
    target: 5,
  },

  // ============================================================================
  // SILVER (Very challenging)
  // ============================================================================
  {
    id: 'win_streak_50',
    title: 'Unstoppable',
    description: 'Win 50 matches in a row without losing.',
    tier: 'silver',
    target: 50,
  },
  {
    id: 'beat_legendary_100',
    title: 'Legendary Dominator',
    description: 'Defeat Legendary difficulty bots 100 times.',
    tier: 'silver',
    target: 100,
  },
  {
    id: 'perfect_game_25',
    title: 'Untouchable Elite',
    description: 'Win 25 matches where opponent pots zero balls.',
    tier: 'silver',
    target: 25,
  },
  {
    id: 'break_and_run_25',
    title: 'Break and Run Legend',
    description: 'Win 25 matches by potting all balls in one break.',
    tier: 'silver',
    target: 25,
  },
  {
    id: 'multi_cushion_bank_25',
    title: 'Multi-Cushion Master',
    description: 'Successfully pocket 25 multi-cushion bank shots (2+ rails).',
    tier: 'silver',
    target: 25,
  },
  {
    id: 'kiss_shot_100',
    title: 'Kiss Shot King',
    description: 'Successfully execute 100 kiss shots (balls touching).',
    tier: 'silver',
    target: 100,
  },
  {
    id: 'rail_first_250',
    title: 'Rail Rider',
    description: 'Execute 250 rail-first shots (cue ball hits rail before object ball).',
    tier: 'silver',
    target: 250,
  },
  {
    id: 'swerve_shot_50',
    title: 'Swerve Specialist',
    description: 'Successfully execute 50 extreme swerve shots.',
    tier: 'silver',
    target: 50,
  },
  {
    id: 'no_spin_wins_50',
    title: 'Pure Strike',
    description: 'Win 50 matches using only center-ball hits (no spin).',
    tier: 'silver',
    target: 50,
  },
  {
    id: 'side_pocket_only_25',
    title: 'Side Pocket Specialist',
    description: 'Win 25 matches potting only in side pockets.',
    tier: 'silver',
    target: 25,
  },
  {
    id: 'safety_battle_win_25',
    title: 'Safety Battle Champion',
    description: 'Win 25 matches where 60%+ of shots were safeties.',
    tier: 'silver',
    target: 25,
  },
  {
    id: 'lag_win_100',
    title: 'Lag Master',
    description: 'Win the lag (opening shot to determine break) 100 times in a row.',
    tier: 'silver',
    target: 100,
  },

  // ============================================================================
  // GOLD (Extremely difficult)
  // ============================================================================
  {
    id: 'accuracy_95_100',
    title: 'Divine Accuracy',
    description: 'Maintain 95%+ pot accuracy over 100 matches.',
    tier: 'gold',
    target: 100,
  },
  {
    id: 'perfect_break_50',
    title: 'Break God',
    description: 'Pot 4+ balls on the break shot 50 times.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'triple_pot_50',
    title: 'Triple Pot Titan',
    description: 'Pocket 3 balls in a single shot 50 times.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'quadruple_pot_10',
    title: 'Quadruple Threat',
    description: 'Pocket 4 balls in a single shot 10 times.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'win_tournament_no_loss_10',
    title: 'Tournament Dynasty',
    description: 'Win 10 tournaments without losing a single frame.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'all_tournaments_5x',
    title: 'Circuit Master',
    description: 'Win every tournament at least 5 times each.',
    tier: 'gold',
    target: 5, // per tournament
  },
  {
    id: 'three_cushion_25',
    title: 'Three-Cushion Virtuoso',
    description: 'Successfully execute 25 three-cushion shots (cue ball hits 3+ rails).',
    tier: 'gold',
    target: 25,
  },
  {
    id: 'double_kiss_25',
    title: 'Double Kiss Expert',
    description: 'Successfully execute 25 double kiss shots.',
    tier: 'gold',
    target: 25,
  },
  {
    id: 'throw_shot_100',
    title: 'Throw Master',
    description: 'Successfully use throw (deflection via spin) 100 times.',
    tier: 'gold',
    target: 100,
  },
  {
    id: 'frozen_ball_50',
    title: 'Frozen Ball Specialist',
    description: 'Successfully play 50 shots with frozen balls (touching object balls).',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'wire_shot_win_25',
    title: 'Wire Shot Winner',
    description: 'Win 25 matches where the winning shot was a wire shot (ball touching rail).',
    tier: 'gold',
    target: 25,
  },
  {
    id: 'clutch_comeback_25',
    title: 'Clutch Legend',
    description: 'Win 25 matches when trailing by 3+ balls with only 5 remaining.',
    tier: 'gold',
    target: 25,
  },
  {
    id: 'speed_win_50',
    title: 'Speed Demon Elite',
    description: 'Win 50 matches in under 2 minutes each.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'low_shot_win_25',
    title: 'Efficiency Master Elite',
    description: 'Win 25 matches in under 6 total shots.',
    tier: 'gold',
    target: 25,
  },
  {
    id: 'perfect_safety_50',
    title: 'Safety Perfection',
    description: 'Execute 50 consecutive safety shots that snooker opponent.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'break_and_run_50',
    title: 'Break and Run God',
    description: 'Win 50 matches by potting all balls in one break.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'final_ball_win_50',
    title: 'Final Ball Hero Elite',
    description: 'Win 50 matches by potting the final game-winning ball.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'eight_ball_final_25',
    title: 'Black Ball Legend Elite',
    description: 'Win 25 8-Ball matches by potting 8-ball as final shot.',
    tier: 'gold',
    target: 25,
  },
  {
    id: 'nine_ball_combo_10',
    title: 'Combo Finisher God',
    description: 'Win 10 9-Ball matches by potting 9-ball via combo.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'daily_wins_50',
    title: 'Godlike Day Elite',
    description: 'Win 50 matches in a single day.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'endurance_win_50',
    title: 'Iron Man',
    description: 'Win 50 matches in a single session without losing.',
    tier: 'gold',
    target: 50,
  },
  {
    id: 'consistency_80_500',
    title: 'Consistent Champion',
    description: 'Maintain 80%+ win rate over 500 matches.',
    tier: 'gold',
    target: 500,
  },
  {
    id: 'every_table_win',
    title: 'Table Versatility',
    description: 'Win at least one match on every table skin.',
    tier: 'gold',
    target: 1, // tracked as boolean
  },
  {
    id: 'every_ball_set_win',
    title: 'Ball Set Versatility',
    description: 'Win at least one match with every ball set.',
    tier: 'gold',
    target: 1, // tracked as boolean
  },

  // ============================================================================
  // PLATINUM (Nearly impossible - requires years of dedication)
  // ============================================================================
  {
    id: 'accuracy_99_200',
    title: 'Perfected Aim',
    description: 'Maintain 99%+ pot accuracy over 200 matches.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'perfect_break_200',
    title: 'Break Deity',
    description: 'Pot 4+ balls on the break shot 200 times.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'triple_pot_200',
    title: 'Triple Pot Deity',
    description: 'Pocket 3 balls in a single shot 200 times.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'quadruple_pot_100',
    title: 'Quadruple Deity',
    description: 'Pocket 4 balls in a single shot 100 times.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'quintuple_pot_10',
    title: 'Quintuple God',
    description: 'Pocket 5 balls in a single shot 10 times.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'win_streak_100',
    title: 'Unstoppable God',
    description: 'Win 100 matches in a row without losing.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'beat_legendary_500',
    title: 'Legendary God',
    description: 'Defeat Legendary difficulty bots 500 times.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'perfect_game_100',
    title: 'Ghost Player',
    description: 'Win 100 matches where opponent pots zero balls.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'break_and_run_100',
    title: 'Break and Run Deity',
    description: 'Win 100 matches by potting all balls in one break.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'multi_cushion_200',
    title: 'Multi-Cushion God',
    description: 'Successfully pocket 200 multi-cushion bank shots.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'three_cushion_100',
    title: 'Three-Cushion God',
    description: 'Successfully execute 100 three-cushion shots.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'kiss_shot_500',
    title: 'Kiss Shot God',
    description: 'Successfully execute 500 kiss shots.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'rail_first_1000',
    title: 'Rail God',
    description: 'Execute 1,000 rail-first shots.',
    tier: 'platinum',
    target: 1000,
  },
  {
    id: 'swerve_shot_500',
    title: 'Swerve God',
    description: 'Successfully execute 500 extreme swerve shots.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'no_spin_wins_500',
    title: 'Pure Strike God',
    description: 'Win 500 matches using only center-ball hits.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'side_pocket_only_200',
    title: 'Side Pocket God',
    description: 'Win 200 matches potting only in side pockets.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'safety_battle_200',
    title: 'Safety Battle God',
    description: 'Win 200 matches where 60%+ of shots were safeties.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'lag_win_500',
    title: 'Lag God',
    description: 'Win the lag 500 times in a row.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'win_tournament_no_loss_50',
    title: 'Tournament God',
    description: 'Win 50 tournaments without losing a single frame.',
    tier: 'platinum',
    target: 50,
  },
  {
    id: 'all_tournaments_20x',
    title: 'Circuit God',
    description: 'Win every tournament at least 20 times each.',
    tier: 'platinum',
    target: 20, // per tournament
  },
  {
    id: 'double_kiss_200',
    title: 'Double Kiss God',
    description: 'Successfully execute 200 double kiss shots.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'throw_shot_1000',
    title: 'Throw God',
    description: 'Successfully use throw 1,000 times.',
    tier: 'platinum',
    target: 1000,
  },
  {
    id: 'frozen_ball_500',
    title: 'Frozen Ball God',
    description: 'Successfully play 500 shots with frozen balls.',
    tier: 'platinum',
    target: 500,
  },
  {
    id: 'wire_shot_win_200',
    title: 'Wire Shot God',
    description: 'Win 200 matches where winning shot was a wire shot.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'clutch_comeback_100',
    title: 'Clutch God',
    description: 'Win 100 matches when trailing by 3+ balls with only 5 remaining.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'speed_win_200',
    title: 'Speed God',
    description: 'Win 200 matches in under 2 minutes each.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'low_shot_win_100',
    title: 'Efficiency God',
    description: 'Win 100 matches in under 6 total shots.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'perfect_safety_200',
    title: 'Safety God',
    description: 'Execute 200 consecutive safety shots that snooker opponent.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'final_ball_win_200',
    title: 'Final Ball God',
    description: 'Win 200 matches by potting the final game-winning ball.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'eight_ball_final_100',
    title: 'Black Ball God',
    description: 'Win 100 8-Ball matches by potting 8-ball as final shot.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'nine_ball_combo_50',
    title: 'Combo God',
    description: 'Win 50 9-Ball matches by potting 9-ball via combo.',
    tier: 'platinum',
    target: 50,
  },
  {
    id: 'daily_wins_100',
    title: 'Godlike Day God',
    description: 'Win 100 matches in a single day.',
    tier: 'platinum',
    target: 100,
  },
  {
    id: 'endurance_win_200',
    title: 'Iron Man God',
    description: 'Win 200 matches in a single session without losing.',
    tier: 'platinum',
    target: 200,
  },
  {
    id: 'consistency_90_1000',
    title: 'Consistent God',
    description: 'Maintain 90%+ win rate over 1,000 matches.',
    tier: 'platinum',
    target: 1000,
  },
  {
    id: 'wealth_1m',
    title: 'Millionaire',
    description: 'Accumulate 1,000,000 total coins earned throughout career.',
    tier: 'platinum',
    target: 1000000,
  },
  {
    id: 'play_time_500h',
    title: 'Lifetime Legend',
    description: 'Spend 500 hours total playing the game.',
    tier: 'platinum',
    target: 30000, // minutes
  },
  {
    id: 'matches_played_5000',
    title: 'Pool Eternal',
    description: 'Play 5,000 matches in any game mode.',
    tier: 'platinum',
    target: 5000,
  },
  {
    id: 'pots_20000',
    title: 'Infinite Pockets',
    description: 'Pocket 20,000 object balls across your career.',
    tier: 'platinum',
    target: 20000,
  },
  {
    id: 'wins_2000',
    title: 'Victory Eternal',
    description: 'Secure 2,000 match victories.',
    tier: 'platinum',
    target: 2000,
  },
];

export function getAchievementReward(tier: AchievementTier): number {
  return ECONOMY_CONFIG.achievements[tier];
}

export const ACHIEVEMENTS: AchievementDef[] = RAW_ACHIEVEMENTS.map((def) => {
  const out = { ...def } as AchievementDef;
  Object.defineProperty(out, 'rewardCoins', {
    enumerable: true,
    configurable: true,
    get: () => ECONOMY_CONFIG.achievements[def.tier],
  });
  return out;
});