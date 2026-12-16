import type { Rarity } from '../data/skins';
import type { BotTier } from '../economy/config';

export type ChampionshipGameType = 'eightBall' | 'nineBall';
export type ChampionshipPocketCallMode = 'none' | 'last_ball' | 'every_shot';

export type ChallengeType =
  | 'pocket_n_in_m'
  | 'ordered_pot'
  | 'bank_only'
  | 'target_pocket'
  | 'no_foul_clear'
  | 'trick_layout'
  | 'streak'
  | 'position_play'
  | 'spin_shot'
  | 'avoid_forbidden'
  | 'timed_rack';

export const MODES_CONFIG = {
  championships: {
    rarityOrder: {
      common: 0,
      rare: 1,
      epic: 2,
      legendary: 3,
    } as Record<Rarity, number>,

    names: [
      'Steel Ball Championship',
      'Bronze Open',
      'Silver Classic',
      'Gold Masters',
      'Platinum Circuit',
      'Obsidian Invitational',
      'Emerald Cup',
      'Crimson Crown',
      'Arctic Trophy',
      'Velvet Premier',
      'Sapphire Pro Series',
      'Diamond Classic',
      'Imperial Tour Open',
      'Shadow Slate Masters',
      'Royal Velvet Cup',
      'Amber Heritage Open',
      'Solaris Championship',
      'Monarch Masters',
      'Grand Final Championship',
      'Apex Legend Cup',
      'Titanium World Open',
      'Sovereign Billiards Classic',
      'Eclipse Invitational',
      'Celestial Pro Finals',
    ] as readonly string[],

    tableChampionshipNames: {} as Record<string, string>,

    defaultGameType: 'eightBall' as ChampionshipGameType,
    /** Optional per-table-id or 1-based index overrides, e.g. { table_arctic: 'nineBall' } */
    gameTypeOverrides: {} as Record<string, ChampionshipGameType>,

    /** Unlock threshold: n=1 -> 60, then 60 * 1.35^(n-1), rounded to nearest 5 */
    unlockStarsBase: 60,
    unlockStarsGrowth: 1.35,
    unlockStarsRoundTo: 5,

    /** Stars earned per win (loss gives 0) */
    stars: {
      winBase: 1,
      noFoulsBonus: 1,
      oppRemainingBallsBonus: 1,
      oppRemainingBallsThreshold: 3,
      maxStars: 3,
    },

    /** 2-way difficulty: base(n) = min(0.9, 0.10 + 0.07*(n-1)); d = min(0.98, base + 0.012*matchesPlayed) */
    difficulty: {
      baseMin: 0.1,
      baseStep: 0.07,
      baseCap: 0.9,
      perMatchStep: 0.012,
      maxDifficulty: 0.98,
    },

    /** Mapping difficulty d in [0..1] to AI behavior parameters */
    aiMapping: {
      aimErrorDeg: { min: 0.15, max: 4.0 },
      powerError: { min: 0.015, max: 0.22 },
      spinUse: { min: 0.05, max: 0.85 },
      safetyPlayChance: { min: 0.05, max: 0.82 },
      breakAndRunChance: { min: 0.04, max: 0.78 },
      thinkTimeMs: {
        minEasy: 1450,
        minPro: 700,
        maxEasy: 2350,
        maxPro: 1200,
      },
    },

    /** Guide length scaling by championship index (optional slight tightening while keeping readable) */
    guideScale: {
      start: 1.0,
      stepPerIndex: 0.02,
      min: 0.55,
    },

    shotTimeSec: 35,

    /** Progressive pocket calling across the 20 championships:
     * 1..6: Free pots (none)
     * 7..13: Call pocket on last ball only (8-ball / 9-ball)
     * 14..20: Pro rules — call pocket on every non-break shot
     */
    pocketCall: {
      lastBallStartIndex: 7,
      everyShotStartIndex: 14,
    },

    /** Cutoffs mapping difficulty d -> BotTier for economy matchReward() */
    economyTierCutoffs: {
      medium: 0.28,
      hard: 0.54,
      pro: 0.78,
    },

    /** Economy reward multiplier on top of matchReward() per championship index */
    rewardScale: {
      baseMultiplier: 1.0,
      perChampionshipStep: 0.08,
    },

    tierForDifficulty(d: number): BotTier {
      if (d >= this.economyTierCutoffs.pro) return 'pro';
      if (d >= this.economyTierCutoffs.hard) return 'hard';
      if (d >= this.economyTierCutoffs.medium) return 'medium';
      return 'easy';
    },
  },

  challenges: {
    unlockLevels: {
      pocket_n_in_m: 1,
      ordered_pot: 2,
      bank_only: 3,
      target_pocket: 4,
      no_foul_clear: 5,
      trick_layout: 6,
      streak: 8,
      position_play: 11,
      spin_shot: 14,
      avoid_forbidden: 18,
      timed_rack: 22,
    } as Record<ChallengeType, number>,

    typeOrder: [
      'pocket_n_in_m',
      'ordered_pot',
      'bank_only',
      'target_pocket',
      'no_foul_clear',
      'trick_layout',
      'streak',
      'position_play',
      'spin_shot',
      'avoid_forbidden',
      'timed_rack',
    ] as readonly ChallengeType[],

    labels: {
      pocket_n_in_m: 'Sharp Shooter',
      ordered_pot: 'Order Run',
      bank_only: 'Bank Mastery',
      target_pocket: 'Target Pocket',
      no_foul_clear: 'Clean Sweep',
      trick_layout: 'Trick Formation',
      streak: 'Hot Streak',
      position_play: 'Cue Control',
      spin_shot: 'English Spin',
      avoid_forbidden: 'Precision Dodge',
      timed_rack: 'Speed Rack',
    } as Record<ChallengeType, string>,

    scaling: {
      /** Pocket N in M */
      pocketN: {
        minBalls: 2,
        maxBalls: 6,
        levelDivisor: 7,
        extraShotMarginStart: 2,
        tightenAfterLevel: 24,
        minExtraShots: 1,
      },
      /** Ordered pot (sink balls 1 -> 2 -> ... in strict sequence) */
      orderedPot: {
        minBalls: 2,
        maxBalls: 6,
        levelDivisor: 8,
        extraShotMarginStart: 3,
        tightenAfterLevel: 22,
        minExtraShots: 1,
      },
      /** Bank only */
      bankOnly: {
        minBalls: 1,
        maxBalls: 3,
        levelDivisor: 16,
        extraShotMarginStart: 3,
        tightenAfterLevel: 30,
        minExtraShots: 1,
      },
      /** Target pocket (all targets must drop in one designated pocket) */
      targetPocket: {
        minBalls: 1,
        maxBalls: 4,
        levelDivisor: 11,
        extraShotMarginStart: 3,
        tightenAfterLevel: 26,
        minExtraShots: 1,
      },
      /** No foul clear */
      noFoulClear: {
        minBalls: 3,
        maxBalls: 6,
        levelDivisor: 9,
        extraShotMargin: 3,
      },
      /** Multi-ball trick layout (procedural geometric formation + hazards) */
      trickLayout: {
        minTargets: 2,
        maxTargets: 5,
        targetLevelDivisor: 10,
        minHazards: 1,
        maxHazards: 3,
        hazardLevelDivisor: 16,
        extraShotMarginStart: 3,
        tightenAfterLevel: 28,
        minExtraShots: 1,
      },
      /** Streak */
      streak: {
        minTarget: 2,
        maxTarget: 5,
        levelDivisor: 12,
        extraBufferBalls: 1,
      },
      /** Position play */
      positionPlay: {
        minBalls: 1,
        maxBalls: 3,
        levelDivisor: 18,
        extraShotMargin: 2,
        zoneRadiusStart: 78,
        zoneRadiusMin: 40,
        zoneRadiusStep: 1.1,
      },
      /** Spin shot */
      spinShot: {
        minBalls: 1,
        maxBalls: 3,
        levelDivisor: 18,
        extraShotMargin: 2,
        minSpinStart: 0.35,
        minSpinMax: 0.65,
        minSpinStep: 0.008,
      },
      /** Avoid forbidden */
      avoidForbidden: {
        minTargets: 2,
        maxTargets: 4,
        targetLevelDivisor: 14,
        minForbidden: 1,
        maxForbidden: 3,
        forbiddenLevelDivisor: 20,
        extraShotMargin: 2,
      },
      /** Timed rack */
      timedRack: {
        minBalls: 3,
        maxBalls: 6,
        levelDivisor: 10,
        baseSeconds: 50,
        secondsDecayPerLevel: 0.55,
        minSeconds: 20,
      },
    },

    shotClockPerShotSec: 35,

    validation: {
      tableMargin: 38,
      pocketClearance: 42,
      minBallGap: 14,
      cueMinDist: 75,
      zoneTableMargin: 24,
      maxGenAttempts: 48,
    },

    rewards: {
      baseCoins: 35,
      perLevelCoins: 6,
      levelCapForLinear: 120,
      roundTo: 5,
    },
  },
} as const;
