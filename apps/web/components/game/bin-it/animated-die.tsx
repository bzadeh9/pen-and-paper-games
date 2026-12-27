'use client';

import React, { useEffect, useState } from 'react';
import type { DieType } from '@/lib/games/bin-it/types';

export interface DieFacePalette {
  bg: string;
  border: string;
  label: string;
}

/**
 * Distinct colour for every face of the die (0–9 for D10, 1–6 for D6),
 * built from the unified pastel palette.
 */
export const DIE_FACE_COLORS: Record<number, DieFacePalette> = {
  0: { bg: '#fffffc', border: '#d4d4c8', label: 'Porcelain' },
  1: { bg: '#ffadad', border: '#e58e8e', label: 'Powder Blush' },
  2: { bg: '#ffd6a5', border: '#e5b985', label: 'Apricot Cream' },
  3: { bg: '#fdffb6', border: '#dfde8e', label: 'Cream' },
  4: { bg: '#caffbf', border: '#9ee091', label: 'Tea Green' },
  5: { bg: '#9bf6ff', border: '#6ed5e0', label: 'Electric Aqua' },
  6: { bg: '#a0c4ff', border: '#759fe6', label: 'Baby Blue Ice' },
  7: { bg: '#bdb2ff', border: '#9689e6', label: 'Periwinkle' },
  8: { bg: '#ffc6ff', border: '#e09ce0', label: 'Mauve' },
  9: { bg: '#ffe5ec', border: '#f0b6c6', label: 'Rose Quartz' },
};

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

interface AnimatedDieProps {
  dieType: DieType;
  value: number | null;
  isRolling: boolean;
  rollCount: number;
  canRoll: boolean;
  onRoll: () => void;
  dieRef?: React.RefObject<HTMLButtonElement | null>;
}

function D6Face({
  face,
  transform,
}: {
  face: number;
  transform: string;
}) {
  const palette = DIE_FACE_COLORS[face] ?? DIE_FACE_COLORS[1];
  const pips = PIP_POSITIONS[face] ?? [];

  return (
    <div
      className="absolute inset-0 flex items-center justify-center rounded-xl border-2 shadow-inner select-none"
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
        transform,
        backfaceVisibility: 'hidden',
      }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full p-2" aria-hidden="true">
        {pips.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={8.5} fill="#1a1a1a" />
        ))}
      </svg>
      <span className="sr-only">{face}</span>
    </div>
  );
}

// Target rotations so the rolled face faces forward (+Z)
const D6_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

