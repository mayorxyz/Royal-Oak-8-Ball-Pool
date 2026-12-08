import { eightBallMode } from './eightBall';
import { nineBallMode } from './nineBall';
import { GameMode, PoolVariant, TourId } from './types';

export const GAME_MODES: Record<TourId, GameMode> = {
  eightBall: eightBallMode,
  nineBall: nineBallMode,
};

export const ALL_TOURS: GameMode[] = [eightBallMode, nineBallMode];

export function getGameMode(tourId: TourId): GameMode {
  return GAME_MODES[tourId] ?? eightBallMode;
}

export function getPoolMode(variant: PoolVariant): GameMode {
  return GAME_MODES[variant] ?? eightBallMode;
}
