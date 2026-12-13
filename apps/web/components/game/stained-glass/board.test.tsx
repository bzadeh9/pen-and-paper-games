import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Board } from './board';
import { generateWindowLayout } from '@/lib/games/stained-glass/layout';
import type { GameState } from '@/lib/games/stained-glass/types';

function makeState(overrides: Partial<GameState>, sectionCount: number): GameState {
  return {
    sections: Array.from({ length: sectionCount }, (_, id) => ({
      id,
      owner: id === 0 ? 1 : id === 1 ? 2 : null,
      neighbors: [],
    })),
    currentPlayer: 1,
    status: 'playing',
    mode: 'reverse',
    winner: null,
    player1Score: 1,
    player2Score: 1,
    ...overrides,
  };
}

describe('Stained Glass Board', () => {
  const layout = generateWindowLayout(8);
  const sectionCount = layout.sections.length;

  it('shows the winner overlay with name and score when the game ends', () => {
    render(
      <Board
        gameState={makeState({ status: 'ended', winner: 2, player1Score: 3, player2Score: 4 }, sectionCount)}
        layout={layout}
        showPossibleMoves={false}
        onSectionClick={() => {}}
        player1Name="Alice"
        player2Name="Bob"
      />
    );

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Bob wins');
    expect(status.textContent).toContain('3–4');
  });

  it('does not show the winner overlay while the game is in progress', () => {
    render(
      <Board
        gameState={makeState({}, sectionCount)}
        layout={layout}
        showPossibleMoves={false}
        onSectionClick={() => {}}
      />
    );

    expect(screen.queryByRole('status')).toBeNull();
  });
});
