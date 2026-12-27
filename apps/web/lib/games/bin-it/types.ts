export type Player = 1 | 2;

export type DieType = 'd10' | 'd6';

export type SlotType = 'hundreds' | 'tens' | 'ones' | 'bin';

export type GameStatus = 'setup' | 'playing' | 'round-ended' | 'ended';

export type TurnPhase = 'rolling' | 'placing';

export interface PlayerBoard {
  hundreds: number | null;
  tens: number | null;
  ones: number | null;
  bin: number | null;
}

export interface CompletedRound {
  round: number;
  player1Board: PlayerBoard;
  player2Board: PlayerBoard;
  player1Score: number;
  player2Score: number;
  roundWinner: Player | 'tie';
}

export interface PlacementRecord {
  round: number;
  player: Player;
  slot: SlotType;
  value: number;
}

export interface GameConfig {
  dieType: DieType;
  totalRounds: number;
}

export interface GameState {
  status: GameStatus;
  config: GameConfig;
  currentRound: number;
  currentPlayer: Player;
  turnPhase: TurnPhase;
  currentRoll: number | null;
  boards: {
    1: PlayerBoard;
    2: PlayerBoard;
  };
  roundHistory: CompletedRound[];
  totalScores: {
    1: number;
    2: number;
  };
  winner: Player | 'tie' | null;
  endedEarly: boolean;
  lastPlacement: PlacementRecord | null;
}

export interface GameStats {
  player1Wins: number;
  player2Wins: number;
  ties: number;
  gamesPlayed: number;
  highScore: number;
}
