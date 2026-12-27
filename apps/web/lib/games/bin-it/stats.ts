import type { GameStats, Player } from './types';

const STORAGE_KEY = 'bin-it-stats';

const DEFAULT_STATS: GameStats = {
  player1Wins: 0,
  player2Wins: 0,
  ties: 0,
  gamesPlayed: 0,
  highScore: 0,
};

export function getGameStatistics(): GameStats {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_STATS };
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return { ...DEFAULT_STATS, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.error('Failed to load game statistics:', error);
  }

  return { ...DEFAULT_STATS };
}

export function recordGame(
  winner: Player | 'tie',
  bestRoundNumber = 0
): GameStats {
  const stats = getGameStatistics();

  stats.gamesPlayed += 1;
  if (winner === 1) {
    stats.player1Wins += 1;
  } else if (winner === 2) {
    stats.player2Wins += 1;
  } else {
    stats.ties += 1;
  }

  if (bestRoundNumber > stats.highScore) {
    stats.highScore = bestRoundNumber;
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch (error) {
      console.error('Failed to save game statistics:', error);
    }
  }

  return stats;
}

export function resetStatistics(): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Failed to reset statistics:', error);
    }
  }
}
