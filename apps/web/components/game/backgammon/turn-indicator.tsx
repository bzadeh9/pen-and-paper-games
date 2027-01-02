'use client';

import React from 'react';
import type { BackgammonState } from '@/lib/games/backgammon/types';
import { getPipCount } from '@/lib/games/backgammon/engine';

interface TurnIndicatorProps {
  gameState: BackgammonState;
  player1Name: string;
  player2Name: string;
}

const WIN_TYPE_LABELS = {
  normal: 'Standard Win (1 pt)',
  gammon: 'Gammon! (2 pts)',
  backgammon: 'Backgammon! (3 pts)',
} as const;

export function TurnIndicator({
  gameState,
  player1Name,
  player2Name,
}: TurnIndicatorProps) {
  const p1Pips = getPipCount(gameState, 1);
  const p2Pips = getPipCount(gameState, 2);
  const currentName =
    gameState.currentPlayer === 1 ? player1Name : player2Name;

  if (gameState.phase === 'ended' && gameState.winner) {
    const winnerName = gameState.winner === 1 ? player1Name : player2Name;
    const isP1 = gameState.winner === 1;
    return (
      <div
        className={`rounded-xl border-2 p-4 text-center animate-fade-up ${
          isP1
            ? 'border-powder-blush bg-powder-blush/15'
            : 'border-periwinkle bg-periwinkle/15'
        }`}
      >
        <p className="text-lg font-bold text-foreground">
          {winnerName} Wins!
        </p>
        {gameState.winType && (
          <p className="text-sm text-foreground/75 mt-0.5">
            {WIN_TYPE_LABELS[gameState.winType]}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-foreground/15 bg-foreground/[0.03] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <span
          className={`inline-block w-4 h-4 rounded-full border-2 ${
            gameState.currentPlayer === 1
              ? 'bg-powder-blush border-ink-black/40'
              : 'bg-periwinkle border-ink-black/40'
          }`}
        />
        <div>
          <p className="text-sm font-semibold text-foreground">
            {currentName}&apos;s Turn
          </p>
          <p className="text-xs text-foreground/65">
            {gameState.phase === 'roll'
              ? 'Roll the dice to begin your turn'
              : gameState.bar[gameState.currentPlayer] > 0
                ? 'Re-enter your checker from the bar first'
                : 'Select a checker to move'}
          </p>
        </div>
      </div>

      {gameState.statusMessage && (
        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-apricot-cream/30 text-foreground">
          {gameState.statusMessage}
        </span>
      )}

      <div className="flex items-center gap-4 text-xs text-foreground/75">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-powder-blush border border-ink-black/30" />
          <span className="font-medium">{player1Name}:</span>
          <span className="font-mono">{p1Pips} pips</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-periwinkle border border-ink-black/30" />
          <span className="font-medium">{player2Name}:</span>
          <span className="font-mono">{p2Pips} pips</span>
        </div>
      </div>
    </div>
  );
}
