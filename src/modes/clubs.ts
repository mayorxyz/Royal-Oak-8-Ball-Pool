import { getLocalDayKey } from '../economy/wallet';
import { PoolVariant } from '../modes/types';

export type ClubEmblemId = 'crown' | 'shield' | 'flame' | 'anchor' | 'diamond';

export interface ClubMember {
  id: string;
  name: string;
  role: 'Captain' | 'Officer' | 'Member';
  weeklyXp: number;
  wins: number;
  isPlayer?: boolean;
}

export interface ClubDef {
  id: string;
  name: string;
  tag: string;
  motto: string;
  emblem: ClubEmblemId;
  accentColor: string;
  preferredVariant: PoolVariant;
  tableSkinId: string;
  captainName: string;
  membersCount: number;
  baseMembersXp: number;
  roster: Omit<ClubMember, 'weeklyXp'>[];
  isCustom?: boolean;
}

export interface ClubChestTier {
  id: string;
  name: string;
  xpRequired: number;
  coins: number;
  spinTokens: number;
  boostPacks: number;
}

export interface ClubBountyDef {
  id: string;
  title: string;
  description: string;
  metric: 'wins' | 'balls' | 'matches' | 'streak';
  target: number;
  rewardCoins: number;
  rewardXp: number;
}

export interface ClubProgressState {
  joinedClubId: string | null;
  customClub: ClubDef | null;
  clubXp: number;
  weeklyXpKey: string;
  claimedChestIds: string[];
  dailyBountyDateKey: string;
  dailyStats: {
    wins: number;
    balls: number;
    matches: number;
    maxStreak: number;
  };
  claimedBountyIds: string[];
}

export const CLUB_CHEST_TIERS: ClubChestTier[] = [
  { id: 'bronze', name: 'Bronze Chest', xpRequired: 120, coins: 100, spinTokens: 0, boostPacks: 0 },
  { id: 'silver', name: 'Silver Chest', xpRequired: 300, coins: 200, spinTokens: 1, boostPacks: 0 },
  { id: 'gold', name: 'Gold Chest', xpRequired: 600, coins: 350, spinTokens: 1, boostPacks: 1 },
  { id: 'platinum', name: 'Platinum Chest', xpRequired: 1000, coins: 600, spinTokens: 2, boostPacks: 1 },
];

export const PRESET_CLUBS: ClubDef[] = [
  {
    id: 'club_royal_oak',
    name: 'Royal Oak Collective',
    tag: 'ROK',
    motto: 'Precision safety, clean runs, and Sunday finals.',
    emblem: 'crown',
    accentColor: '#F05A1A',
    preferredVariant: 'eightBall',
    tableSkinId: 'table_emerald',
    captainName: 'Marcus Vance',
    membersCount: 28,
    baseMembersXp: 460,
    roster: [
      { id: 'm1', name: 'Marcus Vance', role: 'Captain', wins: 42 },
      { id: 'm2', name: 'Clara Lin', role: 'Officer', wins: 31 },
      { id: 'm3', name: 'Devon Brooks', role: 'Member', wins: 24 },
      { id: 'm4', name: 'Nadia Patel', role: 'Member', wins: 19 },
    ],
  },
  {
    id: 'club_cobalt_arcade',
    name: 'Cobalt Cue Guild',
    tag: 'CCG',
    motto: 'Fast 9-ball rotations and relentless break control.',
    emblem: 'diamond',
    accentColor: '#2B4F7A',
    preferredVariant: 'nineBall',
    tableSkinId: 'nine_world_table_6',
    captainName: 'Soren Hale',
    membersCount: 24,
    baseMembersXp: 410,
    roster: [
      { id: 'm1', name: 'Soren Hale', role: 'Captain', wins: 39 },
      { id: 'm2', name: 'Tessa Reed', role: 'Officer', wins: 27 },
      { id: 'm3', name: 'Kofi Mensah', role: 'Member', wins: 21 },
      { id: 'm4', name: 'Eli Park', role: 'Member', wins: 16 },
    ],
  },
  {
    id: 'club_harbor_lounge',
    name: 'Harbor Break Society',
    tag: 'HBS',
    motto: 'Relaxed frames, banked shots, and coastal bragging rights.',
    emblem: 'anchor',
    accentColor: '#2F6F73',
    preferredVariant: 'eightBall',
    tableSkinId: 'world_table_3',
    captainName: 'Kai Morgan',
    membersCount: 19,
    baseMembersXp: 340,
    roster: [
      { id: 'm1', name: 'Kai Morgan', role: 'Captain', wins: 33 },
      { id: 'm2', name: 'Hana Sato', role: 'Officer', wins: 22 },
      { id: 'm3', name: 'Leo Silva', role: 'Member', wins: 18 },
      { id: 'm4', name: 'Rory Quinn', role: 'Member', wins: 14 },
    ],
  },
  {
    id: 'club_imperial_court',
    name: 'Imperial Masters Union',
    tag: 'IMU',
    motto: 'Call-pocket purists pushing for championship titles.',
    emblem: 'shield',
    accentColor: '#781423',
    preferredVariant: 'eightBall',
    tableSkinId: 'nine_world_table_8',
    captainName: 'Elena Kors',
    membersCount: 30,
    baseMembersXp: 520,
    roster: [
      { id: 'm1', name: 'Elena Kors', role: 'Captain', wins: 49 },
      { id: 'm2', name: 'Viktor Novak', role: 'Officer', wins: 36 },
      { id: 'm3', name: 'Amara Okafor', role: 'Member', wins: 28 },
      { id: 'm4', name: 'Owen Cross', role: 'Member', wins: 20 },
    ],
  },
  {
    id: 'club_ember_sharks',
    name: 'Ember Table Sharks',
    tag: 'ETS',
    motto: 'High-tempo combo shots and weekly chest grinds.',
    emblem: 'flame',
    accentColor: '#D9541E',
    preferredVariant: 'nineBall',
    tableSkinId: 'world_table_9',
    captainName: 'Dante Cruz',
    membersCount: 22,
    baseMembersXp: 380,
    roster: [
      { id: 'm1', name: 'Dante Cruz', role: 'Captain', wins: 35 },
      { id: 'm2', name: 'Mina Cho', role: 'Officer', wins: 26 },
      { id: 'm3', name: 'Samir Rao', role: 'Member', wins: 19 },
      { id: 'm4', name: 'Gabe Holt', role: 'Member', wins: 15 },
    ],
  },
];

