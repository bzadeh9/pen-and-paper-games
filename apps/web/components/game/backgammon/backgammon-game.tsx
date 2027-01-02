'use client';

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { GameIcon, gameColors } from '@/components/game-icon';
import { Board } from '@/components/game/backgammon/board';
import { DiceDisplay } from '@/components/game/backgammon/dice-display';
import { TurnIndicator } from '@/components/game/backgammon/turn-indicator';
import { GameControls } from '@/components/game/backgammon/game-controls';
import { GameStats } from '@/components/game/backgammon/game-stats';
import {
  applyMove,
  chooseAiMove,
  createInitialState,
  getLegalMovesFrom,
  getLegalOrigins,
  rollDice,
  undoTurnMove,
} from '@/lib/games/backgammon/engine';
import {
  getGameStatistics,
  recordGame,
  resetStatistics,
} from '@/lib/games/backgammon/stats';
import type {
  MoveDestination,
  MoveOrigin,
  OpponentMode,
} from '@/lib/games/backgammon/types';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible';

export default function BackgammonGame() {
  const [opponentMode, setOpponentMode] = useState<OpponentMode>('human');
  const [player1Name, setPlayer1Name] = useState('Player 1');
  const [player2Name, setPlayer2Name] = useState('Player 2');
  const [gameState, setGameState] = useState(() => createInitialState(1));
  const [selectedOrigin, setSelectedOrigin] = useState<MoveOrigin | null>(null);
  const [stats, setStats] = useState(() => getGameStatistics());
  const recordedWinRef = useRef(false);

  const effectivePlayer2Name = opponentMode === 'ai' ? 'AI' : player2Name;
  const isAiTurn =
    opponentMode === 'ai' &&
    gameState.currentPlayer === 2 &&
    gameState.phase !== 'ended';

  const legalOrigins = useMemo(
    () => (isAiTurn ? [] : getLegalOrigins(gameState)),
    [gameState, isAiTurn]
  );

  const legalMovesFromSelected = useMemo(() => {
    if (isAiTurn || selectedOrigin === null) return [];
    return getLegalMovesFrom(gameState, selectedOrigin);
  }, [gameState, isAiTurn, selectedOrigin]);

  const handleRoll = useCallback(() => {
    if (isAiTurn) return;
    setSelectedOrigin(null);
    setGameState((prev) => rollDice(prev));
  }, [isAiTurn]);

  const handleSelectOrigin = useCallback(
    (origin: MoveOrigin) => {
      if (isAiTurn) return;
      setSelectedOrigin((prev) => (prev === origin ? null : origin));
    },
    [isAiTurn]
  );

  const handleSelectDestination = useCallback(
    (destination: MoveDestination) => {
      if (isAiTurn || selectedOrigin === null) return;
      const matchingMoves = legalMovesFromSelected.filter(
        (m) => m.to === destination
      );
      if (matchingMoves.length === 0) return;

      // Prefer smallest die if multiple dice reach the same destination (e.g. bearing off)
      const chosen = matchingMoves.reduce((best, curr) =>
        curr.die < best.die ? curr : best
      );

      setSelectedOrigin(null);
      setGameState((prev) => applyMove(prev, chosen));
    },
    [isAiTurn, legalMovesFromSelected, selectedOrigin]
  );

  const handleUndo = useCallback(() => {
    if (isAiTurn) return;
    setSelectedOrigin(null);
    setGameState((prev) => undoTurnMove(prev));
  }, [isAiTurn]);

  const handleNewGame = useCallback(() => {
    recordedWinRef.current = false;
    setSelectedOrigin(null);
    setGameState(createInitialState(1));
  }, []);

  const handleOpponentModeChange = useCallback((mode: OpponentMode) => {
    setOpponentMode(mode);
    recordedWinRef.current = false;
    setSelectedOrigin(null);
    setGameState(createInitialState(1));
  }, []);

  const handleResetStats = useCallback(() => {
    if (confirm('Are you sure you want to reset all statistics?')) {
      resetStatistics();
      setStats(getGameStatistics());
    }
  }, []);

  // Record statistics once when a game ends
  useEffect(() => {
    if (
      gameState.phase === 'ended' &&
      gameState.winner &&
      gameState.winType &&
      !recordedWinRef.current
    ) {
      recordedWinRef.current = true;
      const winner = gameState.winner;
      const winType = gameState.winType;
      Promise.resolve().then(() => {
        setStats(recordGame(winner, winType));
      });
    }
  }, [gameState.phase, gameState.winner, gameState.winType]);

  // Automate AI turn with a short readable delay
  useEffect(() => {
    if (!isAiTurn) return;

    const timer = setTimeout(() => {
      if (gameState.phase === 'roll') {
        setGameState((prev) => rollDice(prev));
      } else if (gameState.phase === 'move') {
        const aiMove = chooseAiMove(gameState);
        if (aiMove) {
          setGameState((prev) => applyMove(prev, aiMove));
        }
      }
    }, 550);

    return () => clearTimeout(timer);
  }, [isAiTurn, gameState]);

  const iconStyle = gameColors['backgammon'] ?? {
    bg: 'bg-apricot-cream/20',
    text: 'text-apricot-cream',
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconStyle.bg} ${iconStyle.text}`}
          >
            <GameIcon id="backgammon" className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Backgammon</h1>
            <p className="text-sm text-foreground/65">
              Race your 15 checkers home, hit opponent blots, and be the first to bear off!
            </p>
          </div>
        </div>

        {/* Turn Indicator & Pip Count */}
        <TurnIndicator
          gameState={gameState}
          player1Name={player1Name}
          player2Name={effectivePlayer2Name}
        />

        {/* Dice & Roll Action */}
        <DiceDisplay
          dice={gameState.dice}
          remainingDice={gameState.remainingDice}
          canRoll={gameState.phase === 'roll'}
          isAiTurn={isAiTurn}
          onRoll={handleRoll}
        />

        {/* Board */}
        <Board
          gameState={gameState}
          selectedOrigin={selectedOrigin}
          legalOrigins={legalOrigins}
          legalMovesFromSelected={legalMovesFromSelected}
          disabled={isAiTurn || gameState.phase !== 'move'}
          onSelectOrigin={handleSelectOrigin}
          onSelectDestination={handleSelectDestination}
        />

        {/* Controls & Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <GameControls
              opponentMode={opponentMode}
              onOpponentModeChange={handleOpponentModeChange}
              player1Name={player1Name}
              player2Name={effectivePlayer2Name}
              onPlayer1NameChange={setPlayer1Name}
              onPlayer2NameChange={setPlayer2Name}
              canUndo={!isAiTurn && gameState.turnHistory.length > 0}
              onUndo={handleUndo}
              onNewGame={handleNewGame}
            />
          </div>
          <GameStats
            stats={stats}
            player1Name={player1Name}
            player2Name={effectivePlayer2Name}
            onReset={handleResetStats}
          />
        </div>

        {/* How to Play */}
        <Collapsible>
          <CollapsibleTrigger className="text-sm font-semibold text-foreground/80 hover:text-foreground">
            How to Play Backgammon
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 rounded-xl border border-foreground/15 bg-foreground/[0.02] p-4 text-sm text-foreground/80 space-y-2">
            <p>
              <strong>Goal:</strong> Move all 15 of your checkers into your home
              board and then bear them off before your opponent.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Direction:</strong> Player 1 (pink) moves from Point 1
                to Point 24 (home: 19–24). Player 2 (periwinkle) moves from
                Point 24 to Point 1 (home: 1–6).
              </li>
              <li>
                <strong>Doubles:</strong> Rolling doubles gives you 4 moves of
                that number instead of 2.
              </li>
              <li>
                <strong>Blocking &amp; Hitting:</strong> You cannot land on a
                point with 2 or more opponent checkers. Landing on a single
                opponent checker (a <em>blot</em>) sends it to the Bar.
              </li>
              <li>
                <strong>Re-entering:</strong> Checkers on the Bar must re-enter
                in your opponent&apos;s home board before any other checker can
                move.
              </li>
              <li>
                <strong>Bearing Off:</strong> Once all 15 of your checkers are
                in your home board, click a checker and then your bear-off tray
                to remove it.
              </li>
            </ul>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}
