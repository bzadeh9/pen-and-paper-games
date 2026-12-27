'use client';

import React from 'react';
import type { SlotType } from '@/lib/games/bin-it/types';
import { DIE_FACE_COLORS } from './animated-die';

interface PlaceValueTokensProps {
  slot: SlotType;
  value: number;
  compact?: boolean;
}

/**
 * Renders base-ten place-value blocks/counters matching the rolled digit:
 * - Hundreds: 10×10 grid flats (each worth 100)
 * - Tens: vertical 1×10 segmented rods (each worth 10)
 * - Ones: unit cubes (each worth 1)
 * - Bin: discarded digit token inside the bin
 */
export function PlaceValueTokens({
  slot,
  value,
  compact = false,
}: PlaceValueTokensProps) {
  const palette = DIE_FACE_COLORS[value] ?? DIE_FACE_COLORS[1];

  if (slot === 'bin') {
    return (
      <div
        className="inline-flex items-center justify-center rounded-full border border-ink-black/70 px-2 py-0.5 text-xs font-bold text-ink-black shadow-xs"
        style={{ backgroundColor: palette.bg }}
        title={`Binned ${value}`}
      >
        {value}
      </div>
    );
  }

  const placeMultiplier =
    slot === 'hundreds' ? 100 : slot === 'tens' ? 10 : 1;
  const placeTotal = value * placeMultiplier;

  return (
    <div className="flex w-full flex-col items-center gap-1.5">
      {/* Digit & place-value badge */}
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-extrabold text-ink-black leading-none">
          {value}
        </span>
        <span className="rounded bg-ink-black/8 px-1.5 py-0.5 text-[11px] font-semibold text-ink-black/75">
          = {placeTotal}
        </span>
      </div>

      {/* Base-ten visual blocks */}
      {value === 0 ? (
        <div className="flex h-12 items-center justify-center text-xs italic text-ink-black/45">
          0 {slot}
        </div>
      ) : slot === 'hundreds' ? (
        <div
          className="flex flex-wrap items-center justify-center gap-1"
          aria-label={`${value} hundreds flats`}
        >
          {Array.from({ length: value }).map((_, idx) => (
            <div
              key={idx}
              className={`${
                compact || value > 4 ? 'h-5 w-5' : 'h-6 w-6'
              } rounded-[3px] border border-ink-black/70 shadow-2xs`}
              style={{
                backgroundColor: palette.bg,
                backgroundImage:
                  'linear-gradient(to right, rgba(26,26,26,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,26,26,0.18) 1px, transparent 1px)',
                backgroundSize: '25% 25%',
              }}
              title="100 flat"
            />
          ))}
        </div>
      ) : slot === 'tens' ? (
        <div
          className="flex flex-wrap items-end justify-center gap-1"
          aria-label={`${value} tens rods`}
        >
          {Array.from({ length: value }).map((_, idx) => (
            <div
              key={idx}
              className={`${
                compact || value > 6 ? 'h-7 w-2' : 'h-8 w-2.5'
              } rounded-[2px] border border-ink-black/70 shadow-2xs`}
              style={{
                backgroundColor: palette.bg,
                backgroundImage:
                  'linear-gradient(to bottom, rgba(26,26,26,0.22) 1px, transparent 1px)',
                backgroundSize: '100% 20%',
              }}
              title="10 rod"
            />
          ))}
        </div>
      ) : (
        <div
          className="grid max-w-[84px] grid-cols-3 gap-1 place-items-center"
          aria-label={`${value} ones cubes`}
        >
          {Array.from({ length: value }).map((_, idx) => (
            <div
              key={idx}
              className="h-3.5 w-3.5 rounded-[2px] border border-ink-black/70 shadow-2xs"
              style={{ backgroundColor: palette.bg }}
              title="1 unit cube"
            />
          ))}
        </div>
      )}
    </div>
  );
}
