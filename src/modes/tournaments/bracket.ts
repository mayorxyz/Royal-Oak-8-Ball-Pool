import type { PoolVariant } from '../types';
import { getRoundGameType, TOURNAMENT_BOT_ROSTER } from './data';
import type {
  BotStyle,
  BracketEntrant,
  BracketMatch,
  TournamentBracketState,
  TournamentDef,
} from './types';

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generates standard tournament bracket slot indices so seed 1 and seed 2
 * meet only in the Final, seeds 1-4 meet in Semis, etc.
 */
export function buildBracketSeedOrder(size: number): number[] {
  let seeds = [1, 2];
  while (seeds.length < size) {
    const nextSize = seeds.length * 2 + 1;
    const expanded: number[] = [];
    for (const s of seeds) {
      expanded.push(s, nextSize - s);
    }
    seeds = expanded;
  }
  return seeds;
}

export function resolveBotVsBotMatch(
  botA: BracketEntrant,
  botB: BracketEntrant,
  _gameType: PoolVariant,
  raceTo: number,
  rng: () => number = Math.random
): { winner: BracketEntrant; scoreLabel: string } {
  const styleBonus = (a: BotStyle, b: BotStyle): number => {
    if (a === 'position' && b === 'attacker') return 1.5;
    if (a === 'attacker' && b === 'defender') return 1.0;
    if (a === 'defender' && b === 'position') return 1.0;
    return 0;
  };

  const ratingDiff =
    botA.rating - botB.rating + styleBonus(botA.style, botB.style) - styleBonus(botB.style, botA.style);

  // Logistic favorability curve strongly preferring higher-rated bots
  const probA = 1 / (1 + Math.exp(-ratingDiff * 0.16));
  const aWins = rng() < probA;
  const winner = aWins ? botA : botB;

  if (raceTo > 1) {
    const loserScore = rng() < 0.45 ? 1 : 0;
    return {
      winner,
      scoreLabel: aWins ? `${raceTo}–${loserScore}` : `${loserScore}–${raceTo}`,
    };
  }

  return {
    winner,
    scoreLabel: aWins ? '1–0' : '0–1',
  };
}

export function createTournamentBracket(
  tournament: TournamentDef,
  rng: () => number = Math.random
): TournamentBracketState {
  const n = tournament.playerCount;
  const totalRounds = Math.round(Math.log2(n));
  const { min, max } = tournament.botRatingRange;

  const shuffledRoster = shuffleArray(TOURNAMENT_BOT_ROSTER, rng);
  const botCount = n - 1;

  // Build bots with staggered skill across the tournament's rating window
  const bots: BracketEntrant[] = [];
  for (let i = 0; i < botCount; i++) {
    const template = shuffledRoster[i % shuffledRoster.length];
    const progressFrac = botCount > 1 ? i / (botCount - 1) : 0.5;
    const baseRating = min + (max - min) * progressFrac;
    const rating = Math.round(
      Math.max(min - 2, Math.min(99, baseRating + template.ratingOffset * 0.55 + (rng() - 0.5) * 3))
    );
    bots.push({
      id: `${template.id}_${i}`,
      name: template.name,
      isUser: false,
      seed: 0,
      rating,
      style: template.style,
      country: template.country,
    });
  }

  // Sort bots strongest -> weakest so top seeds sit on opposite bracket halves
  bots.sort((a, b) => b.rating - a.rating);

  const userEntrant: BracketEntrant = {
    id: 'user',
    name: 'You',
    isUser: true,
    seed: 1,
    rating: Math.round((min + max) * 0.52),
    style: 'position',
    country: 'YOU',
  };

  // Place User at seed 1 spot (so seed #2-#4 sharks are spread across other brackets)
  const seededEntrants: BracketEntrant[] = [userEntrant, ...bots].map((e, idx) => ({
    ...e,
    seed: idx + 1,
  }));

  const seedOrder = buildBracketSeedOrder(n);
  const slotEntrants: BracketEntrant[] = seedOrder.map((seedNum) => seededEntrants[seedNum - 1]);

  const rounds: BracketMatch[][] = [];
  for (let r = 0; r < totalRounds; r++) {
    const matchCount = n / Math.pow(2, r + 1);
    const gameType = getRoundGameType(tournament, r);
    const raceTo = r === totalRounds - 1 ? tournament.twist.finalRaceTo : 1;
    const matches: BracketMatch[] = [];

    for (let m = 0; m < matchCount; m++) {
      const entrantA = r === 0 ? slotEntrants[m * 2] : null;
      const entrantB = r === 0 ? slotEntrants[m * 2 + 1] : null;
      const isUserMatch = Boolean(entrantA?.isUser || entrantB?.isUser);
      matches.push({
        id: `r${r}_m${m}`,
        roundIndex: r,
        matchIndex: m,
        entrantA,
        entrantB,
        winnerId: null,
        gameType,
        raceTo,
        isUserMatch,
        completed: false,
      });
    }
    rounds.push(matches);
  }

  return {
    runId: `tourn_${tournament.id}_${Date.now()}`,
    tournamentId: tournament.id,
    createdAt: Date.now(),
    status: 'active',
    currentRoundIndex: 0,
    totalRounds,
    entrants: seededEntrants,
    rounds,
    feeCharged: true,
    prizePaid: false,
    inMatch: false,
  };
}

function cloneRounds(rounds: BracketMatch[][]): BracketMatch[][] {
  return rounds.map((round) =>
    round.map((match) => ({
      ...match,
      entrantA: match.entrantA ? { ...match.entrantA } : null,
      entrantB: match.entrantB ? { ...match.entrantB } : null,
    }))
  );
}

