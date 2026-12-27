import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BinItGame from './bin-it-game';
import { DIE_FACE_COLORS } from './animated-die';

describe('BinItGame', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('defines a unique colour for every side of the die (0 through 9)', () => {
    const faceColours = Object.values(DIE_FACE_COLORS).map((c) => c.bg);
    expect(faceColours).toHaveLength(10);
    expect(new Set(faceColours).size).toBe(10);
  });

  it('renders two white player tables with Hundreds, Tens, Ones, and a small Bin in Hundreds', () => {
    render(<BinItGame />);

    const p1Table = screen.getByTestId('player-1-table');
    const p2Table = screen.getByTestId('player-2-table');
    expect(p1Table.className).toContain('bg-white');
    expect(p2Table.className).toContain('bg-white');

    expect(screen.getByTestId('p1-slot-hundreds')).toBeInTheDocument();
    expect(screen.getByTestId('p1-slot-tens')).toBeInTheDocument();
    expect(screen.getByTestId('p1-slot-ones')).toBeInTheDocument();
    expect(screen.getByTestId('p1-slot-bin')).toBeInTheDocument();
  });

  it('completes a full 1-round game with rolling animation and strategic placement', async () => {
    // Switch Math.random to deterministic sequence for 8 rolls (P1 and P2 alternating)
    const rolls = [0.9, 0.4, 0.7, 0.3, 0.1, 0.0, 0.5, 0.2]; // digits: 9, 4, 7, 3, 1, 0, 5, 2
    let callIdx = 0;
    const randomSpy = vi
      .spyOn(Math, 'random')
      .mockImplementation(() => rolls[callIdx++ % rolls.length]);

    render(<BinItGame />);

    // Select 1 Round mode in Game Controls
    fireEvent.click(screen.getByRole('button', { name: '1 Round' }));

    const rollAndPlace = (slotTestId: string) => {
      fireEvent.click(screen.getByTestId('roll-button'));
      act(() => {
        vi.advanceTimersByTime(600);
      });
      fireEvent.click(screen.getByTestId(slotTestId));
      act(() => {
        vi.advanceTimersByTime(500);
      });
    };

    // P1 rolls 9 -> Hundreds, P2 rolls 4 -> Hundreds
    rollAndPlace('p1-slot-hundreds');
    rollAndPlace('p2-slot-hundreds');

    // P1 rolls 7 -> Tens, P2 rolls 3 -> Tens
    rollAndPlace('p1-slot-tens');
    rollAndPlace('p2-slot-tens');

    // P1 rolls 1 -> Bin, P2 rolls 0 -> Bin
    rollAndPlace('p1-slot-bin');
    rollAndPlace('p2-slot-bin');

    // P1 rolls 5 -> Ones (975), P2 rolls 2 -> Ones (432)
    rollAndPlace('p1-slot-ones');
    rollAndPlace('p2-slot-ones');

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText('Game Over!')).toBeInTheDocument();
    expect(screen.getByTestId('player-1-total-score')).toHaveTextContent('975');
    expect(screen.getByTestId('player-2-total-score')).toHaveTextContent('432');
    expect(screen.getByText(/Player 1 Wins!/i)).toBeInTheDocument();

    randomSpy.mockRestore();
  });
});
