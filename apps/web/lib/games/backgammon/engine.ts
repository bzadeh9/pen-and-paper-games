import type {
  BackgammonMove,
  BackgammonState,
  MoveDestination,
  MoveOrigin,
  Player,
  WinType,
} from './types';

export const TOTAL_CHECKERS = 15;

export function getOpponent(player: Player): Player {
  return player === 1 ? 2 : 1;
}

export function getPlayerCount(pointValue: number, player: Player): number {
  return player === 1 ? Math.max(0, pointValue) : Math.max(0, -pointValue);
}

export function getOpponentCount(pointValue: number, player: Player): number {
  return getPlayerCount(pointValue, getOpponent(player));
}

export function createInitialPoints(): number[] {
  const points = new Array<number>(24).fill(0);
  // Player 1 (+): moves 0 -> 23, home 18..23
  points[0] = 2;
  points[11] = 5;
  points[16] = 3;
  points[18] = 5;
  // Player 2 (-): moves 23 -> 0, home 0..5
  points[23] = -2;
  points[12] = -5;
  points[7] = -3;
  points[5] = -5;
  return points;
}

export function createInitialState(startingPlayer: Player = 1): BackgammonState {
  return {
    points: createInitialPoints(),
    bar: { 1: 0, 2: 0 },
    borneOff: { 1: 0, 2: 0 },
    currentPlayer: startingPlayer,
    dice: [],
    remainingDice: [],
    phase: 'roll',
    winner: null,
    winType: null,
    lastMove: null,
    statusMessage: null,
    turnHistory: [],
  };
}

export function canBearOff(
  points: number[],
  bar: { 1: number; 2: number },
  player: Player
): boolean {
  if (bar[player] > 0) return false;
  if (player === 1) {
    for (let i = 0; i < 18; i++) {
      if (points[i] > 0) return false;
    }
    return true;
  } else {
    for (let i = 6; i < 24; i++) {
      if (points[i] < 0) return false;
    }
    return true;
  }
}

export function getPipCount(state: Pick<BackgammonState, 'points' | 'bar'>, player: Player): number {
  let pips = state.bar[player] * 25;
  for (let i = 0; i < 24; i++) {
    const count = getPlayerCount(state.points[i], player);
    if (count > 0) {
      const distance = player === 1 ? 24 - i : i + 1;
      pips += count * distance;
    }
  }
  return pips;
}

interface BoardSnapshot {
  points: number[];
  bar: { 1: number; 2: number };
  borneOff: { 1: number; 2: number };
}

function getSingleDieMoves(
  board: BoardSnapshot,
  player: Player,
  die: number
): BackgammonMove[] {
  const moves: BackgammonMove[] = [];
  const { points, bar } = board;

  // Must enter from the bar first if any checker is on the bar
  if (bar[player] > 0) {
    const target = player === 1 ? die - 1 : 24 - die;
    const oppCount = getOpponentCount(points[target], player);
    if (oppCount <= 1) {
      moves.push({
        from: 'bar',
        to: target,
        die,
        isHit: oppCount === 1,
      });
    }
    return moves;
  }

  const bearingOffAllowed = canBearOff(points, bar, player);

  for (let i = 0; i < 24; i++) {
    if (getPlayerCount(points[i], player) === 0) continue;

    const target = player === 1 ? i + die : i - die;

    if (target >= 0 && target <= 23) {
      const oppCount = getOpponentCount(points[target], player);
      if (oppCount <= 1) {
        moves.push({
          from: i,
          to: target,
          die,
          isHit: oppCount === 1,
        });
      }
    } else if (bearingOffAllowed) {
      const isExact = player === 1 ? target === 24 : target === -1;
      if (isExact) {
        moves.push({
          from: i,
          to: 'off',
          die,
          isHit: false,
        });
      } else {
        // Over-roll bear off is only legal from the furthest occupied point in home board
        let hasFurtherChecker = false;
        if (player === 1) {
          for (let j = 18; j < i; j++) {
            if (points[j] > 0) {
              hasFurtherChecker = true;
              break;
            }
          }
        } else {
          for (let j = i + 1; j <= 5; j++) {
            if (points[j] < 0) {
              hasFurtherChecker = true;
              break;
            }
          }
        }
        if (!hasFurtherChecker) {
          moves.push({
            from: i,
            to: 'off',
            die,
            isHit: false,
          });
        }
      }
    }
  }

  return moves;
}

function simulateMove(
  board: BoardSnapshot,
  player: Player,
  move: BackgammonMove
): BoardSnapshot {
  const points = [...board.points];
  const bar = { ...board.bar };
  const borneOff = { ...board.borneOff };
  const sign = player === 1 ? 1 : -1;
  const opponent = getOpponent(player);

  if (move.from === 'bar') {
    bar[player] -= 1;
  } else {
    points[move.from] -= sign;
  }

  if (move.to === 'off') {
    borneOff[player] += 1;
  } else {
    if (getOpponentCount(points[move.to], player) === 1) {
      points[move.to] = 0;
      bar[opponent] += 1;
    }
    points[move.to] += sign;
  }

  return { points, bar, borneOff };
}

