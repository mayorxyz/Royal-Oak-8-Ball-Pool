import type { TableClothSkin } from '../../data/skins';
import type { PoolVariant } from '../types';

export type TournamentId =
  | 'rio_carnival'
  | 'amsterdam_night'
  | 'barcelona_palace'
  | 'tokyo_neon'
  | 'singapore_dragon'
  | 'monte_carlo_royale';

export type TournamentGameFormat = 'eightBall' | 'nineBall' | 'alternating';

export type BotStyle = 'attacker' | 'defender' | 'position';

export type TrophyMotif = 'rio' | 'amsterdam' | 'barcelona' | 'tokyo' | 'singapore' | 'monaco';

export interface TournamentTwistConfig {
  shotTimeLimitSec: number;
  guideMultiplier: number;
  hideCueBallPathGuide: boolean;
  guideDisabled: boolean;
  finalRaceTo: number;
  summaryLabel: string;
}

export interface TournamentThemeConfig {
  city: string;
  venueTagline: string;
  accentColor: string;
  arenaBackground: string;
  arenaFloorPatternColor: string;
  trophyName: string;
  trophySubtitle: string;
  trophyPalette: {
    primary: string;
    secondary: string;
    glow: string;
    motif: TrophyMotif;
  };
  tableSkin: TableClothSkin;
}

export interface TournamentDef {
  id: TournamentId;
  index: number; // 1..6
  name: string;
  playerCount: 4 | 8 | 16 | 32;
  entryFee: number;
  winnerPrize: number;
  gameFormat: TournamentGameFormat;
  twist: TournamentTwistConfig;
  theme: TournamentThemeConfig;
  /** Bot rating window (0..100) for opponents in this tournament */
  botRatingRange: { min: number; max: number };
}

export interface TournamentBotSeed {
  id: string;
  name: string;
  style: BotStyle;
  country: string;
  ratingOffset: number; // -4..+6 bias on tier rating
}

export interface BracketEntrant {
  id: string;
  name: string;
  isUser: boolean;
  seed: number;
  rating: number;
  style: BotStyle;
  country: string;
}

export interface BracketMatch {
  id: string;
  roundIndex: number;
  matchIndex: number;
  entrantA: BracketEntrant | null;
  entrantB: BracketEntrant | null;
  winnerId: string | null;
  scoreLabel?: string;
  gameType: PoolVariant;
  raceTo: number;
  isUserMatch: boolean;
  completed: boolean;
}

export interface TournamentBracketState {
  runId: string;
  tournamentId: TournamentId;
  createdAt: number;
  status: 'active' | 'eliminated' | 'champion';
  currentRoundIndex: number;
  totalRounds: number;
  entrants: BracketEntrant[];
  rounds: BracketMatch[][];
  feeCharged: boolean;
  prizePaid: boolean;
  inMatch: boolean;
  lastSummaryMessage?: string;
}

export interface TournamentTrophyRecord {
  id: string;
  tournamentId: TournamentId;
  tournamentName: string;
  city: string;
  trophyName: string;
  motif: TrophyMotif;
  earnedAt: number;
  winsCount: number;
  prizeWon: number;
}

export interface TournamentsProgressData {
  unlockedIds: TournamentId[];
  completedIds: TournamentId[];
  winsByTournamentId: Record<string, number>;
  trophies: TournamentTrophyRecord[];
  activeBracket: TournamentBracketState | null;
}
