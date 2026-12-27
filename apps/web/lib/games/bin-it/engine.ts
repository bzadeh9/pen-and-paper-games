import type {
  CompletedRound,
  DieType,
  GameConfig,
  GameState,
  Player,
  PlayerBoard,
  SlotType,
} from './types';

export const ALL_SLOTS: SlotType[] = ['hundreds', 'tens', 'ones', 'bin'];

export function createEmptyBoard(): PlayerBoard {
  return {
    hundreds: null,
    tens: null,
    ones: null,
    bin: null,
  };
}

/**
 * Computes the 3-digit place-value number from a player's board.
 * Unfilled place-value columns contribute 0; the bin never contributes to the score.
 */
export function calculateBoardNumber(board: PlayerBoard): number {
  const hundreds = (board.hundreds ?? 0) * 100;
  const tens = (board.tens ?? 0) * 10;
  const ones = board.ones ?? 0;
  return hundreds + tens + ones;
}

export function isBoardComplete(board: PlayerBoard): boolean {
  return ALL_SLOTS.every((slot) => board[slot] !== null);
}

export function getAvailableSlots(board: PlayerBoard): SlotType[] {
  return ALL_SLOTS.filter((slot) => board[slot] === null);
}

export function getDieBounds(dieType: DieType): { min: number; max: number } {
  return dieType === 'd6' ? { min: 1, max: 6 } : { min: 0, max: 9 };
}

/**
 * Computes the minimum and maximum possible 3-digit score a player's board
 * can reach once all remaining empty slots are filled.
 */
export function getBoardScoreRange(
  board: PlayerBoard,
  dieType: DieType
): { min: number; max: number } {
  const { min, max } = getDieBounds(dieType);
  return {
    min:
      (board.hundreds ?? min) * 100 +
      (board.tens ?? min) * 10 +
      (board.ones ?? min),
    max:
      (board.hundreds ?? max) * 100 +
      (board.tens ?? max) * 10 +
      (board.ones ?? max),
  };
}

export function rollValueForDie(
  dieType: DieType,
  rng: () => number = Math.random
): number {
  if (dieType === 'd6') {
    return Math.floor(rng() * 6) + 1; // 1..6
  }
  return Math.floor(rng() * 10); // 0..9
}

export class BinItEngine {
  private state: GameState;
  private rng: () => number;

  constructor(
    config: Partial<GameConfig> = {},
    rng: () => number = Math.random
  ) {
    this.rng = rng;
    const resolvedConfig: GameConfig = {
      dieType: config.dieType ?? 'd10',
      totalRounds: Math.max(1, config.totalRounds ?? 3),
    };
    this.state = this.createInitialState(resolvedConfig);
  }

  private createInitialState(config: GameConfig): GameState {
    return {
      status: 'setup',
      config: { ...config },
      currentRound: 1,
      currentPlayer: 1,
      turnPhase: 'rolling',
      currentRoll: null,
      boards: {
        1: createEmptyBoard(),
        2: createEmptyBoard(),
      },
      roundHistory: [],
      totalScores: {
        1: 0,
        2: 0,
      },
      winner: null,
      endedEarly: false,
      lastPlacement: null,
    };
  }

  getState(): GameState {
    return {
      ...this.state,
      config: { ...this.state.config },
      boards: {
        1: { ...this.state.boards[1] },
        2: { ...this.state.boards[2] },
      },
      roundHistory: this.state.roundHistory.map((r) => ({
        ...r,
        player1Board: { ...r.player1Board },
        player2Board: { ...r.player2Board },
      })),
      totalScores: { ...this.state.totalScores },
      lastPlacement: this.state.lastPlacement
        ? { ...this.state.lastPlacement }
        : null,
    };
  }

  setDieType(dieType: DieType): boolean {
    if (this.state.status !== 'setup' && this.state.status !== 'ended') {
      return false;
    }
    this.state.config.dieType = dieType;
    return true;
  }

  setTotalRounds(totalRounds: number): boolean {
    if (this.state.status !== 'setup' && this.state.status !== 'ended') {
      return false;
    }
    if (totalRounds < 1 || !Number.isInteger(totalRounds)) {
      return false;
    }
    this.state.config.totalRounds = totalRounds;
    return true;
  }

  startGame(): void {
    if (this.state.status === 'setup') {
      this.state.status = 'playing';
    }
  }

  /**
   * Rolls the active die for the current player.
   * Automatically starts the game if called from 'setup'.
   * Accepts an optional forcedValue for deterministic tests.
   */
  rollDie(forcedValue?: number): number | null {
    if (this.state.status === 'setup') {
      this.startGame();
    }
    if (this.state.status !== 'playing' || this.state.turnPhase !== 'rolling') {
      return null;
    }

    const value =
      typeof forcedValue === 'number'
        ? forcedValue
        : rollValueForDie(this.state.config.dieType, this.rng);

    const minVal = this.state.config.dieType === 'd6' ? 1 : 0;
    const maxVal = this.state.config.dieType === 'd6' ? 6 : 9;
    if (!Number.isInteger(value) || value < minVal || value > maxVal) {
      return null;
    }

    this.state.currentRoll = value;
    this.state.turnPhase = 'placing';
    return value;
  }