export function getWeeklyClubKey(date: Date = new Date()): string {
  const start = new Date(date.getFullYear(), 0, 1);
  const dayNum = Math.floor((date.getTime() - start.getTime()) / 86_400_000) + 1;
  const week = Math.ceil((dayNum + start.getDay()) / 7);
  return `${date.getFullYear()}-W${week}`;
}

export function getDailyClubBounties(date: Date = new Date()): ClubBountyDef[] {
  const dayIdx = Math.floor(date.getTime() / 86_400_000) % 3;
  const winTarget = dayIdx === 0 ? 2 : dayIdx === 1 ? 3 : 2;
  const ballTarget = dayIdx === 0 ? 12 : dayIdx === 1 ? 16 : 20;
  return [
    {
      id: 'bounty_matches',
      title: 'Club Warmup',
      description: 'Complete 3 pool matches in any mode today',
      metric: 'matches',
      target: 3,
      rewardCoins: 80,
      rewardXp: 60,
    },
    {
      id: 'bounty_wins',
      title: 'Hall Victories',
      description: `Win ${winTarget} matches today for your club`,
      metric: 'wins',
      target: winTarget,
      rewardCoins: 140,
      rewardXp: 110,
    },
    {
      id: 'bounty_balls',
      title: 'Clean Potting',
      description: `Pocket ${ballTarget} object balls across matches today`,
      metric: 'balls',
      target: ballTarget,
      rewardCoins: 110,
      rewardXp: 85,
    },
  ];
}

export function getClubById(
  clubId: string | null,
  customClub: ClubDef | null
): ClubDef | null {
  if (!clubId) return null;
  if (customClub && customClub.id === clubId) return customClub;
  return PRESET_CLUBS.find((c) => c.id === clubId) ?? null;
}

export function buildClubRosterWithPlayer(
  club: ClubDef,
  playerXp: number,
  playerWins: number
): ClubMember[] {
  const basePerMember = Math.round(club.baseMembersXp / Math.max(1, club.roster.length));
  const members: ClubMember[] = club.roster.map((m, idx) => ({
    ...m,
    weeklyXp: Math.round(basePerMember * (1.35 - idx * 0.22)),
  }));
  members.push({
    id: 'player_you',
    name: 'You',
    role: club.isCustom ? 'Captain' : 'Member',
    weeklyXp: playerXp,
    wins: playerWins,
    isPlayer: true,
  });
  return members.sort((a, b) => b.weeklyXp - a.weeklyXp);
}

export function createInitialClubState(now: Date = new Date()): ClubProgressState {
  return {
    joinedClubId: null,
    customClub: null,
    clubXp: 0,
    weeklyXpKey: getWeeklyClubKey(now),
    claimedChestIds: [],
    dailyBountyDateKey: getLocalDayKey(now),
    dailyStats: {
      wins: 0,
      balls: 0,
      matches: 0,
      maxStreak: 0,
    },
    claimedBountyIds: [],
  };
}