function findEntrantInMatch(match: BracketMatch, id: string | null): BracketEntrant | null {
  if (!id) return null;
  if (match.entrantA?.id === id) return match.entrantA;
  if (match.entrantB?.id === id) return match.entrantB;
  return null;
}

function placeWinnerInNextRound(
  rounds: BracketMatch[][],
  roundIndex: number,
  matchIndex: number,
  winner: BracketEntrant
): void {
  const nextRound = rounds[roundIndex + 1];
  if (!nextRound) return;
  const targetIdx = Math.floor(matchIndex / 2);
  const nextMatch = nextRound[targetIdx];
  if (!nextMatch) return;
  if (matchIndex % 2 === 0) {
    nextMatch.entrantA = winner;
  } else {
    nextMatch.entrantB = winner;
  }
  nextMatch.isUserMatch = Boolean(nextMatch.entrantA?.isUser || nextMatch.entrantB?.isUser);
}

export function getUserCurrentMatch(bracket: TournamentBracketState): BracketMatch | null {
  if (bracket.status !== 'active') return null;
  const round = bracket.rounds[bracket.currentRoundIndex];
  if (!round) return null;
  return round.find((m) => m.isUserMatch && !m.completed) ?? null;
}

export function getUserCurrentOpponent(bracket: TournamentBracketState): BracketEntrant | null {
  const match = getUserCurrentMatch(bracket);
  if (!match) return null;
  if (match.entrantA?.isUser) return match.entrantB;
  if (match.entrantB?.isUser) return match.entrantA;
  return null;
}

export function advanceBracketAfterUserMatch(
  bracket: TournamentBracketState,
  _tournament: TournamentDef,
  userWon: boolean,
  userScoreLabel?: string,
  rng: () => number = Math.random
): TournamentBracketState {
  if (bracket.status !== 'active') return bracket;

  const rounds = cloneRounds(bracket.rounds);
  const r = bracket.currentRoundIndex;
  const currentRound = rounds[r];
  if (!currentRound) return bracket;

  // 1. Resolve user's current match and every bot-vs-bot match in round r
  for (const match of currentRound) {
    if (match.completed) continue;
    if (match.isUserMatch) {
      const opp = match.entrantA?.isUser ? match.entrantB : match.entrantA;
      const userEntrant = match.entrantA?.isUser ? match.entrantA : match.entrantB;
      const winner = userWon ? userEntrant : opp;
      match.completed = true;
      match.winnerId = winner?.id ?? null;
      match.scoreLabel =
        userScoreLabel ??
        (match.raceTo > 1
          ? userWon
            ? `${match.raceTo}–0`
            : `0–${match.raceTo}`
          : userWon
          ? '1–0'
          : '0–1');
      if (winner) {
        placeWinnerInNextRound(rounds, r, match.matchIndex, winner);
      }
    } else if (match.entrantA && match.entrantB) {
      const res = resolveBotVsBotMatch(
        match.entrantA,
        match.entrantB,
        match.gameType,
        match.raceTo,
        rng
      );
      match.completed = true;
      match.winnerId = res.winner.id;
      match.scoreLabel = res.scoreLabel;
      placeWinnerInNextRound(rounds, r, match.matchIndex, res.winner);
    }
  }

  // 2. If eliminated, simulate remaining rounds instantly so bracket tree finishes cleanly
  if (!userWon) {
    for (let rem = r + 1; rem < bracket.totalRounds; rem++) {
      const roundMatches = rounds[rem];
      for (const m of roundMatches) {
        if (!m.completed && m.entrantA && m.entrantB) {
          const res = resolveBotVsBotMatch(m.entrantA, m.entrantB, m.gameType, m.raceTo, rng);
          m.completed = true;
          m.winnerId = res.winner.id;
          m.scoreLabel = res.scoreLabel;
          placeWinnerInNextRound(rounds, rem, m.matchIndex, res.winner);
        }
      }
    }

    const userMatch = currentRound.find((m) => m.isUserMatch);
    const opp =
      userMatch && userMatch.winnerId ? findEntrantInMatch(userMatch, userMatch.winnerId) : null;

    return {
      ...bracket,
      status: 'eliminated',
      rounds,
      inMatch: false,
      lastSummaryMessage: opp
        ? `Eliminated by ${opp.name} in ${
            r === bracket.totalRounds - 1 ? 'the Final' : `Round ${r + 1}`
          }`
        : 'Eliminated from the tournament',
    };
  }

  // 3. Won Final -> Champion!
  if (r >= bracket.totalRounds - 1) {
    return {
      ...bracket,
      status: 'champion',
      rounds,
      inMatch: false,
      lastSummaryMessage: 'Tournament Champion!',
    };
  }

  // 4. Advance to next round
  const nextRoundIdx = r + 1;
  const nextUserMatch = rounds[nextRoundIdx].find((m) => m.isUserMatch);
  const nextOpp = nextUserMatch
    ? nextUserMatch.entrantA?.isUser
      ? nextUserMatch.entrantB
      : nextUserMatch.entrantA
    : null;

  return {
    ...bracket,
    status: 'active',
    currentRoundIndex: nextRoundIdx,
    rounds,
    inMatch: false,
    lastSummaryMessage: nextOpp
      ? `Advanced! Next opponent: ${nextOpp.name}`
      : 'Advanced to the next round',
  };
}
