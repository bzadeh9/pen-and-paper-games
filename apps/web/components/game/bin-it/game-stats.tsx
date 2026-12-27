'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import type { CompletedRound, GameStats as GameStatsData } from '@/lib/games/bin-it/types';

interface GameStatsProps {
  stats: GameStatsData;
  roundHistory: CompletedRound[];
  player1Name: string;
  player2Name: string;
  onReset: () => void;
}

export function GameStats({
  stats,
  roundHistory,
  player1Name,
  player2Name,
  onReset,
}: GameStatsProps) {
  return (
    <div className="space-y-4">
      {/* Round-by-Round Scorecard */}
      {roundHistory.length > 0 && (
        <div className="rounded-lg border-2 border-foreground/20 bg-background p-4">
          <h2 className="mb-3 text-lg font-bold">Round History</h2>
          <div className="space-y-2 text-sm">
            {roundHistory.map((r) => (
              <div
                key={r.round}
                className="flex items-center justify-between rounded border border-foreground/15 px-3 py-2"
              >
                <span className="font-medium text-foreground/75">
                  Round {r.round}
                </span>
                <div className="flex items-center gap-3 font-mono font-bold">
                  <span
                    className={
                      r.roundWinner === 1
                        ? 'text-periwinkle underline'
                        : 'text-periwinkle/80'
                    }
                    title={`Bin: ${r.player1Board.bin}`}
                  >
                    {r.player1Score}
                  </span>
                  <span className="text-xs text-foreground/40">vs</span>
                  <span
                    className={
                      r.roundWinner === 2
                        ? 'text-powder-blush underline'
                        : 'text-powder-blush/80'
                    }
                    title={`Bin: ${r.player2Board.bin}`}
                  >
                    {r.player2Score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overall Statistics */}
      <div className="rounded-lg border-2 border-foreground/20 bg-background p-4">
        <h2 className="mb-4 text-xl font-bold">Statistics</h2>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-foreground/80">Games Played:</span>
            <span className="font-semibold">{stats.gamesPlayed}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium text-periwinkle">
              {player1Name} Wins:
            </span>
            <span className="font-semibold text-periwinkle">
              {stats.player1Wins}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium text-powder-blush">
              {player2Name} Wins:
            </span>
            <span className="font-semibold text-powder-blush">
              {stats.player2Wins}
            </span>
          </div>
          {stats.ties > 0 && (
            <div className="flex justify-between">
              <span className="text-foreground/80">Ties:</span>
              <span className="font-semibold">{stats.ties}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-foreground/15 pt-2">
            <span className="text-foreground/80">Best Round Number:</span>
            <span className="font-mono font-bold">
              {stats.highScore > 0 ? stats.highScore : '—'}
            </span>
          </div>
        </div>
        <Button
          onClick={onReset}
          variant="outline"
          className="mt-4 w-full"
          size="sm"
        >
          Reset Stats
        </Button>
      </div>
    </div>
  );
}
