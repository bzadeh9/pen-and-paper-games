import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import BackgammonGame from './backgammon-game';

describe('BackgammonGame', () => {
  it('renders the title, board, and roll dice button', () => {
    render(<BackgammonGame />);
    expect(screen.getByRole('heading', { name: 'Backgammon' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeInTheDocument();
    expect(screen.getByText(/Player 1's Turn/i)).toBeInTheDocument();
    expect(screen.getAllByText('167 pips')).toHaveLength(2);
  });

  it('rolls dice and shows rolled dice faces', () => {
    render(<BackgammonGame />);
    fireEvent.click(screen.getByRole('button', { name: 'Roll Dice' }));
    expect(screen.getByLabelText('Rolled dice')).toBeInTheDocument();
  });

  it('switches to vs AI mode and resets the game', () => {
    render(<BackgammonGame />);
    fireEvent.click(screen.getByRole('button', { name: 'vs AI' }));
    expect(screen.getByRole('button', { name: 'Roll Dice' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('AI')).toBeDisabled();
  });
});
