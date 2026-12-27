'use client';

import React, { useEffect, useState } from 'react';
import type { SlotType } from '@/lib/games/bin-it/types';
import { DIE_FACE_COLORS } from './animated-die';

export interface FlyingTokenData {
  id: number;
  value: number;
  slot: SlotType;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

interface FlyingTokenOverlayProps {
  token: FlyingTokenData | null;
}

/**
 * Renders an animated place-value token flying from the rolled die directly
 * into the selected Hundreds, Tens, Ones, or Bin slot.
 */
export function FlyingTokenOverlay({ token }: FlyingTokenOverlayProps) {
  const [launchedId, setLaunchedId] = useState<number | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }

    let raf2: number | null = null;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setLaunchedId(token.id);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      if (raf2 !== null) {
        cancelAnimationFrame(raf2);
      }
    };
  }, [token]);

  if (!token) return null;

  const launched = launchedId === token.id;

  const palette = DIE_FACE_COLORS[token.value] ?? DIE_FACE_COLORS[1];
  const dx = token.toX - token.fromX;
  const dy = token.toY - token.fromY;

  const label =
    token.slot === 'hundreds'
      ? `${token.value} × 100`
      : token.slot === 'tens'
        ? `${token.value} × 10`
        : token.slot === 'ones'
          ? `${token.value} × 1`
          : `Bin ${token.value}`;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50"
      aria-hidden="true"
      data-testid="flying-token"
    >
      <div
        className="absolute flex items-center gap-1.5 rounded-xl border-2 border-ink-black px-3 py-1.5 text-sm font-extrabold text-ink-black shadow-lg"
        style={{
          left: token.fromX,
          top: token.fromY,
          backgroundColor: palette.bg,
          transform: launched
            ? `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.88)`
            : 'translate(-50%, -50%) scale(1.12)',
          opacity: launched ? 0.92 : 1,
          transition:
            'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out',
        }}
      >
        {/* Mini icon matching 100s flat, 10s rod, 1s cube, or bin */}
        {token.slot === 'hundreds' && (
          <span className="inline-block h-4 w-4 rounded-[2px] border border-ink-black/80 bg-white/50" />
        )}
        {token.slot === 'tens' && (
          <span className="inline-block h-4 w-1.5 rounded-[1px] border border-ink-black/80 bg-white/50" />
        )}
        {token.slot === 'ones' && (
          <span className="inline-block h-2.5 w-2.5 rounded-[1px] border border-ink-black/80 bg-white/50" />
        )}
        <span>{label}</span>
      </div>
    </div>
  );
}
