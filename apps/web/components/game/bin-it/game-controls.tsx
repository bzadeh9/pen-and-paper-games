'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import type { DieType, GameStatus } from '@/lib/games/bin-it/types';

interface GameControlsProps {
  dieType: DieType;
  onDieTypeChange: (dieType: DieType) => void;
  totalRounds: number;
  onTotalRoundsChange: (rounds: number) => void;
  onReset: () => void;
  gameStatus: GameStatus;
  player1Name: string;
  onPlayer1NameChange: (name: string) => void;
  player2Name: string;
  onPlayer2NameChange: (name: string) => void;
}

const ROUND_OPTIONS = [1, 3, 5];

export function GameControls({
  dieType,
  onDieTypeChange,
  totalRounds,
  onTotalRoundsChange,
  onReset,
  gameStatus,
  player1Name,
  onPlayer1NameChange,
  player2Name,
  onPlayer2NameChange,
}: GameControlsProps) {
  const isChangeable = gameStatus === 'setup' || gameStatus === 'ended';
  const isSetup = gameStatus === 'setup';

  return (
    <div className="space-y-4">
      {/* Die Type Selector */}
      <div className="rounded-lg border-2 border-foreground/20 bg-background p-4">
        <h3 className="mb-3 text-lg font-semibold">Dice Type</h3>
        <div className="space-y-2">
          <label
            htmlFor="die-d10"
            className="flex cursor-pointer items-center gap-2"
          >
            <input
              id="die-d10"
              type="radio"
              name="dieType"
              value="d10"
              checked={dieType === 'd10'}
              onChange={() => onDieTypeChange('d10')}
              disabled={!isChangeable}
              className="h-4 w-4"
            />
            <span
              className={`text-sm ${!isChangeable ? 'text-foreground/60' : ''}`}
            >
              <strong>10-Sided Die (0–9):</strong> Full place-value digits
            </span>
          </label>
          <label
            htmlFor="die-d6"
            className="flex cursor-pointer items-center gap-2"
          >
            <input
              id="die-d6"
              type="radio"
              name="dieType"
              value="d6"
              checked={dieType === 'd6'}
              onChange={() => onDieTypeChange('d6')}
              disabled={!isChangeable}
              className="h-4 w-4"
            />
            <span
              className={`text-sm ${!isChangeable ? 'text-foreground/60' : ''}`}
            >
              <strong>6-Sided Die (1–6):</strong> Classic colour cube
            </span>
          </label>
        </div>
        {!isChangeable && (
          <p className="mt-2 text-xs text-foreground/60">
            Dice type locked during game
          </p>
        )}
      </div>

      {/* Rounds Selector */}
      <div className="rounded-lg border-2 border-foreground/20 bg-background p-4">
        <h3 className="mb-3 text-lg font-semibold">Rounds</h3>
        <div className="grid grid-cols-3 gap-2">
          {ROUND_OPTIONS.map((option) => {
            const active = totalRounds === option;
            return (
              <button
                key={option}
                type="button"
                disabled={!isChangeable}
                onClick={() => onTotalRoundsChange(option)}
                className={`rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-foreground/20 bg-background text-foreground hover:bg-foreground/10'
                } ${!isChangeable ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
              >
                {option} {option === 1 ? 'Round' : 'Rounds'}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-foreground/60">
          Highest cumulative score across all rounds wins
        </p>
      </div>

      {/* Player Names */}
      <div className="rounded-lg border-2 border-foreground/20 bg-background p-4">
        <h3 className="mb-3 text-lg font-semibold">Players</h3>
        <div className="space-y-3">
          <div>
            <label
              htmlFor="player1-name"
              className="mb-1 block text-sm font-medium text-periwinkle"
            >
              Player 1
            </label>
            <input
              id="player1-name"
              type="text"
              value={player1Name}
              onChange={(e) => onPlayer1NameChange(e.target.value.slice(0, 20))}
              className="w-full rounded border border-foreground/20 bg-background px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="player2-name"
              className="mb-1 block text-sm font-medium text-powder-blush"
            >
              Player 2
            </label>
            <input
              id="player2-name"
              type="text"
              value={player2Name}
              onChange={(e) => onPlayer2NameChange(e.target.value.slice(0, 20))}
              className="w-full rounded border border-foreground/20 bg-background px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Start / Reset Button */}
      <Button onClick={onReset} className="w-full" variant="default">
        {isSetup
          ? 'Start Game'
          : gameStatus === 'ended'
            ? 'Play Again'
            : 'New Game'}
      </Button>
    </div>
  );
}
