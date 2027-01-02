'use client';

import React from 'react';
import type { OpponentMode } from '@/lib/games/backgammon/types';

interface GameControlsProps {
  opponentMode: OpponentMode;
  onOpponentModeChange: (mode: OpponentMode) => void;
  player1Name: string;
  player2Name: string;
  onPlayer1NameChange: (name: string) => void;
  onPlayer2NameChange: (name: string) => void;
  canUndo: boolean;
  onUndo: () => void;
  onNewGame: () => void;
}

export function GameControls({
  opponentMode,
  onOpponentModeChange,
  player1Name,
  player2Name,
  onPlayer1NameChange,
  onPlayer2NameChange,
  canUndo,
  onUndo,
  onNewGame,
}: GameControlsProps) {
  return (
    <div className="rounded-xl border border-foreground/15 bg-foreground/[0.02] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 p-1 rounded-lg bg-foreground/5 border border-foreground/10">
          <button
            type="button"
            onClick={() => onOpponentModeChange('human')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              opponentMode === 'human'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            2 Players
          </button>
          <button
            type="button"
            onClick={() => onOpponentModeChange('ai')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              opponentMode === 'ai'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            vs AI
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-foreground/20 hover:bg-foreground/5 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Undo Move
          </button>
          <button
            type="button"
            onClick={onNewGame}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-foreground text-background hover:opacity-90 transition-opacity cursor-pointer"
          >
            New Game
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-xs">
          <span className="inline-block w-3 h-3 rounded-full bg-powder-blush border border-ink-black/30 shrink-0" />
          <input
            type="text"
            value={player1Name}
            onChange={(e) => onPlayer1NameChange(e.target.value)}
            aria-label="Player 1 name"
            className="w-full rounded-md border border-foreground/15 bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-powder-blush"
          />
        </label>
        <label className="flex items-center gap-2 text-xs">
          <span className="inline-block w-3 h-3 rounded-full bg-periwinkle border border-ink-black/30 shrink-0" />
          <input
            type="text"
            value={player2Name}
            onChange={(e) => onPlayer2NameChange(e.target.value)}
            disabled={opponentMode === 'ai'}
            aria-label="Player 2 name"
            className="w-full rounded-md border border-foreground/15 bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-periwinkle disabled:opacity-60"
          />
        </label>
      </div>
    </div>
  );
}
