import type { BackgammonStats, Player, WinType } from './types';

const STATS_KEY = 'backgammon-stats';

const DEFAULT_STATS: BackgammonStats = {
  player1Wins: 0,
  player2Wins: 0,
  totalGames: 0,
  gammons: 0,
  backgammons: 0,
};

export function getGameStatistics(): BackgammonStats {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_STATS };
  }
  try {
    const stored = localStorage.getItem(STATS_KEY);
    if (!stored) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(stored) as Partial<BackgammonStats>;
    return {
      player1Wins: parsed.player1Wins ?? 0,
      player2Wins: parsed.player2Wins ?? 0,
      totalGames: parsed.totalGames ?? 0,
      gammons: parsed.gammons ?? 0,
      backgammons: parsed.backgammons ?? 0,
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function recordGame(winner: Player, winType: WinType): BackgammonStats {
  const current = getGameStatistics();
  const updated: BackgammonStats = {
    player1Wins: current.player1Wins + (winner === 1 ? 1 : 0),
    player2Wins: current.player2Wins + (winner === 2 ? 1 : 0),
    totalGames: current.totalGames + 1,
    gammons: current.gammons + (winType === 'gammon' ? 1 : 0),
    backgammons: current.backgammons + (winType === 'backgammon' ? 1 : 0),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  }
  return updated;
}

export function resetStatistics(): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(STATS_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
