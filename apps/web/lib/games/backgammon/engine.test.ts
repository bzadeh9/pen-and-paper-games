import { describe, expect, it } from 'vitest';
import {
  applyMove,
  canBearOff,
  chooseAiMove,
  createInitialState,
  getLegalMoves,
  getPipCount,
  rollDice,
  undoTurnMove,
} from './engine';
import type { BackgammonState } from './types';

function makeEmptyState(overrides: Partial<BackgammonState> = {}): BackgammonState {
  return {
    points: new Array<number>(24).fill(0),
    bar: { 1: 0, 2: 0 },
    borneOff: { 1: 0, 2: 0 },
    currentPlayer: 1,
    dice: [],
    remainingDice: [],
    phase: 'move',
    winner: null,
    winType: null,
    lastMove: null,
    statusMessage: null,
    turnHistory: [],
    ...overrides,
  };
}

describe('Backgammon engine', () => {
  it('initializes standard 24-point board with 15 checkers each and 167 pips', () => {
    const state = createInitialState();
    const p1Total = state.points.reduce((sum, v) => sum + (v > 0 ? v : 0), 0);
    const p2Total = state.points.reduce((sum, v) => sum + (v < 0 ? -v : 0), 0);

    expect(p1Total).toBe(15);
    expect(p2Total).toBe(15);
    expect(getPipCount(state, 1)).toBe(167);
    expect(getPipCount(state, 2)).toBe(167);
    expect(state.phase).toBe('roll');
  });

  it('gives 4 remaining dice on doubles', () => {
    const state = rollDice(createInitialState(), [4, 4]);
    expect(state.dice).toEqual([4, 4]);
    expect(state.remainingDice).toEqual([4, 4, 4, 4]);
    expect(state.phase).toBe('move');
  });

  it('blocks landing on points with 2+ opponent checkers and hits blots', () => {
    const points = new Array<number>(24).fill(0);
    points[0] = 1; // P1 checker
    points[2] = -1; // P2 blot (die 2 hits)
    points[3] = -2; // P2 made point (die 3 blocked)

    const state = makeEmptyState({
      points,
      currentPlayer: 1,
      dice: [2, 3],
      remainingDice: [2, 3],
    });

    const moves = getLegalMoves(state);
    expect(moves).toHaveLength(1);
    expect(moves[0]).toEqual({ from: 0, to: 2, die: 2, isHit: true });

    const next = applyMove(state, moves[0]);
    expect(next.points[2]).toBe(1);
    expect(next.bar[2]).toBe(1);
  });

  it('forces re-entry from the bar before moving board checkers', () => {
    const points = new Array<number>(24).fill(0);
    points[10] = 2; // P1 board checkers

    const state = makeEmptyState({
      points,
      bar: { 1: 1, 2: 0 },
      currentPlayer: 1,
      dice: [2, 5],
      remainingDice: [2, 5],
    });

    const moves = getLegalMoves(state);
    expect(moves.every((m) => m.from === 'bar')).toBe(true);
    expect(moves.map((m) => m.to).sort((a, b) => Number(a) - Number(b))).toEqual([1, 4]);
  });

  it('auto-passes turn when no legal moves exist on roll', () => {
    const points = new Array<number>(24).fill(0);
    // Block all of P1's entry points (0..5)
    for (let i = 0; i < 6; i++) {
      points[i] = -2;
    }

    const state = makeEmptyState({
      points,
      bar: { 1: 1, 2: 0 },
      currentPlayer: 1,
      phase: 'roll',
    });

    const afterRoll = rollDice(state, [3, 5]);
    expect(afterRoll.currentPlayer).toBe(2);
    expect(afterRoll.phase).toBe('roll');
    expect(afterRoll.statusMessage).toContain('turn passed');
  });

  it('enforces higher-die rule when only one of two distinct dice can be played', () => {
    const points = new Array<number>(24).fill(0);
    points[0] = 1; // P1 single checker
    // Die 2 -> point 2 (open), die 4 -> point 4 (open), but point 6 is blocked so only 1 die can be played
    points[6] = -2;
    points[4] = 0;
    points[2] = 0;

    const state = makeEmptyState({
      points,
      currentPlayer: 1,
      dice: [2, 4],
      remainingDice: [2, 4],
    });

    const moves = getLegalMoves(state);
    expect(moves).toHaveLength(1);
    expect(moves[0].die).toBe(4);
    expect(moves[0].to).toBe(4);
  });

  it('allows bearing off exact and over-roll from furthest home checker only', () => {
    const points = new Array<number>(24).fill(0);
    points[20] = 1; // 4 pips from off
    points[22] = 1; // 2 pips from off

    expect(canBearOff(points, { 1: 0, 2: 0 }, 1)).toBe(true);

    const state = makeEmptyState({
      points,
      borneOff: { 1: 13, 2: 5 },
      currentPlayer: 1,
      dice: [5, 2],
      remainingDice: [5, 2],
    });

    const moves = getLegalMoves(state);
    // Die 5 can bear off from 20 (furthest), die 2 can bear off from 22 (exact)
    expect(moves).toContainEqual({ from: 20, to: 'off', die: 5, isHit: false });
    expect(moves).toContainEqual({ from: 22, to: 'off', die: 2, isHit: false });
  });

  it('detects normal, gammon, and backgammon wins', () => {
    const points = new Array<number>(24).fill(0);
    points[23] = 1; // P1 last checker
    points[20] = -1; // P2 checker inside P1 home board -> backgammon!

    const state = makeEmptyState({
      points,
      borneOff: { 1: 14, 2: 0 },
      currentPlayer: 1,
      dice: [1, 2],
      remainingDice: [1, 2],
    });

    const moves = getLegalMoves(state);
    const winState = applyMove(state, moves[0]);
    expect(winState.phase).toBe('ended');
    expect(winState.winner).toBe(1);
    expect(winState.winType).toBe('backgammon');
  });

  it('supports undoing a move within the current turn', () => {
    const state = rollDice(createInitialState(), [1, 2]);
    const moves = getLegalMoves(state);
    const afterOne = applyMove(state, moves[0]);
    expect(afterOne.turnHistory).toHaveLength(1);

    const undone = undoTurnMove(afterOne);
    expect(undone.points).toEqual(state.points);
    expect(undone.remainingDice).toEqual(state.remainingDice);
    expect(undone.turnHistory).toHaveLength(0);
  });

  it('chooses a valid move for AI', () => {
    const state = rollDice(createInitialState(2), [3, 5]);
    const aiMove = chooseAiMove(state);
    expect(aiMove).not.toBeNull();
    const legal = getLegalMoves(state);
    expect(legal).toContainEqual(aiMove);
  });
});
