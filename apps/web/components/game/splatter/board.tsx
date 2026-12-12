'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  SplatterEngine,
  Position,
  Player,
  SetupMode,
} from '@/lib/games/splatter/engine';
import { PLAYER_COLORS, PlayerColor } from '@/lib/games/splatter/types';
import { Button } from '@/components/ui/button';

interface GameBoardProps {
  player1Color: PlayerColor;
  player2Color: PlayerColor;
  player1Name?: string;
  player2Name?: string;
  gridSize?: number;
  setupMode?: SetupMode;
  onGameEnd?: (winner: Player | 'draw') => void;
  onGameStateChange?: (status: 'setup' | 'playing' | 'ended') => void;
}

function isSamePosition(a: Position | null, b: Position | null): boolean {
  return a !== null && b !== null && a.row === b.row && a.col === b.col;
}

export function GameBoard({
  player1Color,
  player2Color,
  player1Name = 'Player 1',
  player2Name = 'Player 2',
  gridSize = 5,
  setupMode = 'auto',
  onGameEnd,
  onGameStateChange,
}: GameBoardProps) {
  const [engine] = useState(() => new SplatterEngine(gridSize, setupMode));
  const [gameState, setGameState] = useState(() => engine.getState());
  const [selectedCell, setSelectedCell] = useState<Position | null>(null);
  const [hoveredCell, setHoveredCell] = useState<Position | null>(null);
  const [focusedCell, setFocusedCell] = useState<Position | null>(null);

  useEffect(() => {
    if (gameState.status === 'ended' && onGameEnd) {
      if (gameState.winner) {
        onGameEnd(gameState.winner);
      }
    }
    if (onGameStateChange) {
      onGameStateChange(gameState.status);
    }
  }, [gameState.status, gameState.winner, onGameEnd, onGameStateChange]);

  useEffect(() => {
    if (!selectedCell) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCell(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCell]);

  const canSelectPos = useCallback(
    (pos: Position): boolean => {
      if (gameState.status !== 'playing') return false;
      return gameState.grid[pos.row]?.[pos.col] === gameState.currentPlayer;
    },
    [gameState.status, gameState.grid, gameState.currentPlayer]
  );

  const activeSelectedCell =
    selectedCell && canSelectPos(selectedCell) ? selectedCell : null;

  const handleCellTap = (pos: Position) => {
    if (gameState.status === 'setup' && setupMode === 'manual') {
      if (engine.placeManualDot(pos)) {
        setGameState(engine.getState());
      }
      return;
    }

    if (gameState.status !== 'playing') return;

    if (canSelectPos(pos)) {
      setSelectedCell(
        isSamePosition(activeSelectedCell, pos) ? null : pos
      );
    } else if (activeSelectedCell) {
      setSelectedCell(null);
    }
  };

  const handleConfirmSplatter = (type: 'single' | 'area') => {
    if (!activeSelectedCell || gameState.status !== 'playing') return;

    const success =
      type === 'single'
        ? engine.singleSplatter(activeSelectedCell)
        : engine.areaSplatter(activeSelectedCell);

    if (success) {
      setGameState(engine.getState());
      setSelectedCell(null);
      setHoveredCell(null);
      setFocusedCell(null);
    }
  };

  const handleStartGame = () => {
    if (engine.startGame()) {
      setGameState(engine.getState());
      setSelectedCell(null);
    }
  };

  const handleReset = () => {
    engine.reset();
    setGameState(engine.getState());
    setSelectedCell(null);
    setHoveredCell(null);
    setFocusedCell(null);
  };

  const currentPlayerColor =
    gameState.currentPlayer === 1
      ? PLAYER_COLORS[player1Color]
      : PLAYER_COLORS[player2Color];

  const currentPlayerName =
    gameState.currentPlayer === 1 ? player1Name : player2Name;

  const DOT_SIZE = 16;
  const GRID_SPACING =
    gameState.gridSize <= 5 ? 70 : gameState.gridSize <= 7 ? 55 : 45;
  const PADDING = 40;
  const SVG_WIDTH = GRID_SPACING * (gameState.gridSize - 1) + PADDING * 2;
  const SVG_HEIGHT = GRID_SPACING * (gameState.gridSize - 1) + PADDING * 2;

  const getDotPosition = useCallback(
    (row: number, col: number) => ({
      x: PADDING + col * GRID_SPACING,
      y: PADDING + row * GRID_SPACING,
    }),
    [PADDING, GRID_SPACING]
  );

  const getCellColor = (cell: Player | null): string => {
    if (cell === null) return 'transparent';
    if (cell === 1) return PLAYER_COLORS[player1Color];
    return PLAYER_COLORS[player2Color];
  };

  const dotCounts = useMemo(() => {
    let player1 = 0;
    let player2 = 0;
    for (const row of gameState.grid) {
      for (const cell of row) {
        if (cell === 1) player1++;
        else if (cell === 2) player2++;
      }
    }
    return { player1, player2 };
  }, [gameState.grid]);

  const areaPreviewCells = useMemo(
    () =>
      activeSelectedCell
        ? engine.getAreaSplatterCells(activeSelectedCell)
        : [],
    [activeSelectedCell, engine]
  );

  const areaImpact = useMemo(() => {
    if (!activeSelectedCell) {
      return {
        ownDots: 0,
        opponentDots: 0,
        totalDots: 0,
        areaEliminatesOwnLastDot: false,
        areaEliminatesOpponentLastDot: false,
      };
    }

    const opponent: Player = gameState.currentPlayer === 1 ? 2 : 1;
    let ownDots = 0;
    let opponentDots = 0;

    for (const pos of areaPreviewCells) {
      const cell = gameState.grid[pos.row]?.[pos.col];
      if (cell === gameState.currentPlayer) {
        ownDots++;
      } else if (cell === opponent) {
        opponentDots++;
      }
    }

    const totalDots = ownDots + opponentDots;
    const ownRemaining =
      gameState.currentPlayer === 1 ? dotCounts.player1 : dotCounts.player2;
    const opponentRemaining =
      gameState.currentPlayer === 1 ? dotCounts.player2 : dotCounts.player1;

    return {
      ownDots,
      opponentDots,
      totalDots,
      areaEliminatesOwnLastDot: ownDots >= ownRemaining,
      areaEliminatesOpponentLastDot:
        opponentRemaining > 0 && opponentDots >= opponentRemaining,
    };
  }, [
    activeSelectedCell,
    areaPreviewCells,
    dotCounts.player1,
    dotCounts.player2,
    gameState.currentPlayer,
    gameState.grid,
  ]);

  const framePad = Math.min(DOT_SIZE + 6, GRID_SPACING / 2 - 1);

  const areaPreviewBounds = useMemo(() => {
    if (areaPreviewCells.length === 0) return null;

    let minRow = Infinity;
    let maxRow = -Infinity;
    let minCol = Infinity;
    let maxCol = -Infinity;

    for (const cell of areaPreviewCells) {
      if (cell.row < minRow) minRow = cell.row;
      if (cell.row > maxRow) maxRow = cell.row;
      if (cell.col < minCol) minCol = cell.col;
      if (cell.col > maxCol) maxCol = cell.col;
    }

    const topLeft = getDotPosition(minRow, minCol);
    const bottomRight = getDotPosition(maxRow, maxCol);

    return {
      x: topLeft.x - framePad,
      y: topLeft.y - framePad,
      width: bottomRight.x - topLeft.x + framePad * 2,
      height: bottomRight.y - topLeft.y + framePad * 2,
    };
  }, [areaPreviewCells, framePad, getDotPosition]);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      {/* Turn indicator */}
      {gameState.status === 'playing' && (
        <div className="w-full max-w-md rounded-lg border border-foreground/20 bg-background p-4 text-center">
          <p className="text-sm text-foreground/60">Current Turn</p>
          <div className="mt-1 flex items-center justify-center gap-2">
            <div
              className="h-4 w-4 rounded-full border border-foreground/30"
              style={{ backgroundColor: currentPlayerColor }}
            />
            <p className="text-lg font-semibold">{currentPlayerName}</p>
          </div>
          <div className="mt-2 text-xs text-foreground/60">
            {player1Name}: {dotCounts.player1}{' '}
            {dotCounts.player1 === 1 ? 'dot' : 'dots'} | {player2Name}:{' '}
            {dotCounts.player2} {dotCounts.player2 === 1 ? 'dot' : 'dots'}
          </div>
        </div>
      )}

      {/* Setup instruction */}
      {gameState.status === 'setup' &&
        !gameState.setupComplete &&
        setupMode === 'manual' && (
          <div className="w-full max-w-md rounded-lg border border-foreground/20 bg-background p-4 text-center">
            <p className="text-sm text-foreground/60">Setup Phase</p>
            <div className="mt-1 flex items-center justify-center gap-2">
              <div
                className="h-4 w-4 rounded-full border border-foreground/30"
                style={{ backgroundColor: currentPlayerColor }}
              />
              <p className="text-lg font-semibold">{currentPlayerName}</p>
            </div>
            <p className="mt-1 text-sm text-foreground/60">
              Tap an empty square to place your dot
            </p>
          </div>
        )}

      {/* Ready button for setup */}
      {gameState.status === 'setup' && gameState.setupComplete && (
        <Button onClick={handleStartGame} className="min-h-11 px-8">
          Start Game
        </Button>
      )}

      {/* Game board */}
      <div className="w-full" style={{ maxWidth: SVG_WIDTH }}>
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="block h-auto w-full touch-manipulation select-none rounded-lg border border-foreground/20 bg-background"
          style={{ WebkitTapHighlightColor: 'transparent' }}
          role="grid"
          aria-label={`Splatter ${gameState.gridSize} by ${gameState.gridSize} board`}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Layer 1: Empty cell squares */}
          {Array.from({ length: gameState.gridSize }).map((_, row) =>
            Array.from({ length: gameState.gridSize }).map((_, col) => {
              if (gameState.grid[row][col] !== null) return null;
              const pos = getDotPosition(row, col);
              return (
                <rect
                  key={`empty-${row}-${col}`}
                  x={pos.x - DOT_SIZE}
                  y={pos.y - DOT_SIZE}
                  width={DOT_SIZE * 2}
                  height={DOT_SIZE * 2}
                  fill="currentColor"
                  opacity="0.1"
                  rx="4"
                  pointerEvents="none"
                />
              );
            })
          )}

          {/* Layer 2: Soft tinted squares for 3x3 area preview */}
          {areaPreviewCells.map((cell) => {
            const pos = getDotPosition(cell.row, cell.col);
            return (
              <rect
                key={`preview-${cell.row}-${cell.col}`}
                data-testid="area-preview-cell"
                x={pos.x - DOT_SIZE - 2}
                y={pos.y - DOT_SIZE - 2}
                width={DOT_SIZE * 2 + 4}
                height={DOT_SIZE * 2 + 4}
                fill={currentPlayerColor}
                opacity="0.28"
                rx="6"
                pointerEvents="none"
              />
            );
          })}

          {/* Layer 3: Unified dashed 3x3 blast zone frame */}
          {areaPreviewBounds && (
            <rect
              data-testid="area-preview-frame"
              x={areaPreviewBounds.x}
              y={areaPreviewBounds.y}
              width={areaPreviewBounds.width}
              height={areaPreviewBounds.height}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.65"
              strokeWidth="2.5"
              strokeDasharray="6,4"
              rx="10"
              pointerEvents="none"
            />
          )}

          {/* Layer 4: Dots, selection rings, and keyboard focus rings */}
          {Array.from({ length: gameState.gridSize }).map((_, row) =>
            Array.from({ length: gameState.gridSize }).map((_, col) => {
              const pos = getDotPosition(row, col);
              const cell = gameState.grid[row][col];
              const isSelected = isSamePosition(activeSelectedCell, {
                row,
                col,
              });
              const isHovered = isSamePosition(hoveredCell, { row, col });
              const isFocused = isSamePosition(focusedCell, { row, col });
              const canSelect = canSelectPos({ row, col });
              const isInteractive =
                (gameState.status === 'setup' &&
                  setupMode === 'manual' &&
                  cell === null) ||
                canSelect;

              return (
                <g key={`dot-${row}-${col}`} pointerEvents="none">
                  {cell !== null && (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={DOT_SIZE}
                      fill={getCellColor(cell)}
                      stroke="currentColor"
                      strokeWidth={isSelected ? 2 : isHovered && canSelect ? 2.5 : 1}
                      className={canSelect ? 'transition-all' : ''}
                      style={{
                        filter:
                          isHovered && canSelect ? 'brightness(1.12)' : 'none',
                      }}
                    />
                  )}

                  {isSelected && (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={DOT_SIZE + 5}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    />
                  )}

                  {isFocused && isInteractive && (
                    <rect
                      x={pos.x - GRID_SPACING / 2 + 2}
                      y={pos.y - GRID_SPACING / 2 + 2}
                      width={GRID_SPACING - 4}
                      height={GRID_SPACING - 4}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeOpacity="0.8"
                      rx="8"
                    />
                  )}
                </g>
              );
            })
          )}

          {/* Layer 5: Transparent full-cell hit targets */}
          {Array.from({ length: gameState.gridSize }).map((_, row) =>
            Array.from({ length: gameState.gridSize }).map((_, col) => {
              const pos = getDotPosition(row, col);
              const cell = gameState.grid[row][col];
              const canSelect = canSelectPos({ row, col });
              const isSelected = isSamePosition(activeSelectedCell, {
                row,
                col,
              });
              const isManualPlacement =
                gameState.status === 'setup' &&
                setupMode === 'manual' &&
                cell === null;
              const isInteractive = isManualPlacement || canSelect;

              if (isInteractive) {
                return (
                  <rect
                    key={`hit-${row}-${col}`}
                    x={pos.x - GRID_SPACING / 2}
                    y={pos.y - GRID_SPACING / 2}
                    width={GRID_SPACING}
                    height={GRID_SPACING}
                    fill="transparent"
                    role="button"
                    tabIndex={0}
                    aria-pressed={
                      gameState.status === 'playing' ? isSelected : undefined
                    }
                    aria-label={
                      isManualPlacement
                        ? `Place dot at row ${row + 1} column ${col + 1}`
                        : `Select ${currentPlayerName} dot at row ${row + 1} column ${col + 1}${isSelected ? ', selected' : ''}`
                    }
                    className="cursor-pointer focus:outline-none"
                    onClick={() => handleCellTap({ row, col })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCellTap({ row, col });
                      }
                    }}
                    onMouseEnter={() => setHoveredCell({ row, col })}
                    onMouseLeave={() =>
                      setHoveredCell((prev) =>
                        isSamePosition(prev, { row, col }) ? null : prev
                      )
                    }
                    onFocus={(e) => {
                      try {
                        if (e.currentTarget.matches(':focus-visible')) {
                          setFocusedCell({ row, col });
                        }
                      } catch {
                        // Ignore environments that don't support :focus-visible selector
                      }
                    }}
                    onBlur={() =>
                      setFocusedCell((prev) =>
                        isSamePosition(prev, { row, col }) ? null : prev
                      )
                    }
                  />
                );
              }

              return (
                <rect
                  key={`hit-${row}-${col}`}
                  x={pos.x - GRID_SPACING / 2}
                  y={pos.y - GRID_SPACING / 2}
                  width={GRID_SPACING}
                  height={GRID_SPACING}
                  fill="transparent"
                  onClick={
                    gameState.status === 'playing'
                      ? () => handleCellTap({ row, col })
                      : undefined
                  }
                />
              );
            })
          )}
        </svg>
      </div>

      {/* Tap-friendly action bar */}
      {gameState.status === 'playing' && (
        <div className="w-full max-w-md rounded-lg border border-foreground/20 bg-background p-3 md:p-4">
          <div
            className="mb-3 flex min-h-[3.25rem] flex-col items-center justify-center text-center"
            aria-live="polite"
            aria-atomic="true"
          >
            <p className="text-sm font-medium text-foreground/80">
              {activeSelectedCell
                ? `Area removes ${areaImpact.totalDots} ${areaImpact.totalDots === 1 ? 'dot' : 'dots'} (${areaImpact.ownDots} yours, ${areaImpact.opponentDots} opponent's)`
                : 'Tap one of your dots to select it'}
            </p>
            {activeSelectedCell && areaImpact.areaEliminatesOwnLastDot && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                Warning: Area Splatter removes all of your remaining dots — you
                will lose!
              </p>
            )}
            {activeSelectedCell &&
              !areaImpact.areaEliminatesOwnLastDot &&
              areaImpact.areaEliminatesOpponentLastDot && (
                <p className="mt-1 text-xs font-medium text-green-700 dark:text-green-400">
                  Area Splatter clears all opponent dots — you win!
                </p>
              )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!activeSelectedCell}
              onClick={() => handleConfirmSplatter('single')}
              className="flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-foreground bg-foreground px-2 py-2.5 text-background transition-all hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold sm:text-sm">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <circle cx="8" cy="8" r="4" fill="currentColor" />
                </svg>
                Single Splatter
              </span>
              <span className="text-xs opacity-80">1 dot</span>
            </button>

            <button
              type="button"
              disabled={!activeSelectedCell}
              onClick={() => handleConfirmSplatter('area')}
              className={
                activeSelectedCell
                  ? 'flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-foreground px-2 py-2.5 text-ink-black transition-all hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2'
                  : 'flex min-h-14 cursor-not-allowed flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-foreground/20 bg-foreground/5 px-2 py-2.5 text-foreground opacity-40'
              }
              style={
                activeSelectedCell
                  ? { backgroundColor: currentPlayerColor }
                  : undefined
              }
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold sm:text-sm">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <circle cx="3.5" cy="3.5" r="1.6" fill="currentColor" />
                  <circle cx="8" cy="3.5" r="1.6" fill="currentColor" />
                  <circle cx="12.5" cy="3.5" r="1.6" fill="currentColor" />
                  <circle cx="3.5" cy="8" r="1.6" fill="currentColor" />
                  <circle cx="8" cy="8" r="2" fill="currentColor" />
                  <circle cx="12.5" cy="8" r="1.6" fill="currentColor" />
                  <circle cx="3.5" cy="12.5" r="1.6" fill="currentColor" />
                  <circle cx="8" cy="12.5" r="1.6" fill="currentColor" />
                  <circle cx="12.5" cy="12.5" r="1.6" fill="currentColor" />
                </svg>
                Area Splatter
              </span>
              <span className="text-xs opacity-80">
                {activeSelectedCell
                  ? `3×3 (${areaImpact.totalDots} ${areaImpact.totalDots === 1 ? 'dot' : 'dots'})`
                  : '3×3 area'}
              </span>
            </button>
          </div>

          <div className="mt-2 flex h-7 items-center justify-center">
            {activeSelectedCell && (
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                className="cursor-pointer text-xs text-foreground/60 underline-offset-2 hover:text-foreground hover:underline"
              >
                Clear selection
              </button>
            )}
          </div>
        </div>
      )}

      {/* Game over message */}
      {gameState.status === 'ended' && (
        <div className="w-full max-w-md rounded-lg border border-foreground/20 bg-background p-6 text-center">
          <h3 className="mb-2 text-2xl font-bold">Game Over!</h3>
          {gameState.winner && (
            <div className="mb-2 flex items-center justify-center gap-2">
              <div
                className="h-6 w-6 rounded-full border border-foreground/30"
                style={{
                  backgroundColor:
                    gameState.winner === 1
                      ? PLAYER_COLORS[player1Color]
                      : PLAYER_COLORS[player2Color],
                }}
              />
              <p className="text-xl font-semibold">
                {gameState.winner === 1 ? player1Name : player2Name} Wins!
              </p>
            </div>
          )}
          <Button onClick={handleReset} className="mt-4 min-h-11">
            Play Again
          </Button>
        </div>
      )}

      {/* Reset button during game */}
      {gameState.status !== 'ended' && (
        <Button onClick={handleReset} variant="outline" className="min-h-11">
          Reset Game
        </Button>
      )}
    </div>
  );
}