function removeDie(remainingDice: number[], die: number): number[] {
  const idx = remainingDice.indexOf(die);
  if (idx === -1) return remainingDice;
  return [...remainingDice.slice(0, idx), ...remainingDice.slice(idx + 1)];
}

function maxDicePlayable(
  board: BoardSnapshot,
  player: Player,
  remainingDice: number[]
): number {
  if (remainingDice.length === 0 || board.borneOff[player] >= TOTAL_CHECKERS) {
    return 0;
  }

  const uniqueDice = Array.from(new Set(remainingDice));
  let best = 0;

  for (const die of uniqueDice) {
    const moves = getSingleDieMoves(board, player, die);
    if (moves.length === 0) continue;

    const nextRemaining = removeDie(remainingDice, die);
    if (nextRemaining.length === 0) {
      return 1;
    }

    for (const move of moves) {
      const nextBoard = simulateMove(board, player, move);
      const count = 1 + maxDicePlayable(nextBoard, player, nextRemaining);
      if (count > best) {
        best = count;
        if (best === remainingDice.length) {
          return best;
        }
      }
    }
  }

  return best;
}

/**
 * Returns all legal single-die moves from the current state, enforcing standard
 * Backgammon rules:
 * 1. Must use the maximum number of dice possible.
 * 2. If only one of two distinct dice can be used, must use the larger die.
 */
export function getLegalMoves(state: BackgammonState): BackgammonMove[] {
  if (state.phase !== 'move' || state.remainingDice.length === 0) {
    return [];
  }

  const board: BoardSnapshot = {
    points: state.points,
    bar: state.bar,
    borneOff: state.borneOff,
  };
  const uniqueDice = Array.from(new Set(state.remainingDice));
  const candidates: Array<{ move: BackgammonMove; maxPlayable: number }> = [];
  let globalMax = 0;

  for (const die of uniqueDice) {
    const moves = getSingleDieMoves(board, state.currentPlayer, die);
    const nextRemaining = removeDie(state.remainingDice, die);
    for (const move of moves) {
      const nextBoard = simulateMove(board, state.currentPlayer, move);
      const totalPlayable =
        1 + maxDicePlayable(nextBoard, state.currentPlayer, nextRemaining);
      if (totalPlayable > globalMax) {
        globalMax = totalPlayable;
      }
      candidates.push({ move, maxPlayable: totalPlayable });
    }
  }

  if (globalMax === 0) {
    return [];
  }

  let filtered = candidates
    .filter((c) => c.maxPlayable === globalMax)
    .map((c) => c.move);

  // If only 1 die can be played out of 2 distinct remaining dice, must play the higher die
  if (globalMax === 1 && uniqueDice.length > 1) {
    const maxDieAvailable = Math.max(...filtered.map((m) => m.die));
    filtered = filtered.filter((m) => m.die === maxDieAvailable);
  }

  return filtered;
}

export function getLegalOrigins(state: BackgammonState): MoveOrigin[] {
  const moves = getLegalMoves(state);
  const seen = new Set<string>();
  const origins: MoveOrigin[] = [];
  for (const move of moves) {
    const key = String(move.from);
    if (!seen.has(key)) {
      seen.add(key);
      origins.push(move.from);
    }
  }
  return origins;
}

export function getLegalMovesFrom(
  state: BackgammonState,
  from: MoveOrigin
): BackgammonMove[] {
  return getLegalMoves(state).filter((m) => m.from === from);
}

export function rollDice(
  state: BackgammonState,
  forcedDice?: [number, number]
): BackgammonState {
  if (state.phase !== 'roll') {
    return state;
  }

  const d1 = forcedDice ? forcedDice[0] : Math.floor(Math.random() * 6) + 1;
  const d2 = forcedDice ? forcedDice[1] : Math.floor(Math.random() * 6) + 1;
  const dice = [d1, d2];
  const remainingDice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];

  const nextState: BackgammonState = {
    ...state,
    dice,
    remainingDice,
    phase: 'move',
    statusMessage: null,
    turnHistory: [],
  };

  if (getLegalMoves(nextState).length === 0) {
    return {
      ...nextState,
      currentPlayer: getOpponent(state.currentPlayer),
      remainingDice: [],
      phase: 'roll',
      statusMessage: `No legal moves for roll ${d1}-${d2} — turn passed`,
    };
  }

  return nextState;
}

function determineWinType(board: BoardSnapshot, winner: Player): WinType {
  const loser = getOpponent(winner);
  if (board.borneOff[loser] > 0) {
    return 'normal';
  }
  if (board.bar[loser] > 0) {
    return 'backgammon';
  }
  // Check if loser has any checker in winner's home board
  const homeStart = winner === 1 ? 18 : 0;
  const homeEnd = winner === 1 ? 23 : 5;
  for (let i = homeStart; i <= homeEnd; i++) {
    if (getPlayerCount(board.points[i], loser) > 0) {
      return 'backgammon';
    }
  }
  return 'gammon';
}

