'use client';

import React from 'react';

interface DiceDisplayProps {
  dice: number[];
  remainingDice: number[];
  canRoll: boolean;
  isAiTurn: boolean;
  onRoll: () => void;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function DieFace({ value, used }: { value: number; used: boolean }) {
  const pips = PIP_POSITIONS[value] ?? [];
  return (
    <div
      className={`w-11 h-11 rounded-lg border-2 flex items-center justify-center transition-all shadow-sm ${
        used
          ? 'border-foreground/15 bg-foreground/5 opacity-35 scale-95'
          : 'border-foreground/30 bg-background opacity-100 scale-100'
      }`}
      aria-label={`Die ${value}${used ? ' (used)' : ''}`}
    >
      <svg viewBox="0 0 100 100" className="w-9 h-9">
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="9"
            className="fill-foreground"
          />
        ))}
      </svg>
    </div>
  );
}

export function DiceDisplay({
  dice,
  remainingDice,
  canRoll,
  isAiTurn,
  onRoll,
}: DiceDisplayProps) {
  // Build display list: for doubles show 4 dice, otherwise 2 dice
  const displayDice =
    dice.length === 2 && dice[0] === dice[1]
      ? [dice[0], dice[0], dice[0], dice[0]]
      : dice;

  // Match remaining dice count to determine which faces are still unused
  const remainingPool = [...remainingDice];
  const diceStatus = displayDice.map((val) => {
    const idx = remainingPool.indexOf(val);
    if (idx !== -1) {
      remainingPool.splice(idx, 1);
      return { value: val, used: false };
    }
    return { value: val, used: true };
  });

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 py-2">
      {canRoll ? (
        <button
          type="button"
          onClick={onRoll}
          disabled={isAiTurn}
          className="px-5 py-2.5 rounded-lg font-semibold text-sm bg-apricot-cream text-ink-black hover:brightness-95 active:scale-[0.98] transition-all shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
        >
          {isAiTurn ? 'AI is rolling…' : 'Roll Dice'}
        </button>
      ) : null}

      {diceStatus.length > 0 && (
        <div className="flex items-center gap-2" aria-label="Rolled dice">
          {diceStatus.map((die, idx) => (
            <DieFace key={idx} value={die.value} used={die.used} />
          ))}
        </div>
      )}
    </div>
  );
}
