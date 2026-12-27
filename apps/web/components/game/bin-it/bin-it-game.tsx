'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameIcon, gameColors } from '@/components/game-icon';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { useMediaQuery } from '@/lib/hooks/use-media-query';
import { BinItEngine } from '@/lib/games/bin-it/engine';
import {
  getGameStatistics,
  recordGame,
  resetStatistics,
} from '@/lib/games/bin-it/stats';
import type { DieType, Player, SlotType } from '@/lib/games/bin-it/types';
import { AnimatedDie } from './animated-die';
import {
  FlyingTokenOverlay,
  type FlyingTokenData,
} from './flying-token-overlay';
import { GameControls } from './game-controls';
import { GameStats } from './game-stats';
import { PlayerTable } from './player-table';
import { TurnIndicator } from './turn-indicator';

const ROLL_ANIMATION_MS = 520;
const TOKEN_FLIGHT_MS = 420;

export default function BinItGame() {
  const [dieType, setDieType] = useState<DieType>('d10');
  const [totalRounds, setTotalRounds] = useState<number>(3);
  const [player1Name, setPlayer1Name] = useState('Player 1');
  const [player2Name, setPlayer2Name] = useState('Player 2');

  const [engine] = useState(
    () => new BinItEngine({ dieType: 'd10', totalRounds: 3 })
  );
  const [gameState, setGameState] = useState(() => engine.getState());
  const [stats, setStats] = useState(() => getGameStatistics());

  const [isRolling, setIsRolling] = useState(false);
  const [rollCount, setRollCount] = useState(0);
  const [flyingToken, setFlyingToken] = useState<FlyingTokenData | null>(null);
  const [recentPlacement, setRecentPlacement] = useState<{
    player: Player;
    slot: SlotType;
  } | null>(null);

  const dieRef = useRef<HTMLButtonElement | null>(null);
  const slotElementsRef = useRef<
    Record<Player, Partial<Record<SlotType, HTMLElement | null>>>
  >({
    1: {},
    2: {},
  });
  const rollTimeoutRef = useRef<number | null>(null);
  const flightTimeoutRef = useRef<number | null>(null);
  const tokenIdRef = useRef(0);
  const recordedGameRef = useRef(false);

  const isMobile = useMediaQuery('(max-width: 767px)');

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (rollTimeoutRef.current !== null) {
        window.clearTimeout(rollTimeoutRef.current);
      }
      if (flightTimeoutRef.current !== null) {
        window.clearTimeout(flightTimeoutRef.current);
      }
    };
  }, []);

  const registerSlotRef = useCallback(
    (player: Player, slot: SlotType) => (el: HTMLElement | null) => {
      slotElementsRef.current[player][slot] = el;
    },
    []
  );

  const handleDieTypeChange = useCallback(
    (newDieType: DieType) => {
      if (gameState.status === 'setup' || gameState.status === 'ended') {
        setDieType(newDieType);
        engine.setDieType(newDieType);
        if (gameState.status === 'ended') {
          engine.reset();
          recordedGameRef.current = false;
        }
        setGameState(engine.getState());
      }
    },
    [engine, gameState.status]
  );

  const handleTotalRoundsChange = useCallback(
    (newRounds: number) => {
      if (gameState.status === 'setup' || gameState.status === 'ended') {
        setTotalRounds(newRounds);
        engine.setTotalRounds(newRounds);
        if (gameState.status === 'ended') {
          engine.reset();
          recordedGameRef.current = false;
        }
        setGameState(engine.getState());
      }
    },
    [engine, gameState.status]
  );

  const handleRoll = useCallback(() => {
    if (
      isRolling ||
      flyingToken !== null ||
      (gameState.status !== 'setup' && gameState.status !== 'playing') ||
      gameState.turnPhase !== 'rolling'
    ) {
      return;
    }

    setIsRolling(true);
    setRollCount((c) => c + 1);
    setRecentPlacement(null);

    rollTimeoutRef.current = window.setTimeout(() => {
      engine.rollDie();
      setGameState(engine.getState());
      setIsRolling(false);
      rollTimeoutRef.current = null;
    }, ROLL_ANIMATION_MS);
  }, [
    engine,
    flyingToken,
    gameState.status,
    gameState.turnPhase,
    isRolling,
  ]);

  const handleSelectSlot = useCallback(
    (player: Player, slot: SlotType) => {
      if (
        isRolling ||
        flyingToken !== null ||
        gameState.status !== 'playing' ||
        gameState.turnPhase !== 'placing' ||
        gameState.currentPlayer !== player ||
        gameState.currentRoll === null ||
        gameState.boards[player][slot] !== null
      ) {
        return;
      }

      const value = gameState.currentRoll;
      const dieEl = dieRef.current;
      const targetEl = slotElementsRef.current[player][slot];

      const dieRect = dieEl?.getBoundingClientRect();
      const targetRect = targetEl?.getBoundingClientRect();

      const commitPlacement = () => {
        const placed = engine.placeRoll(slot);
        if (placed) {
          setRecentPlacement({ player, slot });
          setGameState(engine.getState());
        }
      };

      // Animate token flying from the die to the target slot when layout coordinates are present
      if (
        dieRect &&
        targetRect &&
        (dieRect.width > 0 || targetRect.width > 0)
      ) {
        tokenIdRef.current += 1;
        setFlyingToken({
          id: tokenIdRef.current,
          value,
          slot,
          fromX: dieRect.left + dieRect.width / 2,
          fromY: dieRect.top + dieRect.height / 2,
          toX: targetRect.left + targetRect.width / 2,
          toY: targetRect.top + targetRect.height / 2,
        });

        flightTimeoutRef.current = window.setTimeout(() => {
          setFlyingToken(null);
          commitPlacement();
          flightTimeoutRef.current = null;
        }, TOKEN_FLIGHT_MS);
      } else {
        // Fallback (e.g. headless tests where getBoundingClientRect is 0×0)
        commitPlacement();
      }
    },
    [
      engine,
      flyingToken,
      gameState.boards,
      gameState.currentPlayer,
      gameState.currentRoll,
      gameState.status,
      gameState.turnPhase,
      isRolling,
    ]
  );

  const handleNextRound = useCallback(() => {
    if (engine.nextRound()) {
      setRecentPlacement(null);
      setGameState(engine.getState());
    }
  }, [engine]);

  const handleReset = useCallback(() => {
    if (rollTimeoutRef.current !== null) {
      window.clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = null;
    }
    if (flightTimeoutRef.current !== null) {
      window.clearTimeout(flightTimeoutRef.current);
      flightTimeoutRef.current = null;
    }
    setIsRolling(false);
    setFlyingToken(null);
    setRecentPlacement(null);

    if (gameState.status === 'setup') {
      engine.startGame();
      setGameState(engine.getState());
    } else {
      recordedGameRef.current = false;
      engine.reset();
      engine.setDieType(dieType);
      engine.setTotalRounds(totalRounds);
      engine.startGame();
      setGameState(engine.getState());
    }
  }, [dieType, engine, gameState.status, totalRounds]);

  const handleResetStats = useCallback(() => {
    if (confirm('Are you sure you want to reset all statistics?')) {
      resetStatistics();
      setStats(getGameStatistics());
    }
  }, []);

  // Record game statistics once when the match ends
  useEffect(() => {
    if (
      gameState.status === 'ended' &&
      gameState.winner &&
      !recordedGameRef.current
    ) {
      recordedGameRef.current = true;
      const bestRound = gameState.roundHistory.reduce(
        (max, r) => Math.max(max, r.player1Score, r.player2Score),
        0
      );
      Promise.resolve().then(() => {
        const updated = recordGame(gameState.winner!, bestRound);
        setStats(updated);
      });
    }
  }, [gameState.roundHistory, gameState.status, gameState.winner]);

  const canRoll =
    !isRolling &&
    flyingToken === null &&
    (gameState.status === 'setup' || gameState.status === 'playing') &&
    gameState.turnPhase === 'rolling';

  const isPlacing =
    !isRolling &&
    flyingToken === null &&
    gameState.status === 'playing' &&
    gameState.turnPhase === 'placing' &&
    gameState.currentRoll !== null;

  const latestRound =
    gameState.roundHistory.length > 0
      ? gameState.roundHistory[gameState.roundHistory.length - 1]
      : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background p-4 md:p-8">
      <FlyingTokenOverlay token={flyingToken} />

      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 flex justify-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-full ${gameColors['bin-it'].bg}`}
            >
              <GameIcon
                id="bin-it"
                className={`h-8 w-8 ${gameColors['bin-it'].text}`}
              />
            </div>
          </div>
          <h1 className="mb-2 text-4xl font-bold tracking-tight">Bin It</h1>
          <p className="text-lg text-foreground/60">
            Roll four times, bin a low roll, and build the biggest 3-digit
            number!
          </p>
        </div>

        {/* How to Play */}
        <Collapsible
          defaultOpen={!isMobile}
          className="mb-8 rounded-lg border border-foreground/20 bg-background"
        >
          <div className="px-6 pt-6 pb-3">
            <CollapsibleTrigger>
              <h2 className="text-xl font-semibold">How to Play</h2>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent>
            <div className="px-6 pb-6">
              <div className="space-y-4">
                <div>
                  <h3 className="mb-2 font-semibold text-foreground/90">
                    Rules
                  </h3>
                  <ul className="space-y-2 text-foreground/80">
                    <li>
                      • Each player has a white place-value table with{' '}
                      <strong>Hundreds</strong>, <strong>Tens</strong>, and{' '}
                      <strong>Ones</strong> columns — plus a small{' '}
                      <strong>Bin</strong> tucked inside the Hundreds column.
                    </li>
                    <li>
                      • Players alternate rolling the multi-coloured die{' '}
                      <strong>four times each</strong> per round.
                    </li>
                    <li>
                      • After <strong>every roll</strong>, immediately choose
                      whether to place that digit into your{' '}
                      <strong>Hundreds</strong>, <strong>Tens</strong>,{' '}
                      <strong>Ones</strong>, or throw it in the{' '}
                      <strong>Bin</strong>. Once placed, a digit cannot be
                      moved!
                    </li>
                    <li>
                      • Aim to put your highest roll in Hundreds, second highest
                      in Tens, third in Ones, and your lowest roll in the Bin.
                    </li>
                    <li>
                      • Your 3-digit numbers are added across all rounds — the
                      player with the <strong>highest total score</strong> wins!
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Turn Indicator */}
        <div className="mb-6">
          <TurnIndicator
            currentPlayer={gameState.currentPlayer}
            currentRound={gameState.currentRound}
            totalRounds={gameState.config.totalRounds}
            turnPhase={gameState.turnPhase}
            currentRoll={gameState.currentRoll}
            gameStatus={gameState.status}
            winner={gameState.winner}
            endedEarly={gameState.endedEarly}
            player1Total={gameState.totalScores[1]}
            player2Total={gameState.totalScores[2]}
            latestRound={latestRound}
            player1Name={player1Name}
            player2Name={player2Name}
            onNextRound={handleNextRound}
          />
        </div>

        {/* Main 3-Column Game Layout */}
        <div className="grid gap-6 lg:grid-cols-[1fr_2.2fr_1fr]">
          {/* Left Panel: Controls */}
          <div>
            <GameControls
              dieType={dieType}
              onDieTypeChange={handleDieTypeChange}
              totalRounds={totalRounds}
              onTotalRoundsChange={handleTotalRoundsChange}
              onReset={handleReset}
              gameStatus={gameState.status}
              player1Name={player1Name}
              onPlayer1NameChange={setPlayer1Name}
              player2Name={player2Name}
              onPlayer2NameChange={setPlayer2Name}
            />
          </div>

          {/* Center Panel: Die Tray + Both White Number Tables */}
          <div className="space-y-5">
            {/* Dice Rolling Tray */}
            <div className="flex flex-col items-center justify-between gap-4 rounded-xl border-2 border-foreground/20 bg-background p-4 sm:flex-row sm:px-6">
              <div className="flex flex-col items-center sm:items-start">
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground/60">
                  Active Roller
                </span>
                <span
                  className={`text-xl font-bold ${
                    gameState.currentPlayer === 1
                      ? 'text-periwinkle'
                      : 'text-powder-blush'
                  }`}
                >
                  {gameState.currentPlayer === 1 ? player1Name : player2Name}
                </span>
                <span className="mt-1 text-xs text-foreground/70">
                  {isRolling
                    ? 'Rolling the die…'
                    : isPlacing
                      ? `Select an empty slot on ${
                          gameState.currentPlayer === 1
                            ? player1Name
                            : player2Name
                        }'s table`
                      : gameState.status === 'round-ended'
                        ? 'Round complete!'
                        : gameState.status === 'ended'
                          ? 'Match finished!'
                          : 'Ready to roll'}
                </span>
              </div>

              <AnimatedDie
                dieType={gameState.config.dieType}
                value={gameState.currentRoll}
                isRolling={isRolling}
                rollCount={rollCount}
                canRoll={canRoll}
                onRoll={handleRoll}
                dieRef={dieRef}
              />

              <div className="flex flex-col items-center gap-2">
                <Button
                  type="button"
                  onClick={handleRoll}
                  disabled={!canRoll}
                  variant="default"
                  data-testid="roll-button"
                >
                  {isRolling ? 'Rolling…' : 'Roll Die'}
                </Button>
              </div>
            </div>

            {/* Player 1 White Table */}
            <PlayerTable
              player={1}
              playerName={player1Name}
              board={gameState.boards[1]}
              binHistory={gameState.roundHistory
                .filter((r) => r.round < gameState.currentRound)
                .map((r) => r.player1Board.bin)
                .filter((v): v is number => v !== null)}
              totalScore={gameState.totalScores[1]}
              isActiveTurn={
                (gameState.status === 'playing' ||
                  gameState.status === 'setup') &&
                gameState.currentPlayer === 1
              }
              canPlace={isPlacing && gameState.currentPlayer === 1}
              pendingRoll={
                isPlacing && gameState.currentPlayer === 1
                  ? gameState.currentRoll
                  : null
              }
              recentlyPlacedSlot={
                recentPlacement?.player === 1 ? recentPlacement.slot : null
              }
              onSelectSlot={(slot) => handleSelectSlot(1, slot)}
              slotRefs={{
                hundreds: registerSlotRef(1, 'hundreds'),
                tens: registerSlotRef(1, 'tens'),
                ones: registerSlotRef(1, 'ones'),
                bin: registerSlotRef(1, 'bin'),
              }}
            />

            {/* Player 2 White Table */}
            <PlayerTable
              player={2}
              playerName={player2Name}
              board={gameState.boards[2]}
              binHistory={gameState.roundHistory
                .filter((r) => r.round < gameState.currentRound)
                .map((r) => r.player2Board.bin)
                .filter((v): v is number => v !== null)}
              totalScore={gameState.totalScores[2]}
              isActiveTurn={
                gameState.status === 'playing' && gameState.currentPlayer === 2
              }
              canPlace={isPlacing && gameState.currentPlayer === 2}
              pendingRoll={
                isPlacing && gameState.currentPlayer === 2
                  ? gameState.currentRoll
                  : null
              }
              recentlyPlacedSlot={
                recentPlacement?.player === 2 ? recentPlacement.slot : null
              }
              onSelectSlot={(slot) => handleSelectSlot(2, slot)}
              slotRefs={{
                hundreds: registerSlotRef(2, 'hundreds'),
                tens: registerSlotRef(2, 'tens'),
                ones: registerSlotRef(2, 'ones'),
                bin: registerSlotRef(2, 'bin'),
              }}
            />
          </div>

          {/* Right Panel: Round History & Stats */}
          <div>
            <GameStats
              stats={stats}
              roundHistory={gameState.roundHistory}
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