export function applyMove(
  state: BackgammonState,
  move: BackgammonMove
): BackgammonState {
  if (state.phase !== 'move') {
    return state;
  }

  const legalMoves = getLegalMoves(state);
  const matched = legalMoves.find(
    (m) => m.from === move.from && m.to === move.to && m.die === move.die
  );
  if (!matched) {
    return state;
  }

  const snapshot = {
    points: [...state.points],
    bar: { ...state.bar },
    borneOff: { ...state.borneOff },
    remainingDice: [...state.remainingDice],
    lastMove: state.lastMove,
  };

  const nextBoard = simulateMove(
    { points: state.points, bar: state.bar, borneOff: state.borneOff },
    state.currentPlayer,
    matched
  );
  const nextRemaining = removeDie(state.remainingDice, matched.die);

  // Check for victory
  if (nextBoard.borneOff[state.currentPlayer] >= TOTAL_CHECKERS) {
    const winType = determineWinType(nextBoard, state.currentPlayer);
    return {
      ...state,
      ...nextBoard,
      remainingDice: [],
      phase: 'ended',
      winner: state.currentPlayer,
      winType,
      lastMove: matched,
      statusMessage: null,
      turnHistory: [],
    };
  }

  const intermediateState: BackgammonState = {
    ...state,
    ...nextBoard,
    remainingDice: nextRemaining,
    lastMove: matched,
    statusMessage: matched.isHit ? 'Checker hit!' : null,
    turnHistory: [...state.turnHistory, snapshot],
  };

  // End turn if no dice left or no more legal moves
  if (nextRemaining.length === 0 || getLegalMoves(intermediateState).length === 0) {
    const hadLeftoverDice = nextRemaining.length > 0;
    return {
      ...intermediateState,
      currentPlayer: getOpponent(state.currentPlayer),
      remainingDice: [],
      phase: 'roll',
      statusMessage: hadLeftoverDice
        ? 'No further legal moves — turn passed'
        : matched.isHit
          ? 'Checker hit!'
          : null,
      turnHistory: [],
    };
  }

  return intermediateState;
}

export function undoTurnMove(state: BackgammonState): BackgammonState {
  if (state.phase !== 'move' || state.turnHistory.length === 0) {
    return state;
  }
  const previous = state.turnHistory[state.turnHistory.length - 1];
  return {
    ...state,
    points: previous.points,
    bar: previous.bar,
    borneOff: previous.borneOff,
    remainingDice: previous.remainingDice,
    lastMove: previous.lastMove,
    statusMessage: null,
    turnHistory: state.turnHistory.slice(0, -1),
  };
}

/**
 * Heuristic board evaluation from `player`'s perspective (higher is better).
 */
function evaluateBoard(board: BoardSnapshot, player: Player): number {
  const opponent = getOpponent(player);
  let score = 0;

  // Strongly reward bearing off checkers
  score += board.borneOff[player] * 40;
  score -= board.borneOff[opponent] * 35;

  // Sending opponent to the bar is great; being on the bar is bad
  score += board.bar[opponent] * 28;
  score -= board.bar[player] * 32;

  // Pip race advantage
  const myPips = getPipCount(board, player);
  const oppPips = getPipCount(board, opponent);
  score += (oppPips - myPips) * 0.6;

  // Point structure: made points (2+ checkers) vs blots (1 checker)
  for (let i = 0; i < 24; i++) {
    const count = getPlayerCount(board.points[i], player);
    if (count === 0) continue;

    const isHome = player === 1 ? i >= 18 : i <= 5;
    if (count === 1) {
      // Exposed blot penalty (harsher in own home / midboard)
      score -= isHome ? 10 : 14;
    } else if (count >= 2) {
      // Made point bonus (especially strong in home board)
      score += isHome ? 12 : 6;
      // Slight penalty for over-stacking (> 4 checkers)
      if (count > 4) {
        score -= (count - 4) * 2;
      }
    }
  }

  return score;
}

/**
 * Picks a strong legal move for the AI by evaluating resulting board states.
 */
export function chooseAiMove(state: BackgammonState): BackgammonMove | null {
  const legalMoves = getLegalMoves(state);
  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) return legalMoves[0];

  const player = state.currentPlayer;
  let bestMove = legalMoves[0];
  let bestScore = -Infinity;

  for (const move of legalMoves) {
    const nextBoard = simulateMove(
      { points: state.points, bar: state.bar, borneOff: state.borneOff },
      player,
      move
    );
    let score = evaluateBoard(nextBoard, player);
    if (move.isHit) score += 8;
    if (move.to === 'off') score += 12;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}

export function formatOrigin(origin: MoveOrigin): string {
  return origin === 'bar' ? 'Bar' : `Point ${origin + 1}`;
}

export function formatDestination(dest: MoveDestination): string {
  return dest === 'off' ? 'Bear Off' : `Point ${dest + 1}`;
}
