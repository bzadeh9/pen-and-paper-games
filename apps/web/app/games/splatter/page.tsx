'use client';

import { GameIcon, gameColors } from '@/components/game-icon';
import React, { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { PlayerCustomization } from '@/components/game/splatter/player-customization';
import { GameStats } from '@/components/game/splatter/game-stats';
import { GridSizeSelector } from '@/components/game/splatter/grid-size-selector';
import { SetupModeSelector } from '@/components/game/splatter/setup-mode-selector';
import { PlayerColor } from '@/lib/games/splatter/types';
import { Player, SetupMode } from '@/lib/games/splatter/engine';
import {
  getGameStatistics,
  recordGame,
  resetStatistics,
} from '@/lib/games/splatter/stats';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible';
import { useMediaQuery } from '@/lib/hooks/use-media-query';

const GameBoard = dynamic(
  () =>
    import('@/components/game/splatter/board').then((mod) => mod.GameBoard),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-[360px] w-full max-w-[360px] animate-pulse rounded-lg border border-foreground/20 bg-foreground/5"
        aria-label="Loading game board"
      />
    ),
  }
);

export default function SplatterPage() {
  const [player1Color, setPlayer1Color] =
    useState<PlayerColor>('powderBlush');
  const [player2Color, setPlayer2Color] = useState<PlayerColor>('periwinkle');
  const [player1Name, setPlayer1Name] = useState('Player 1');
  const [player2Name, setPlayer2Name] = useState('Player 2');
  const [gridSize, setGridSize] = useState(5);
  const [setupMode, setSetupMode] = useState<SetupMode>('auto');
  const [gameStatus, setGameStatus] = useState<'setup' | 'playing' | 'ended'>(
    'setup'
  );
  const [stats, setStats] = useState(() => getGameStatistics());

  const isMobile = useMediaQuery('(max-width: 767px)');

  const handleGameEnd = useCallback((winner: Player | 'draw') => {
    const newStats = recordGame(winner);
    setStats(newStats);
  }, []);

  const handleResetStats = () => {
    if (confirm('Are you sure you want to reset all statistics?')) {
      resetStatistics();
      setStats(getGameStatistics());
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-4 text-center md:mb-8">
          <div className="mb-4 flex justify-center">
            <div className={`flex h-16 w-16 items-center justify-center rounded-full ${gameColors['splatter'].bg}`}>
              <GameIcon id="splatter" className={`h-8 w-8 ${gameColors['splatter'].text}`} />
            </div>
          </div>
          <h1 className="mb-2 text-4xl font-bold tracking-tight">Splatter</h1>
          <p className="text-lg text-foreground/60">
            Strategic elimination - be the last one standing!
          </p>
        </div>

        {/* Game rules */}
        <Collapsible
          key={`rules-${isMobile ? 'mobile' : 'desktop'}`}
          defaultOpen={!isMobile}
          className="mb-4 rounded-lg border border-foreground/20 bg-background md:mb-8"
        >
          <div className="px-6 pt-6 pb-3">
            <CollapsibleTrigger>
              <h2 className="text-xl font-semibold">How to Play</h2>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent>
            <div className="px-6 pb-6">
              <ul className="space-y-2 text-foreground/80">
                <li>
                  • Choose between <strong>Auto</strong> (random board setup) or{' '}
                  <strong>Manual</strong> (take turns placing dots) mode
                </li>
                <li>
                  • Once setup is complete, tap &quot;Start Game&quot; to begin
                </li>
                <li>
                  • On your turn, tap one of your colored dots to select it and
                  preview its 3×3 blast area
                </li>
                <li>
                  • Choose <strong>Single Splatter</strong> (removes only that
                  dot) or <strong>Area Splatter</strong> (removes the dot and
                  all 8 surrounding cells)
                </li>
                <li>
                  • Area Splatter removes all dots in the area, regardless of
                  color
                </li>
                <li>
                  • The player who still has dots remaining when their opponent
                  has none <strong>WINS</strong>
                </li>
                <li>
                  • If both players lose their last dot simultaneously, the
                  player who made the move loses
                </li>
              </ul>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Main game area */}
        <div className="grid gap-6 md:grid-cols-[1fr_2fr_1fr]">
          {/* Left pane: Settings (shown below board on mobile) */}
          <div className="order-2 flex flex-col gap-4 md:order-1">
            {/* Setup Mode Selector */}
            <Collapsible
              key={`setup-${isMobile ? 'mobile' : 'desktop'}`}
              defaultOpen={!isMobile}
              className="rounded-lg border border-foreground/20 bg-background"
            >
              <div className="px-4 pt-4 pb-2">
                <CollapsibleTrigger>
                  <h3 className="text-lg font-semibold">Setup</h3>
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent>
                <div className="px-4 pb-4">
                  <SetupModeSelector
                    setupMode={setupMode}
                    onSetupModeChange={setSetupMode}
                    disabled={gameStatus !== 'setup'}
                  />
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Grid Size Selector */}
            <Collapsible
              key={`grid-${isMobile ? 'mobile' : 'desktop'}`}
              defaultOpen={!isMobile}
              className="rounded-lg border border-foreground/20 bg-background"
            >
              <div className="px-4 pt-4 pb-2">
                <CollapsibleTrigger>
                  <h3 className="text-lg font-semibold">Grid Size</h3>
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent>
                <div className="px-4 pb-4">
                  <GridSizeSelector
                    gridSize={gridSize}
                    onGridSizeChange={setGridSize}
                    disabled={gameStatus !== 'setup'}
                  />
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Player 1 customization */}
            <Collapsible
              key={`p1-${isMobile ? 'mobile' : 'desktop'}`}
              defaultOpen={!isMobile}
              className="rounded-lg border border-foreground/20 bg-background"
            >
              <div className="px-4 pt-4 pb-2">
                <CollapsibleTrigger>
                  <h3 className="text-lg font-semibold">
                    {player1Name} Options
                  </h3>
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent>
                <div className="px-4 pb-4">
                  <PlayerCustomization
                    playerNumber={1}
                    selectedColor={player1Color}
                    onColorChange={setPlayer1Color}
                    otherPlayerColor={player2Color}
                    playerName={player1Name}
                    onNameChange={setPlayer1Name}
                  />
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Player 2 customization */}
            <Collapsible
              key={`p2-${isMobile ? 'mobile' : 'desktop'}`}
              defaultOpen={!isMobile}
              className="rounded-lg border border-foreground/20 bg-background"
            >
              <div className="px-4 pt-4 pb-2">
                <CollapsibleTrigger>
                  <h3 className="text-lg font-semibold">
                    {player2Name} Options
                  </h3>
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent>
                <div className="px-4 pb-4">
                  <PlayerCustomization
                    playerNumber={2}
                    selectedColor={player2Color}
                    onColorChange={setPlayer2Color}
                    otherPlayerColor={player1Color}
                    playerName={player2Name}
                    onNameChange={setPlayer2Name}
                  />
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* Center: Game board (shown first on mobile) */}
          <div className="order-1 flex w-full items-start justify-center md:order-2">
            <GameBoard
              key={`${gridSize}-${setupMode}`}
              player1Color={player1Color}
              player2Color={player2Color}
              player1Name={player1Name}
              player2Name={player2Name}
              gridSize={gridSize}
              setupMode={setupMode}
              onGameEnd={handleGameEnd}
              onGameStateChange={setGameStatus}
            />
          </div>

          {/* Right pane: Stats */}
          <div className="order-3 flex flex-col gap-4">
            <GameStats
              stats={stats}
              player1Name={player1Name}
              player2Name={player2Name}
              onReset={handleResetStats}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