export function AnimatedDie({
  dieType,
  value,
  isRolling,
  rollCount,
  canRoll,
  onRoll,
  dieRef,
}: AnimatedDieProps) {
  const [previewDigit, setPreviewDigit] = useState<number>(
    dieType === 'd6' ? 6 : 9
  );
  const spinCount = rollCount;

  // Cycle through faces rapidly while rolling so colours flash dynamically
  useEffect(() => {
    if (!isRolling) {
      return;
    }

    const faces = dieType === 'd6' ? [1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    let idx = 0;
    const interval = window.setInterval(() => {
      idx = (idx + 1) % faces.length;
      setPreviewDigit(faces[idx]);
    }, 65);

    return () => window.clearInterval(interval);
  }, [isRolling, dieType]);

  const displayedValue = isRolling
    ? previewDigit
    : value ?? (dieType === 'd6' ? 6 : 9);

  const palette = DIE_FACE_COLORS[displayedValue] ?? DIE_FACE_COLORS[1];

  const targetRot =
    dieType === 'd6'
      ? D6_ROTATIONS[displayedValue] ?? D6_ROTATIONS[1]
      : { x: 0, y: 0 };

  const cubeRotationStyle: React.CSSProperties = isRolling
    ? {
        transform: `rotateX(${spinCount * 720 + 395}deg) rotateY(${spinCount * 720 + 515}deg) rotateZ(25deg)`,
        transition: 'transform 550ms cubic-bezier(0.22, 0.8, 0.36, 1)',
      }
    : {
        transform: `rotateX(${spinCount * 720 + targetRot.x}deg) rotateY(${spinCount * 720 + targetRot.y}deg) rotateZ(0deg)`,
        transition: 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
      };

  const d10TransformStyle: React.CSSProperties = isRolling
    ? {
        transform: `rotateY(${spinCount * 720 + 360}deg) rotateZ(${spinCount % 2 === 0 ? 18 : -18}deg) scale(1.08)`,
        transition: 'transform 550ms cubic-bezier(0.22, 0.8, 0.36, 1)',
      }
    : {
        transform: `rotateY(${spinCount * 720}deg) rotateZ(0deg) scale(1)`,
        transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
      };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        ref={dieRef}
        type="button"
        onClick={onRoll}
        disabled={!canRoll || isRolling}
        aria-label={
          isRolling
            ? 'Rolling die'
            : canRoll
              ? `Roll ${dieType === 'd10' ? '10-sided (0 to 9)' : '6-sided (1 to 6)'} die`
              : `Rolled ${displayedValue}`
        }
        data-testid="die-button"
        className={`group relative flex h-24 w-24 items-center justify-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-black ${
          canRoll && !isRolling
            ? 'cursor-pointer hover:scale-105 active:scale-95 transition-transform'
            : 'cursor-default'
        }`}
        style={{ perspective: '600px' }}
      >
        {dieType === 'd6' ? (
          <div
            className="relative h-20 w-20"
            style={{
              transformStyle: 'preserve-3d',
              ...cubeRotationStyle,
            }}
          >
            {/* 6 faces of the 80px (40px half-depth) 3D cube, each a distinct colour */}
            <D6Face face={1} transform="translateZ(40px)" />
            <D6Face face={6} transform="rotateY(180deg) translateZ(40px)" />
            <D6Face face={2} transform="rotateY(90deg) translateZ(40px)" />
            <D6Face face={5} transform="rotateY(-90deg) translateZ(40px)" />
            <D6Face face={3} transform="rotateX(90deg) translateZ(40px)" />
            <D6Face face={4} transform="rotateX(-90deg) translateZ(40px)" />
          </div>
        ) : (
          <div
            className="relative flex h-22 w-22 items-center justify-center drop-shadow-md"
            style={d10TransformStyle}
          >
            {/* Faceted 10-sided pentagonal trapezohedron (D10) SVG with multi-coloured facets */}
            <svg
              viewBox="0 0 100 100"
              className="h-full w-full"
              aria-hidden="true"
            >
              {/* Outer kite/gem facets showing adjacent coloured sides */}
              <polygon
                points="50,4 88,30 76,48 50,22"
                fill={DIE_FACE_COLORS[(displayedValue + 1) % 10].bg}
                stroke="#1a1a1a"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <polygon
                points="50,4 12,30 24,48 50,22"
                fill={DIE_FACE_COLORS[(displayedValue + 2) % 10].bg}
                stroke="#1a1a1a"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <polygon
                points="88,30 94,66 72,72 76,48"
                fill={DIE_FACE_COLORS[(displayedValue + 3) % 10].bg}
                stroke="#1a1a1a"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <polygon
                points="12,30 6,66 28,72 24,48"
                fill={DIE_FACE_COLORS[(displayedValue + 4) % 10].bg}
                stroke="#1a1a1a"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <polygon
                points="94,66 50,96 50,80 72,72"
                fill={DIE_FACE_COLORS[(displayedValue + 5) % 10].bg}
                stroke="#1a1a1a"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <polygon
                points="6,66 50,96 50,80 28,72"
                fill={DIE_FACE_COLORS[(displayedValue + 6) % 10].bg}
                stroke="#1a1a1a"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Main front kite face coloured for the active digit */}
              <polygon
                points="50,22 76,48 72,72 50,80 28,72 24,48"
                fill={palette.bg}
                stroke="#1a1a1a"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </svg>
            <span
              data-testid="die-value"
              className="pointer-events-none absolute inset-0 flex items-center justify-center pt-1 text-3xl font-extrabold text-ink-black select-none"
            >
              {value === null && !isRolling ? '?' : displayedValue}
            </span>
          </div>
        )}
      </button>

      {/* Colour swatch strip showing all die face colours */}
      <div className="flex items-center gap-1" aria-hidden="true">
        {(dieType === 'd6'
          ? [1, 2, 3, 4, 5, 6]
          : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
        ).map((face) => (
          <span
            key={face}
            className={`h-2 w-2 rounded-full border border-ink-black/30 transition-transform ${
              value === face && !isRolling ? 'scale-150 ring-1 ring-ink-black' : 'opacity-75'
            }`}
            style={{ backgroundColor: DIE_FACE_COLORS[face].bg }}
          />
        ))}
      </div>

      <div className="text-center text-xs font-medium text-foreground/75">
        {isRolling ? (
          <span>Rolling…</span>
        ) : canRoll ? (
          <span className="font-semibold text-foreground">
            Tap die or Roll button ({dieType === 'd10' ? '0–9' : '1–6'})
          </span>
        ) : value !== null ? (
          <span>
            Rolled <strong>{value}</strong> — choose a slot!
          </span>
        ) : (
          <span>{dieType === 'd10' ? '10-sided die (0–9)' : '6-sided die (1–6)'}</span>
        )}
      </div>
    </div>
  );
}