  /**
   * Places the current rolled value into an empty slot on the current player's board.
   */
  placeRoll(slot: SlotType): boolean {
    if (
      this.state.status !== 'playing' ||
      this.state.turnPhase !== 'placing' ||
      this.state.currentRoll === null
    ) {
      return false;
    }

    const player = this.state.currentPlayer;
    const board = this.state.boards[player];

    if (board[slot] !== null) {
      return false;
    }

    const value = this.state.currentRoll;
    board[slot] = value;
    this.state.lastPlacement = {
      round: this.state.currentRound,
      player,
      slot,
      value,
    };
    this.state.currentRoll = null;

    // Check if both players have filled all 4 slots for this round
    if (
      isBoardComplete(this.state.boards[1]) &&
      isBoardComplete(this.state.boards[2])
    ) {
      this.completeCurrentRound();
      return true;
    }

    // Automatically end the game when one player has mathematically clinched the win
    const clinchedWinner = this.getClinchedWinner();
    if (clinchedWinner !== null) {
      this.completeCurrentRound(clinchedWinner);
      return true;
    }

    // Alternate to the other player if they still have empty slots
    const otherPlayer: Player = player === 1 ? 2 : 1;
    if (!isBoardComplete(this.state.boards[otherPlayer])) {
      this.state.currentPlayer = otherPlayer;
    }
    this.state.turnPhase = 'rolling';
    return true;
  }

  /**
   * Returns 1 or 2 if that player's minimum guaranteed cumulative total
   * strictly exceeds the opponent's maximum possible cumulative total.
   */
  private getClinchedWinner(): Player | null {
    const dieType = this.state.config.dieType;
    const { min, max } = getDieBounds(dieType);
    const futureRounds = Math.max(
      0,
      this.state.config.totalRounds - this.state.currentRound
    );
    const minRoundScore = min * 111;
    const maxRoundScore = max * 111;

    const p1Range = getBoardScoreRange(this.state.boards[1], dieType);
    const p2Range = getBoardScoreRange(this.state.boards[2], dieType);

    const p1Min = this.state.totalScores[1] + p1Range.min + futureRounds * minRoundScore;
    const p1Max = this.state.totalScores[1] + p1Range.max + futureRounds * maxRoundScore;
    const p2Min = this.state.totalScores[2] + p2Range.min + futureRounds * minRoundScore;
    const p2Max = this.state.totalScores[2] + p2Range.max + futureRounds * maxRoundScore;

    if (p1Min > p2Max) return 1;
    if (p2Min > p1Max) return 2;
    return null;
  }

  private completeCurrentRound(forcedWinner?: Player): void {
    const p1Score = calculateBoardNumber(this.state.boards[1]);
    const p2Score = calculateBoardNumber(this.state.boards[2]);

    const roundWinner: Player | 'tie' =
      p1Score > p2Score ? 1 : p2Score > p1Score ? 2 : 'tie';

    const completed: CompletedRound = {
      round: this.state.currentRound,
      player1Board: { ...this.state.boards[1] },
      player2Board: { ...this.state.boards[2] },
      player1Score: p1Score,
      player2Score: p2Score,
      roundWinner,
    };

    this.state.roundHistory.push(completed);
    this.state.totalScores[1] += p1Score;
    this.state.totalScores[2] += p2Score;

    if (forcedWinner !== undefined) {
      this.state.status = 'ended';
      this.state.winner = forcedWinner;
      this.state.endedEarly = true;
      return;
    }

    if (this.state.currentRound >= this.state.config.totalRounds) {
      this.state.status = 'ended';
      const total1 = this.state.totalScores[1];
      const total2 = this.state.totalScores[2];
      this.state.winner =
        total1 > total2 ? 1 : total2 > total1 ? 2 : 'tie';
      this.state.endedEarly = false;
    } else {
      this.state.status = 'round-ended';
    }
  }

  /**
   * Advances from 'round-ended' to the next round.
   * Alternates the starting player each round for fairness (Round 1 -> P1, Round 2 -> P2, Round 3 -> P1).
   */
  nextRound(): boolean {
    if (this.state.status !== 'round-ended') {
      return false;
    }

    this.state.currentRound += 1;
    this.state.boards = {
      1: createEmptyBoard(),
      2: createEmptyBoard(),
    };
    this.state.currentPlayer = this.state.currentRound % 2 === 1 ? 1 : 2;
    this.state.turnPhase = 'rolling';
    this.state.currentRoll = null;
    this.state.status = 'playing';
    return true;
  }

  reset(): void {
    this.state = this.createInitialState(this.state.config);
  }
}
