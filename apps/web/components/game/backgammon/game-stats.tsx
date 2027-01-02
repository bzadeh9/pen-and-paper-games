'use client';

import React from 'react';
import type { BackgammonStats } from '@/lib/games/backgammon/types';

interface GameStatsProps {
  stats: BackgammonStats;
  player1Name: string;
  player2Name: string;
  onReset: () => void;
}

export function GameStats({
  stats,
  player1Name,
  player2Name,
  onReset,
}: GameStatsProps) {
  return (
    <div className="rounded-xl border border-foreground/15 bg-foreground/[0.02] p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-foreground">Statistics</h2>
        {stats.totalGames > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs text-foreground/60 hover:text-foreground underline cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-powder-blush/15 p-2">
          <div className="text-lg font-bold text-foreground">
            {stats.player1Wins}
          </div>
          <div className="text-[11px] text-foreground/70 truncate">
            {player1Name}
          </div>
        </div>
        <div className="rounded-lg bg-periwinkle/15 p-2">
          <div className="text-lg font-bold text-foreground">
            {stats.player2Wins}
          </div>
          <div className="text-[11px] text-foreground/70 truncate">
            {player2Name}
          </div>
        </div>
        <div className="rounded-lg bg-foreground/5 p-2">
          <div className="text-lg font-bold text-foreground">
            {stats.totalGames}
          </div>
          <div className="text-[11px] text-foreground/70">Games</div>
        </div>
      </div>

      {(stats.gammons > 0 || stats.backgammons > 0) && (
        <div className="mt-2 flex items-center justify-center gap-4 text-xs text-foreground/70">
          <span>Gammons: {stats.gammons}</span>
          <span>Backgammons: {stats.backgammons}</span>
        </div>
      )}
    </div>
  );
}
