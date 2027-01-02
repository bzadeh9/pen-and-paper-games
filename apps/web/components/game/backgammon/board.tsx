'use client';

import React from 'react';
import type {
  BackgammonMove,
  BackgammonState,
  MoveDestination,
  MoveOrigin,
  Player,
} from '@/lib/games/backgammon/types';

interface BoardProps {
  gameState: BackgammonState;
  selectedOrigin: MoveOrigin | null;
  legalOrigins: MoveOrigin[];
  legalMovesFromSelected: BackgammonMove[];
  disabled: boolean;
  onSelectOrigin: (origin: MoveOrigin) => void;
  onSelectDestination: (destination: MoveDestination) => void;
}

const TOP_LEFT_POINTS = [12, 13, 14, 15, 16, 17];
const TOP_RIGHT_POINTS = [18, 19, 20, 21, 22, 23];
const BOTTOM_LEFT_POINTS = [11, 10, 9, 8, 7, 6];
const BOTTOM_RIGHT_POINTS = [5, 4, 3, 2, 1, 0];

function Checker({
  player,
  countBadge,
  isSelected,
}: {
  player: Player;
  countBadge?: number;
  isSelected?: boolean;
}) {
  const isP1 = player === 1;
  return (
    <div
      className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center shadow-sm transition-transform select-none ${
        isP1
          ? 'bg-powder-blush border-ink-black/50 text-ink-black'
          : 'bg-periwinkle border-ink-black/50 text-ink-black'
      } ${isSelected ? 'ring-2 ring-electric-aqua scale-105' : ''}`}
    >
      <div
        className={`w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full border flex items-center justify-center text-[10px] sm:text-xs font-bold ${
          isP1 ? 'border-ink-black/20' : 'border-ink-black/25'
        }`}
      >
        {countBadge && countBadge > 5 ? countBadge : null}
      </div>
    </div>
  );
}

interface PointColumnProps {
  pointIndex: number;
  value: number;
  isTop: boolean;
  isSelectableOrigin: boolean;
  isSelected: boolean;
  isDestination: boolean;
  isHitDestination: boolean;
  disabled: boolean;
  onClick: () => void;
}

function PointColumn({
  pointIndex,
  value,
  isTop,
  isSelectableOrigin,
  isSelected,
  isDestination,
  isHitDestination,
  disabled,
  onClick,
}: PointColumnProps) {
  const count = Math.abs(value);
  const owner: Player | null = value > 0 ? 1 : value < 0 ? 2 : null;
  const visibleCount = Math.min(count, 5);
  const isEven = pointIndex % 2 === 0;
  const isInteractive = !disabled && (isSelectableOrigin || isDestination || isSelected);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!isInteractive}
      aria-label={`Point ${pointIndex + 1}${
        owner ? `, ${count} Player ${owner} checker${count === 1 ? '' : 's'}` : ', empty'
      }${isDestination ? ', legal destination' : ''}`}
      className={`relative flex-1 h-36 sm:h-44 flex flex-col items-center ${
        isTop ? 'justify-start pt-1' : 'justify-end pb-1'
      } transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-aqua ${
        isInteractive ? 'cursor-pointer' : 'cursor-default'
      } ${
        isDestination
          ? isHitDestination
            ? 'bg-powder-blush/25'
            : 'bg-tea-green/25'
          : isSelected
            ? 'bg-electric-aqua/20'
            : isSelectableOrigin && !disabled
              ? 'hover:bg-foreground/5'
              : ''
      }`}
    >
      {/* Triangle SVG background */}
      <svg
        viewBox="0 0 100 220"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <polygon
          points={isTop ? '4,0 96,0 50,200' : '4,220 96,220 50,20'}
          className={
            isEven
              ? 'fill-apricot-cream/35 stroke-foreground/15'
              : 'fill-foreground/10 stroke-foreground/15'
          }
          strokeWidth="2"
        />
      </svg>

      {/* Point number */}
      <span
        className={`relative z-10 text-[9px] sm:text-[10px] font-mono text-foreground/45 leading-none ${
          isTop ? 'mb-0.5' : 'mt-0.5 order-last'
        }`}
      >
        {pointIndex + 1}
      </span>

      {/* Checker stack */}
      <div
        className={`relative z-10 flex flex-col items-center ${
          isTop ? '-space-y-1.5 sm:-space-y-2' : 'flex-col-reverse -space-y-1.5 sm:-space-y-2 space-y-reverse'
        }`}
      >
        {owner &&
          Array.from({ length: visibleCount }).map((_, idx) => {
            const isTopmost = idx === visibleCount - 1;
            return (
              <Checker
                key={idx}
                player={owner}
                countBadge={isTopmost ? count : undefined}
                isSelected={isSelected && isTopmost}
              />
            );
          })}
      </div>

      {/* Destination target indicator */}
      {isDestination && (
        <span
          className={`relative z-20 mt-auto mb-auto w-3 h-3 rounded-full border-2 shadow-sm ${
            isHitDestination
              ? 'bg-powder-blush border-ink-black animate-pulse'
              : 'bg-tea-green border-ink-black animate-pulse'
          }`}
        />
      )}
    </button>
  );
}

export function Board({
  gameState,
  selectedOrigin,
  legalOrigins,
  legalMovesFromSelected,
  disabled,
  onSelectOrigin,
  onSelectDestination,
}: BoardProps) {
  const originSet = new Set<MoveOrigin>(legalOrigins);
  const destinationMap = new Map<MoveDestination, BackgammonMove>();
  for (const move of legalMovesFromSelected) {
    if (!destinationMap.has(move.to)) {
      destinationMap.set(move.to, move);
    }
  }

  const handlePointClick = (pointIndex: number) => {
    if (disabled) return;
    if (destinationMap.has(pointIndex)) {
      onSelectDestination(pointIndex);
      return;
    }
    if (originSet.has(pointIndex) || selectedOrigin === pointIndex) {
      onSelectOrigin(pointIndex);
    }
  };

  const renderQuadrant = (pointIndices: number[], isTop: boolean) => (
    <div className="flex flex-1 min-w-0 divide-x divide-foreground/5">
      {pointIndices.map((idx) => {
        const destMove = destinationMap.get(idx);
        return (
          <PointColumn
            key={idx}
            pointIndex={idx}
            value={gameState.points[idx]}
            isTop={isTop}
            isSelectableOrigin={originSet.has(idx)}
            isSelected={selectedOrigin === idx}
            isDestination={Boolean(destMove)}
            isHitDestination={Boolean(destMove?.isHit)}
            disabled={disabled}
            onClick={() => handlePointClick(idx)}
          />
        );
      })}
    </div>
  );

  const canBearOffNow = destinationMap.has('off');
  const barSelectable = originSet.has('bar');

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[340px] rounded-2xl border-2 border-foreground/25 bg-foreground/[0.04] p-2 sm:p-3 shadow-sm">
        <div className="flex items-stretch gap-2">
          {/* Main 24-point board with center bar */}
          <div className="flex-1 flex flex-col border border-foreground/20 rounded-xl overflow-hidden bg-background">
            {/* Top Half: 13..18 | Bar | 19..24 */}
            <div className="flex items-stretch">
              {renderQuadrant(TOP_LEFT_POINTS, true)}

              {/* Center Bar (Top - Player 2 captured checkers) */}
              <button
                type="button"
                onClick={() => !disabled && barSelectable && onSelectOrigin('bar')}
                disabled={disabled || !(barSelectable && gameState.currentPlayer === 2)}
                aria-label={`Bar, ${gameState.bar[2]} Player 2 checker${gameState.bar[2] === 1 ? '' : 's'}`}
                className={`w-9 sm:w-12 shrink-0 border-x border-foreground/20 bg-foreground/10 flex flex-col items-center justify-center gap-1 py-2 ${
                  barSelectable && gameState.currentPlayer === 2 && !disabled
                    ? 'cursor-pointer ring-inset ring-2 ring-electric-aqua bg-electric-aqua/15'
                    : 'cursor-default'
                }`}
              >
                <span className="text-[9px] uppercase tracking-wider text-foreground/50 font-semibold">
                  Bar
                </span>
                {gameState.bar[2] > 0 && (
                  <Checker
                    player={2}
                    countBadge={gameState.bar[2] > 1 ? gameState.bar[2] : undefined}
                    isSelected={selectedOrigin === 'bar' && gameState.currentPlayer === 2}
                  />
                )}
              </button>

              {renderQuadrant(TOP_RIGHT_POINTS, true)}
            </div>

            {/* Horizontal divider */}
            <div className="h-2 bg-foreground/10 border-y border-foreground/15" />

            {/* Bottom Half: 12..7 | Bar | 6..1 */}
            <div className="flex items-stretch">
              {renderQuadrant(BOTTOM_LEFT_POINTS, false)}

              {/* Center Bar (Bottom - Player 1 captured checkers) */}
              <button
                type="button"
                onClick={() => !disabled && barSelectable && onSelectOrigin('bar')}
                disabled={disabled || !(barSelectable && gameState.currentPlayer === 1)}
                aria-label={`Bar, ${gameState.bar[1]} Player 1 checker${gameState.bar[1] === 1 ? '' : 's'}`}
                className={`w-9 sm:w-12 shrink-0 border-x border-foreground/20 bg-foreground/10 flex flex-col items-center justify-center gap-1 py-2 ${
                  barSelectable && gameState.currentPlayer === 1 && !disabled
                    ? 'cursor-pointer ring-inset ring-2 ring-electric-aqua bg-electric-aqua/15'
                    : 'cursor-default'
                }`}
              >
                {gameState.bar[1] > 0 && (
                  <Checker
                    player={1}
                    countBadge={gameState.bar[1] > 1 ? gameState.bar[1] : undefined}
                    isSelected={selectedOrigin === 'bar' && gameState.currentPlayer === 1}
                  />
                )}
              </button>

              {renderQuadrant(BOTTOM_RIGHT_POINTS, false)}
            </div>
          </div>

          {/* Bear-Off Trays */}
          <div className="w-12 sm:w-16 shrink-0 flex flex-col gap-2">
            {/* Player 1 Bear-Off (Top Right) */}
            <button
              type="button"
              onClick={() =>
                !disabled &&
                canBearOffNow &&
                gameState.currentPlayer === 1 &&
                onSelectDestination('off')
              }
              disabled={disabled || !(canBearOffNow && gameState.currentPlayer === 1)}
              aria-label={`Player 1 bear off tray, ${gameState.borneOff[1]} of 15 borne off`}
              className={`flex-1 rounded-xl border-2 flex flex-col items-center justify-between py-2 px-1 transition-colors ${
                canBearOffNow && gameState.currentPlayer === 1 && !disabled
                  ? 'border-tea-green bg-tea-green/25 cursor-pointer animate-pulse'
                  : 'border-foreground/15 bg-background cursor-default'
              }`}
            >
              <span className="text-[9px] font-semibold uppercase tracking-wider text-foreground/60">
                P1 Off
              </span>
              <div className="flex flex-col-reverse gap-0.5 w-full px-1">
                {Array.from({ length: gameState.borneOff[1] }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-1.5 w-full rounded-sm bg-powder-blush border border-ink-black/30"
                  />
                ))}
              </div>
              <span className="text-xs font-mono font-bold text-foreground">
                {gameState.borneOff[1]}/15
              </span>
            </button>

            {/* Player 2 Bear-Off (Bottom Right) */}
            <button
              type="button"
              onClick={() =>
                !disabled &&
                canBearOffNow &&
                gameState.currentPlayer === 2 &&
                onSelectDestination('off')
              }
              disabled={disabled || !(canBearOffNow && gameState.currentPlayer === 2)}
              aria-label={`Player 2 bear off tray, ${gameState.borneOff[2]} of 15 borne off`}
              className={`flex-1 rounded-xl border-2 flex flex-col items-center justify-between py-2 px-1 transition-colors ${
                canBearOffNow && gameState.currentPlayer === 2 && !disabled
                  ? 'border-tea-green bg-tea-green/25 cursor-pointer animate-pulse'
                  : 'border-foreground/15 bg-background cursor-default'
              }`}
            >
              <span className="text-[9px] font-semibold uppercase tracking-wider text-foreground/60">
                P2 Off
              </span>
              <div className="flex flex-col-reverse gap-0.5 w-full px-1">
                {Array.from({ length: gameState.borneOff[2] }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-1.5 w-full rounded-sm bg-periwinkle border border-ink-black/30"
                  />
                ))}
              </div>
              <span className="text-xs font-mono font-bold text-foreground">
                {gameState.borneOff[2]}/15
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
