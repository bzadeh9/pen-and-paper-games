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

  it('automatically ends a 1-round game as soon as one player clinches the win', async () => {
    // P1 rolls 9, P2 rolls 4 -> P1 min 900 > P2 max 499
    const rolls = [0.9, 0.4];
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

    // P1 rolls 9 -> Hundreds, P2 rolls 4 -> Hundreds (auto-win!)
    rollAndPlace('p1-slot-hundreds');
    rollAndPlace('p2-slot-hundreds');

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText('Game Over!')).toBeInTheDocument();
    expect(
      screen.getByText(/no more rolls needed/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Player 1 Wins!/i)).toBeInTheDocument();

    randomSpy.mockRestore();
  });
});
