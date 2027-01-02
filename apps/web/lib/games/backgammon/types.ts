export type Player = 1 | 2;

export type OpponentMode = 'human' | 'ai';

export type GamePhase = 'roll' | 'move' | 'ended';

export type WinType = 'normal' | 'gammon' | 'backgammon';

export type MoveOrigin = number | 'bar';
export type MoveDestination = number | 'off';

export interface BackgammonMove {
  from: MoveOrigin;
  to: MoveDestination;
  die: number;
  isHit: boolean;
}

export interface TurnSnapshot {
  points: number[];
  bar: { 1: number; 2: number };
  borneOff: { 1: number; 2: number };
  remainingDice: number[];
  lastMove: BackgammonMove | null;
}

export interface BackgammonState {
  /**
   * 24 points indexed 0..23.
   * Positive values = Player 1 checkers (moves 0 -> 23, home 18..23, bears off > 23).
   * Negative values = Player 2 checkers (moves 23 -> 0, home 0..5, bears off < 0).
   */
  points: number[];
  bar: { 1: number; 2: number };
  borneOff: { 1: number; 2: number };
  currentPlayer: Player;
  dice: number[];
  remainingDice: number[];
  phase: GamePhase;
  winner: Player | null;
  winType: WinType | null;
  lastMove: BackgammonMove | null;
  statusMessage: string | null;
  turnHistory: TurnSnapshot[];
}

export interface BackgammonStats {
  player1Wins: number;
  player2Wins: number;
  totalGames: number;
  gammons: number;
  backgammons: number;
}
