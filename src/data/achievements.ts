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
  {
    id: 'first_win',
    title: 'First Rack',
    description: 'Win your first pool match against a bot or tour opponent.',
    tier: 'bronze',
    target: 1,
  },
  {
    id: 'pots_25',
    title: 'Steady Hand',
    description: 'Pocket 25 object balls across any game modes.',
    tier: 'bronze',
    target: 25,
  },
  {
    id: 'collector',
    title: 'Cue Collector',
    description: 'Own at least 3 different cues in your collection.',
    tier: 'silver',
    target: 3,
  },
  {
    id: 'streak_4',
    title: 'Run the Table',
    description: 'Pocket 4 balls in a row in a single turn.',
    tier: 'silver',
    target: 4,
  },
  {
    id: 'world_1_clear',
    title: 'Hall Regular',
    description: 'Complete all 10 stages of World 1: Neighborhood Hall.',
    tier: 'silver',
    target: 10,
  },
  {
    id: 'nine_world_1_clear',
    title: 'Lakeside Opener',
    description: 'Complete all 10 stages of 9-Ball World 1: Lakeside Club.',
    tier: 'silver',
    target: 10,
  },
  {
    id: 'pots_100',
    title: 'Centurion',
    description: 'Pocket 100 object balls across any game modes.',
    tier: 'gold',
    target: 100,
  },
  {
    id: 'world_2_clear',
    title: 'Club Contender',
    description: 'Complete all 10 stages of World 2: Metropolitan Club.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'world_3_clear',
    title: 'Tour Champion',
    description: 'Complete all 10 stages of World 3: Championship Tour.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'world_4_clear',
    title: 'Parlor Ace',
    description: 'Complete all 10 stages of World 4: Copper Parlor.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'world_5_clear',
    title: 'Midnight Shark',
    description: 'Complete all 10 stages of World 5: Midnight Bar.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'world_6_clear',
    title: 'Cantina King',
    description: 'Complete all 10 stages of World 6: Desert Cantina.',
    tier: 'gold',
    target: 10,
  },
  {
    id: 'world_7_clear',
    title: 'Royal Courtier',
    description: 'Complete all 10 stages of World 7: Royal Ballroom.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'world_8_clear',
    title: 'Glacier Master',
    description: 'Complete all 10 stages of World 8: Glacier Lodge.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'world_9_clear',
    title: 'Ember Finalist',
    description: 'Complete all 10 stages of World 9: Ember Arena.',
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
    title: '9-Ball Master',
    description: 'Complete all 10 stages of 9-Ball World 10: Nine Ball Masters.',
    tier: 'platinum',
    target: 10,
  },
  {
    id: 'world_1_stars_30',
    title: 'Neighborhood Perfection',
    description: 'Earn all 30 stars in World 1: Neighborhood Hall.',
    tier: 'silver',
    target: 30,
  },
  {
    id: 'world_2_stars_30',
    title: 'Club Perfection',
    description: 'Earn all 30 stars in World 2: Metropolitan Club.',
    tier: 'gold',
    target: 30,
  },
  {
    id: 'world_3_stars_30',
    title: 'Tour Perfection',
    description: 'Earn all 30 stars in World 3: Championship Tour.',
    tier: 'gold',
    target: 30,
  },
  {
    id: 'world_4_stars_30',
    title: 'Copper Perfection',
    description: 'Earn all 30 stars in World 4: Copper Parlor.',
    tier: 'gold',
    target: 30,
  },
  {
    id: 'world_5_stars_30',
    title: 'Midnight Perfection',
    description: 'Earn all 30 stars in World 5: Midnight Bar.',
    tier: 'gold',
    target: 30,
  },
  {
    id: 'world_6_stars_30',
    title: 'Cantina Perfection',
    description: 'Earn all 30 stars in World 6: Desert Cantina.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'world_7_stars_30',
    title: 'Ballroom Perfection',
    description: 'Earn all 30 stars in World 7: Royal Ballroom.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'world_8_stars_30',
    title: 'Glacier Perfection',
    description: 'Earn all 30 stars in World 8: Glacier Lodge.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'world_9_stars_30',
    title: 'Ember Perfection',
    description: 'Earn all 30 stars in World 9: Ember Arena.',
    tier: 'platinum',
    target: 30,
  },
  {
    id: 'world_10_stars_30',
    title: 'Grand Perfection',
    description: 'Earn all 30 stars in World 10: Grand Championship.',
    tier: 'platinum',
    target: 30,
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
