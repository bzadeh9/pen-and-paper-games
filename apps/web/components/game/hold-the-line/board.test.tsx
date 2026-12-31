import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { GameBoard } from './board';

const audioContextMock = {
  createOscillator: () => ({
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    type: 'sine',
    frequency: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
  }),
  createGain: () => ({
    connect: vi.fn(),
    gain: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
  }),
  destination: {},
  currentTime: 0,
};

type WindowWithWebkitAudio = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
  };

const win = window as WindowWithWebkitAudio;
const originalAudioContext = window.AudioContext;
const originalWebkitAudioContext = win.webkitAudioContext;

describe('HoldTheLine GameBoard', () => {
  const defaultProps = {
    player1Color: 'powderBlush' as const,
    player2Color: 'periwinkle' as const,
    player1Name: 'Player 1',
    player2Name: 'Player 2',
  };

  beforeEach(() => {
    window.AudioContext = vi.fn(function () {
      return audioContextMock;
    }) as unknown as typeof AudioContext;
    win.webkitAudioContext = vi.fn(function () {
      return audioContextMock;
    }) as unknown as typeof AudioContext;
  });

  afterEach(() => {
    window.AudioContext = originalAudioContext;
    win.webkitAudioContext = originalWebkitAudioContext;
  });

  it('draws a line after choosing which end to connect from', () => {
    const { container } = render(<GameBoard {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Choose dot row 2 column 2' })
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Choose dot row 2 column 3' })
    );

    expect(container.querySelectorAll('path')).toHaveLength(1);

    fireEvent.click(
      screen.getByRole('button', { name: 'Choose dot row 1 column 2' })
    );

    expect(
      screen.getByRole('button', { name: 'Connect from row 2 column 2' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Connect from row 2 column 3' })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Connect from row 2 column 2' })
    );

    expect(container.querySelectorAll('path')).toHaveLength(2);
    expect(screen.getByText("Player 1's Turn")).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Connect from row 2 column 2' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Choose dot row 1 column 2' })
    ).not.toBeInTheDocument();
  });
});
