'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import type {
  CompletedRound,
  GameStatus,
  Player,
  TurnPhase,
} from '@/lib/games/bin-it/types';

interface TurnIndicatorProps {
  currentPlayer: Player;
  currentRound: number;
  totalRounds: number;
  turnPhase: TurnPhase;
  currentRoll: number | null;
  gameStatus: GameStatus;
  winner: Player | 'tie' | null;
  endedEarly: boolean;
  player1Total: number;
  player2Total: number;
  latestRound: CompletedRound | null;
  player1Name: string;
  player2Name: string;
  onNextRound: () => void;
}

export function TurnIndicator({
  currentPlayer,
  currentRound,
  totalRounds,
  turnPhase,
  currentRoll,
  gameStatus,
  winner,
  endedEarly,
  player1Total,
  player2Total,
  latestRound,
  player1Name,
  player2Name,
  onNextRound,
}: TurnIndicatorProps) {
  if (gameStatus === 'ended') {
    return (
      <div className="animate-fade-up rounded-lg border-2 border-foreground/20 bg-background p-6 text-center">
        <h2 className="mb-3 text-2xl font-bold">Game Over!</h2>
        <div className="mx-auto mb-4 grid max-w-md grid-cols-2 gap-4">
          <div className="rounded-lg border border-periwinkle/40 bg-periwinkle/15 p-3">
            <div className="text-sm font-semibold text-periwinkle">
              {player1Name}
            </div>
            <div className="font-mono text-2xl font-extrabold">
              {player1Total}
            </div>
          </div>
          <div className="rounded-lg border border-powder-blush/40 bg-powder-blush/15 p-3">
            <div className="text-sm font-semibold text-powder-blush">
              {player2Name}
            </div>
            <div className="font-mono text-2xl font-extrabold">
              {player2Total}
            </div>
          </div>
        </div>
        <div className="text-xl font-bold">
          {winner === 'tie' ? (
            <span>It&apos;s a Tie! 🤝</span>
          ) : (
            <span
              className={
                winner === 1 ? 'text-periwinkle' : 'text-powder-blush'
              }
            >
              {winner === 1 ? player1Name : player2Name} Wins! 🎉
            </span>
          )}
        </div>
        {endedEarly && (
          <p className="mt-1.5 text-sm text-foreground/70">
            Unbeatable lead — no more rolls needed!
          </p>
        )}
      </div>
    );
  }

  if (gameStatus === 'round-ended' && latestRound) {
    return (
      <div className="animate-fade-up rounded-lg border-2 border-foreground/20 bg-background p-5 text-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-foreground/60">
          Round {latestRound.round} of {totalRounds} Complete
        </div>
        <h2 className="mt-1 text-xl font-bold">
          {latestRound.roundWinner === 'tie' ? (
            <span>Round Tied at {latestRound.player1Score}!</span>
          ) : (
            <span
              className={
                latestRound.roundWinner === 1
                  ? 'text-periwinkle'
                  : 'text-powder-blush'
              }
            >
              {latestRound.roundWinner === 1 ? player1Name : player2Name} takes
              Round {latestRound.round} ({latestRound.player1Score} vs{' '}
              {latestRound.player2Score})!
            </span>
          )}
        </h2>
        <p className="mt-1 text-sm text-foreground/70">
          Running Total: {player1Name} <strong>{player1Total}</strong> —{' '}
          {player2Name} <strong>{player2Total}</strong>
        </p>
        <div className="mt-4 flex justify-center">
          <Button onClick={onNextRound} variant="default">
            Start Round {currentRound + 1}
          </Button>
        </div>
      </div>
    );
  }

  const activeName = currentPlayer === 1 ? player1Name : player2Name;
  const activeColor =
    currentPlayer === 1 ? 'text-periwinkle' : 'text-powder-blush';

  return (
    <div className="rounded-lg border-2 border-foreground/20 bg-background p-4">
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <div className="text-xs font-semibold uppercase tracking-wider text-foreground/60">
          Round {currentRound} of {totalRounds}
        </div>
        <div className="text-center text-xl font-bold">
          <span className={activeColor}>{activeName}&apos;s Turn</span>
          <span className="ml-2 text-sm font-normal text-foreground/70">
            {turnPhase === 'rolling'
              ? '— Roll the die!'
              : `— Place ${currentRoll} in Hundreds, Tens, Ones, or Bin`}
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm font-semibold">
          <span className="text-periwinkle">
            {player1Name}: <span className="font-mono">{player1Total}</span>
          </span>
          <span className="text-foreground/30">|</span>
          <span className="text-powder-blush">
            {player2Name}: <span className="font-mono">{player2Total}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
