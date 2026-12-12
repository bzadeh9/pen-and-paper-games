import { describe, it, expect, beforeEach } from 'vitest';
import {
  SplatterEngine,
  MIN_GRID_SIZE,
  MAX_GRID_SIZE,
} from './engine';

describe('SplatterEngine', () => {
  describe('initialization and grid size clamping', () => {
    it('clamps grid size to MIN_GRID_SIZE and MAX_GRID_SIZE', () => {
      const small = new SplatterEngine(1, 'auto');
      const large = new SplatterEngine(20, 'auto');

      expect(small.getState().gridSize).toBe(MIN_GRID_SIZE);
      expect(large.getState().gridSize).toBe(MAX_GRID_SIZE);
    });

    it('auto-populates grid evenly and marks setupComplete', () => {
      const engine = new SplatterEngine(5, 'auto');
      const state = engine.getState();
      const counts = engine.getPlayerDotCounts();

      expect(state.status).toBe('setup');
      expect(state.setupComplete).toBe(true);
      expect(counts.player1).toBe(12);
      expect(counts.player2).toBe(13);
      expect(counts.player1 + counts.player2).toBe(25);
    });

    it('starts empty in manual mode until all cells are placed', () => {
      const engine = new SplatterEngine(3, 'manual');
      const state = engine.getState();

      expect(state.status).toBe('setup');
      expect(state.setupComplete).toBe(false);
      expect(engine.getPlayerDotCounts()).toEqual({ player1: 0, player2: 0 });
      expect(engine.startGame()).toBe(false);
    });
  });

  describe('manual setup', () => {
    let engine: SplatterEngine;

    beforeEach(() => {
      engine = new SplatterEngine(3, 'manual');
    });

    it('alternates players when placing dots and rejects occupied or invalid cells', () => {
      expect(engine.placeManualDot({ row: -1, col: 0 })).toBe(false);
      expect(engine.placeManualDot({ row: 0, col: 0 })).toBe(true);
      expect(engine.getState().grid[0][0]).toBe(1);
      expect(engine.getState().currentPlayer).toBe(2);

      // Occupied cell cannot be overwritten
      expect(engine.placeManualDot({ row: 0, col: 0 })).toBe(false);
      expect(engine.getState().currentPlayer).toBe(2);

      expect(engine.placeManualDot({ row: 0, col: 1 })).toBe(true);
      expect(engine.getState().grid[0][1]).toBe(2);
      expect(engine.getState().currentPlayer).toBe(1);
    });

    it('completes setup once full and starts game as Player 1', () => {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          expect(engine.placeManualDot({ row: r, col: c })).toBe(true);
        }
      }

      expect(engine.getState().setupComplete).toBe(true);
      expect(engine.placeManualDot({ row: 0, col: 0 })).toBe(false);
      expect(engine.startGame()).toBe(true);
      expect(engine.getState().status).toBe('playing');
      expect(engine.getState().currentPlayer).toBe(1);
      // Cannot start again once playing
      expect(engine.startGame()).toBe(false);
    });
  });

  describe('cell selection and area preview', () => {
    it('computes 9, 6, and 4 cells for interior, edge, and corner positions', () => {
      const engine = new SplatterEngine(5, 'auto');

      expect(engine.getAreaSplatterCells({ row: 2, col: 2 })).toHaveLength(9);
      expect(engine.getAreaSplatterCells({ row: 0, col: 2 })).toHaveLength(6);
      expect(engine.getAreaSplatterCells({ row: 0, col: 0 })).toHaveLength(4);
      expect(engine.getAreaSplatterCells({ row: 4, col: 4 })).toHaveLength(4);
    });

    it('only allows selecting current player dots during playing state', () => {
      const engine = new SplatterEngine(3, 'manual');
      // Place alternating dots on 3x3:
      // (0,0)=P1, (0,1)=P2, (0,2)=P1, (1,0)=P2, (1,1)=P1, (1,2)=P2, (2,0)=P1, (2,1)=P2, (2,2)=P1
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          engine.placeManualDot({ row: r, col: c });
        }
      }

      expect(engine.canSelectCell({ row: 0, col: 0 })).toBe(false);

      engine.startGame();
      expect(engine.canSelectCell({ row: 0, col: 0 })).toBe(true);
      expect(engine.canSelectCell({ row: 0, col: 1 })).toBe(false);
      expect(engine.canSelectCell({ row: 3, col: 0 })).toBe(false);
    });
  });

  describe('splatter moves and win conditions', () => {
    it('performs single splatter and switches turn', () => {
      const engine = new SplatterEngine(3, 'manual');
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          engine.placeManualDot({ row: r, col: c });
        }
      }
      engine.startGame();

      expect(engine.singleSplatter({ row: 0, col: 1 })).toBe(false); // P2's dot
      expect(engine.singleSplatter({ row: 0, col: 0 })).toBe(true); // P1's dot

      const state = engine.getState();
      expect(state.grid[0][0]).toBeNull();
      expect(state.currentPlayer).toBe(2);
      expect(engine.canSelectCell({ row: 0, col: 0 })).toBe(false);
    });

    it('performs area splatter removing both players dots in 3x3 zone', () => {
      const engine = new SplatterEngine(4, 'manual');
      // P1 gets rows 0 and 1, P2 gets rows 2 and 3 by alternating row 0/2 etc.
      const placements: Array<[number, number]> = [
        [0, 0], [2, 0],
        [0, 1], [2, 1],
        [0, 2], [2, 2],
        [0, 3], [2, 3],
        [1, 0], [3, 0],
        [1, 1], [3, 1],
        [1, 2], [3, 2],
        [1, 3], [3, 3],
      ];
      for (const [row, col] of placements) {
        engine.placeManualDot({ row, col });
      }
      engine.startGame();

      expect(engine.areaSplatter({ row: 1, col: 1 })).toBe(true);
      const state = engine.getState();
      // Rows 0..2, cols 0..2 cleared (6 P1 + 3 P2)
      expect(engine.getPlayerDotCounts()).toEqual({ player1: 2, player2: 5 });
      expect(state.grid[0][3]).toBe(1);
      expect(state.grid[2][2]).toBeNull();
      expect(state.currentPlayer).toBe(2);
    });

    it('awards victory when opponent has zero dots left', () => {
      const engine = new SplatterEngine(3, 'manual');
      // Place P2 only at (0,1), P1 everywhere else except P2 takes 4 turns:
      // Alternate order: P1=(2,2), P2=(0,1), P1=(0,0), P2=(0,2), P1=(1,0), P2=(1,1), P1=(1,2), P2=(2,0), P1=(2,1)
      // Better: test single splatter finishing opponent or area splatter finishing opponent's remaining dots
      const placements: Array<[number, number]> = [
        [2, 2], [0, 1],
        [2, 1], [0, 2],
        [2, 0], [1, 1],
        [1, 2], [1, 0],
        [0, 0],
      ];
      for (const [row, col] of placements) {
        engine.placeManualDot({ row, col });
      }
      engine.startGame();

      // P1 at (0,0) clears (0,0)=P1, (0,1)=P2, (1,0)=P2, (1,1)=P2, leaving P2 with (0,2)
      // Wait: if P1 clears (1,2), it hits (0,1)=P2, (0,2)=P2, (1,1)=P2! Still (1,0)=P2 remains.
      // Let's clear P2's dots across turns cleanly:
      expect(engine.singleSplatter({ row: 2, col: 0 })).toBe(true); // P1 removes (2,0)
      expect(engine.singleSplatter({ row: 1, col: 0 })).toBe(true); // P2 removes (1,0)
      // Now P2 only has (0,1), (0,2), (1,1) — all inside (1,2)'s area, while P1 still has (2,2), (2,1), (0,0)
      expect(engine.areaSplatter({ row: 1, col: 2 })).toBe(true);

      const state = engine.getState();
      expect(state.status).toBe('ended');
      expect(state.winner).toBe(1);
    });

    it('makes the initiator lose when both players lose their last dots simultaneously', () => {
      const engine = new SplatterEngine(3, 'manual');
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          engine.placeManualDot({ row: r, col: c });
        }
      }
      engine.startGame();

      // P1=(0,0),(0,2),(1,1),(2,0),(2,2) | P2=(0,1),(1,0),(1,2),(2,1)
      // Reduce board so both have dots only inside center (1,1)'s 3x3 area:
      // Actually (1,1)'s 3x3 area IS the entire 3x3 board!
      expect(engine.areaSplatter({ row: 1, col: 1 })).toBe(true);

      const state = engine.getState();
      expect(state.status).toBe('ended');
      // P1 initiated and eliminated both players' dots -> P1 loses, P2 wins
      expect(state.winner).toBe(2);
    });

    it('awards victory to opponent if current player eliminates only their own last dot', () => {
      const engine = new SplatterEngine(3, 'manual');
      // Place alternating, then have P1 remove all P1 dots on a corner while P2 remains
      const placements: Array<[number, number]> = [
        [0, 0], [2, 2],
        [0, 1], [2, 1],
        [1, 0], [2, 0],
        [1, 1], [1, 2],
        [0, 2],
      ];
      // Wait: P1=(0,0),(0,1),(1,0),(1,1),(0,2) | P2=(2,2),(2,1),(2,0),(1,2)
      for (const [row, col] of placements) {
        engine.placeManualDot({ row, col });
      }
      engine.startGame();

      // P1 removes (0,2) single, P2 removes (2,0) single
      expect(engine.singleSplatter({ row: 0, col: 2 })).toBe(true);
      expect(engine.singleSplatter({ row: 2, col: 0 })).toBe(true);
      // Remaining P1: (0,0),(0,1),(1,0),(1,1) — all inside (0,0)'s 2x2 corner area!
      // Remaining P2: (2,2),(2,1),(1,2) — all outside (0,0)'s area!
      expect(engine.areaSplatter({ row: 0, col: 0 })).toBe(true);

      const state = engine.getState();
      expect(state.status).toBe('ended');
      expect(state.winner).toBe(2);
    });

    it('resets back to setup state', () => {
      const autoEngine = new SplatterEngine(4, 'auto');
      autoEngine.startGame();
      autoEngine.singleSplatter({ row: 0, col: 0 });
      autoEngine.reset();

      const autoState = autoEngine.getState();
      expect(autoState.status).toBe('setup');
      expect(autoState.setupComplete).toBe(true);
      expect(autoState.currentPlayer).toBe(1);
      expect(autoState.winner).toBeNull();
      expect(autoEngine.getPlayerDotCounts()).toEqual({
        player1: 8,
        player2: 8,
      });

      const manualEngine = new SplatterEngine(3, 'manual');
      manualEngine.placeManualDot({ row: 0, col: 0 });
      manualEngine.reset();
      const manualState = manualEngine.getState();
      expect(manualState.status).toBe('setup');
      expect(manualState.setupComplete).toBe(false);
      expect(manualEngine.getPlayerDotCounts()).toEqual({
        player1: 0,
        player2: 0,
      });
    });
  });
});
