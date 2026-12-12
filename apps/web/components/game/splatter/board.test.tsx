import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { GameBoard } from './board';

describe('Splatter GameBoard', () => {
  const defaultProps = {
    player1Color: 'powderBlush' as const,
    player2Color: 'periwinkle' as const,
    player1Name: 'Player 1',
    player2Name: 'Player 2',
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderDeterministicAutoBoard(gridSize = 4) {
    // Returning 0.9999 keeps Fisher-Yates shuffle in row-major order:
    // Player 1 gets the first floor(N^2 / 2) cells; Player 2 gets the rest.
    vi.spyOn(Math, 'random').mockReturnValue(0.9999);
    const onGameEnd = vi.fn();
    const utils = render(
      <GameBoard
        {...defaultProps}
        gridSize={gridSize}
        setupMode="auto"
        onGameEnd={onGameEnd}
      />
    );
    return { ...utils, onGameEnd };
  }

  it('renders a responsive SVG grid with viewBox and no fixed dimensions', () => {
    renderDeterministicAutoBoard(10);

    const svg = screen.getByRole('grid', {
      name: 'Splatter 10 by 10 board',
    });
    expect(svg).toHaveAttribute('viewBox', '0 0 485 485');
    expect(svg).not.toHaveAttribute('width');
    expect(svg).not.toHaveAttribute('height');
  });

  it('starts in setup mode and disables splatter buttons until a dot is tapped', () => {
    renderDeterministicAutoBoard(4);

    const startButton = screen.getByRole('button', { name: 'Start Game' });
    fireEvent.click(startButton);

    expect(
      screen.getByText('Tap one of your dots to select it')
    ).toBeInTheDocument();

    const singleBtn = screen.getByRole('button', { name: /Single Splatter/i });
    const areaBtn = screen.getByRole('button', { name: /Area Splatter/i });

    expect(singleBtn).toBeDisabled();
    expect(areaBtn).toBeDisabled();
    expect(screen.queryByTestId('area-preview-frame')).not.toBeInTheDocument();
  });

  it('selects a dot on tap, previews the 3x3 area, and enables action buttons', () => {
    renderDeterministicAutoBoard(4);
    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    // In 4x4 deterministic auto mode, rows 1-2 belong to Player 1, rows 3-4 to Player 2
    const dot = screen.getByRole('button', {
      name: 'Select Player 1 dot at row 2 column 2',
    });
    fireEvent.click(dot);

    expect(
      screen.getByRole('button', {
        name: 'Select Player 1 dot at row 2 column 2, selected',
      })
    ).toHaveAttribute('aria-pressed', 'true');

    expect(screen.getByTestId('area-preview-frame')).toBeInTheDocument();
    expect(screen.getAllByTestId('area-preview-cell')).toHaveLength(9);
    expect(
      screen.getByText("Area removes 9 dots (6 yours, 3 opponent's)")
    ).toBeInTheDocument();

    const singleBtn = screen.getByRole('button', { name: /Single Splatter/i });
    const areaBtn = screen.getByRole('button', { name: /Area Splatter/i });
    expect(singleBtn).toBeEnabled();
    expect(areaBtn).toBeEnabled();
    expect(areaBtn).toHaveTextContent('3×3 (9 dots)');
  });

  it('supports switching selection, re-tapping to deselect, clear button, non-selectable tap, and Escape key', () => {
    renderDeterministicAutoBoard(4);
    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    const dotA = screen.getByRole('button', {
      name: 'Select Player 1 dot at row 1 column 1',
    });
    fireEvent.click(dotA);
    expect(screen.getByTestId('area-preview-frame')).toBeInTheDocument();
    expect(screen.getAllByTestId('area-preview-cell')).toHaveLength(4);

    // Switch directly to another dot of Player 1
    const dotB = screen.getByRole('button', {
      name: 'Select Player 1 dot at row 2 column 2',
    });
    fireEvent.click(dotB);
    expect(screen.getAllByTestId('area-preview-cell')).toHaveLength(9);

    // Re-tap selected dot to deselect
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Select Player 1 dot at row 2 column 2, selected',
      })
    );
    expect(screen.queryByTestId('area-preview-frame')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Single Splatter/i })
    ).toBeDisabled();

    // Clear selection button
    fireEvent.click(dotA);
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(screen.queryByTestId('area-preview-frame')).not.toBeInTheDocument();

    // Escape key clears selection
    fireEvent.click(dotA);
    expect(screen.getByTestId('area-preview-frame')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('area-preview-frame')).not.toBeInTheDocument();

    // Tapping an opponent cell (non-interactive hit target) clears selection
    fireEvent.click(dotA);
    expect(screen.getByTestId('area-preview-frame')).toBeInTheDocument();
    const grid = screen.getByRole('grid');
    const rects = grid.querySelectorAll('rect');
    // Last rect is row 4 col 4 (Player 2 dot, non-interactive for Player 1)
    fireEvent.click(rects[rects.length - 1]);
    expect(screen.queryByTestId('area-preview-frame')).not.toBeInTheDocument();
  });

  it('executes Single Splatter on confirmation, clears selection, and switches turns', () => {
    renderDeterministicAutoBoard(4);
    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Select Player 1 dot at row 1 column 1',
      })
    );
    fireEvent.click(screen.getByRole('button', { name: /Single Splatter/i }));

    expect(screen.queryByTestId('area-preview-frame')).not.toBeInTheDocument();
    expect(screen.getByText('Player 2')).toBeInTheDocument();
    expect(
      screen.getByText('Player 1: 7 dots | Player 2: 8 dots')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Single Splatter/i })
    ).toBeDisabled();
  });

  it('executes Area Splatter on confirmation, removes 3x3 dots, and switches turns', () => {
    renderDeterministicAutoBoard(4);
    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Select Player 1 dot at row 2 column 2',
      })
    );
    fireEvent.click(screen.getByRole('button', { name: /Area Splatter/i }));

    expect(screen.queryByTestId('area-preview-frame')).not.toBeInTheDocument();
    expect(screen.getByText('Player 2')).toBeInTheDocument();
    expect(
      screen.getByText('Player 1: 2 dots | Player 2: 5 dots')
    ).toBeInTheDocument();
  });

  it('prevents contextMenu default without executing an unconfirmed splatter', () => {
    renderDeterministicAutoBoard(4);
    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    const dot = screen.getByRole('button', {
      name: 'Select Player 1 dot at row 1 column 1',
    });
    const event = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
    });
    dot.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(screen.getByText('Player 1')).toBeInTheDocument();
    expect(
      screen.getByText('Player 1: 8 dots | Player 2: 8 dots')
    ).toBeInTheDocument();
  });

  it('warns when Area Splatter would eliminate all of the current player remaining dots', () => {
    // 3x3 deterministic auto: P1 has (0,0),(0,1),(0,2),(1,0) — all inside (0,1)'s 3x3 area!
    renderDeterministicAutoBoard(3);
    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Select Player 1 dot at row 1 column 2',
      })
    );

    expect(
      screen.getByText(
        'Warning: Area Splatter removes all of your remaining dots — you will lose!'
      )
    ).toBeInTheDocument();
  });

  it('supports manual setup placement, keyboard selection, and winning via Area Splatter', () => {
    const onGameEnd = vi.fn();
    render(
      <GameBoard
        {...defaultProps}
        gridSize={3}
        setupMode="manual"
        onGameEnd={onGameEnd}
      />
    );

    expect(
      screen.getByText('Tap an empty square to place your dot')
    ).toBeInTheDocument();

    // Place dots so P1 controls edges/center and P2 is grouped inside (1,2)'s 3x3 area
    const placements: Array<[number, number]> = [
      [3, 3], [1, 2],
      [3, 2], [1, 3],
      [3, 1], [2, 2],
      [2, 3], [2, 1],
      [1, 1],
    ];
    for (const [r, c] of placements) {
      fireEvent.click(
        screen.getByRole('button', {
          name: `Place dot at row ${r} column ${c}`,
        })
      );
    }

    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    // Keyboard select and toggle
    const firstMoveDot = screen.getByRole('button', {
      name: 'Select Player 1 dot at row 3 column 1',
    });
    fireEvent.focus(firstMoveDot);
    fireEvent.keyDown(firstMoveDot, { key: 'Enter' });
    expect(
      screen.getByRole('button', {
        name: 'Select Player 1 dot at row 3 column 1, selected',
      })
    ).toHaveAttribute('aria-pressed', 'true');

    fireEvent.keyDown(
      screen.getByRole('button', {
        name: 'Select Player 1 dot at row 3 column 1, selected',
      }),
      { key: ' ' }
    );
    expect(screen.queryByTestId('area-preview-frame')).not.toBeInTheDocument();

    // P1 removes (3,1), P2 removes (2,1)
    fireEvent.click(firstMoveDot);
    fireEvent.click(screen.getByRole('button', { name: /Single Splatter/i }));

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Select Player 2 dot at row 2 column 1',
      })
    );
    fireEvent.click(screen.getByRole('button', { name: /Single Splatter/i }));

    // P1 selects (2,3); Area Splatter clears P2's remaining (1,2),(1,3),(2,2) while leaving P1 at (1,1),(3,2),(3,3)
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Select Player 1 dot at row 2 column 3',
      })
    );
    expect(
      screen.getByText('Area Splatter clears all opponent dots — you win!')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Area Splatter/i }));

    expect(screen.getByText('Game Over!')).toBeInTheDocument();
    expect(screen.getByText('Player 1 Wins!')).toBeInTheDocument();
    expect(onGameEnd).toHaveBeenCalledWith(1);
  });
});
