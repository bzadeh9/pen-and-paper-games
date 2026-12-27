import { describe, expect, it } from 'vitest';
import {
  BinItEngine,
  calculateBoardNumber,
  createEmptyBoard,
  getAvailableSlots,
  isBoardComplete,
} from './engine';

describe('BinItEngine', () => {
  it('calculates 3-digit place-value numbers while ignoring the bin', () => {
    expect(
      calculateBoardNumber({
        hundreds: 9,
        tens: 4,
        ones: 2,
        bin: 7,
      })
    ).toBe(942);

    expect(
      calculateBoardNumber({
        hundreds: 0,
        tens: 5,
        ones: 0,
        bin: 9,
      })
    ).toBe(50);
  });

  it('tracks empty and available slots accurately', () => {
    const board = createEmptyBoard();
    expect(isBoardComplete(board)).toBe(false);
    expect(getAvailableSlots(board)).toEqual([
      'hundreds',
      'tens',
      'ones',
      'bin',
    ]);

    board.hundreds = 8;
    board.bin = 1;
    expect(getAvailableSlots(board)).toEqual(['tens', 'ones']);
  });

  it('alternates turns between Player 1 and Player 2 after each roll and placement', () => {
    const engine = new BinItEngine({ dieType: 'd10', totalRounds: 1 });

    // P1 rolls 8 -> places in hundreds
    expect(engine.getState().currentPlayer).toBe(1);
    expect(engine.rollDie(8)).toBe(8);
    expect(engine.getState().turnPhase).toBe('placing');
    expect(engine.placeRoll('hundreds')).toBe(true);

    // Turn passes to P2
    expect(engine.getState().currentPlayer).toBe(2);
    expect(engine.getState().turnPhase).toBe('rolling');

    // P2 rolls 1 -> places in bin
    expect(engine.rollDie(1)).toBe(1);
    expect(engine.placeRoll('bin')).toBe(true);

    // Back to P1
    expect(engine.getState().currentPlayer).toBe(1);
  });

  it('prevents overwriting a slot that has already been filled', () => {
    const engine = new BinItEngine({ dieType: 'd10', totalRounds: 1 });

    engine.rollDie(9);
    expect(engine.placeRoll('hundreds')).toBe(true);

    // P2 turn
    engine.rollDie(3);
    expect(engine.placeRoll('ones')).toBe(true);

    // P1 turn again — try placing into already-occupied hundreds
    engine.rollDie(7);
    expect(engine.placeRoll('hundreds')).toBe(false);
    expect(engine.getState().turnPhase).toBe('placing');
    expect(engine.placeRoll('tens')).toBe(true);
  });

  it('validates die bounds for d10 (0-9) and d6 (1-6)', () => {
    const d6Engine = new BinItEngine({ dieType: 'd6', totalRounds: 1 });
    expect(d6Engine.rollDie(0)).toBeNull();
    expect(d6Engine.rollDie(7)).toBeNull();
    expect(d6Engine.rollDie(6)).toBe(6);

    const d10Engine = new BinItEngine({ dieType: 'd10', totalRounds: 1 });
    expect(d10Engine.rollDie(0)).toBe(0);
    d10Engine.placeRoll('bin');
    expect(d10Engine.rollDie(10)).toBeNull();
    expect(d10Engine.rollDie(9)).toBe(9);
  });

  it('plays a multi-round game and determines the winner by cumulative total score', () => {
    const engine = new BinItEngine({ dieType: 'd10', totalRounds: 2 });

    // Round 1: P1 builds 852 (bin 1), P2 builds 743 (bin 0)
    const round1Moves: Array<[number, 'hundreds' | 'tens' | 'ones' | 'bin']> = [
      [8, 'hundreds'], // P1
      [7, 'hundreds'], // P2
      [5, 'tens'], // P1
      [4, 'tens'], // P2
      [1, 'bin'], // P1
      [0, 'bin'], // P2
      [2, 'ones'], // P1
      [3, 'ones'], // P2
    ];

    for (const [roll, slot] of round1Moves) {
      expect(engine.rollDie(roll)).toBe(roll);
      expect(engine.placeRoll(slot)).toBe(true);
    }

    const afterR1 = engine.getState();
    expect(afterR1.status).toBe('round-ended');
    expect(afterR1.totalScores[1]).toBe(852);
    expect(afterR1.totalScores[2]).toBe(743);
    expect(afterR1.roundHistory).toHaveLength(1);
    expect(afterR1.roundHistory[0].roundWinner).toBe(1);

    // Advance to Round 2 (P2 starts Round 2)
    expect(engine.nextRound()).toBe(true);
    expect(engine.getState().currentRound).toBe(2);
    expect(engine.getState().currentPlayer).toBe(2);

    // Round 2: P2 builds 861 (bin 2), P1 builds 750 (bin 0)
    // Cumulative: P1 = 852 + 750 = 1602, P2 = 743 + 861 = 1604 -> P2 wins on the final roll!
    const round2Moves: Array<[number, 'hundreds' | 'tens' | 'ones' | 'bin']> = [
      [8, 'hundreds'], // P2
      [7, 'hundreds'], // P1
      [6, 'tens'], // P2
      [5, 'tens'], // P1
      [2, 'bin'], // P2
      [0, 'bin'], // P1
      [1, 'ones'], // P2
      [0, 'ones'], // P1
    ];

    for (const [roll, slot] of round2Moves) {
      expect(engine.rollDie(roll)).toBe(roll);
      expect(engine.placeRoll(slot)).toBe(true);
    }

    const finalState = engine.getState();
    expect(finalState.status).toBe('ended');
    expect(finalState.totalScores[1]).toBe(1602);
    expect(finalState.totalScores[2]).toBe(1604);
    expect(finalState.winner).toBe(2);
    expect(finalState.endedEarly).toBe(false);
  });

  it('automatically ends the game early when one player clinches an unbeatable lead', () => {
    const engine = new BinItEngine({ dieType: 'd10', totalRounds: 1 });

    // P1 places 9 in hundreds (min 900)
    engine.rollDie(9);
    expect(engine.placeRoll('hundreds')).toBe(true);
    expect(engine.getState().status).toBe('playing');

    // P2 places 4 in hundreds (max 499) -> P1 has mathematically won!
    engine.rollDie(4);
    expect(engine.placeRoll('hundreds')).toBe(true);

    const state = engine.getState();
    expect(state.status).toBe('ended');
    expect(state.winner).toBe(1);
    expect(state.endedEarly).toBe(true);
  });
});
