'use client';

import React from 'react';
import type { Player, PlayerBoard, SlotType } from '@/lib/games/bin-it/types';
import { calculateBoardNumber, isBoardComplete } from '@/lib/games/bin-it/engine';
import { PlaceValueTokens } from './place-value-tokens';

interface PlayerTableProps {
  player: Player;
  playerName: string;
  board: PlayerBoard;
  binHistory: number[];
  totalScore: number;
  isActiveTurn: boolean;
  canPlace: boolean;
  pendingRoll: number | null;
  recentlyPlacedSlot: SlotType | null;
  onSelectSlot: (slot: SlotType) => void;
  slotRefs?: Partial<Record<SlotType, (el: HTMLElement | null) => void>>;
}

function TrashBinIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2" />
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

export function PlayerTable({
  player,
  playerName,
  board,
  binHistory,
  totalScore,
  isActiveTurn,
  canPlace,
  pendingRoll,
  recentlyPlacedSlot,
  onSelectSlot,
  slotRefs,
}: PlayerTableProps) {
  const roundScore = calculateBoardNumber(board);
  const complete = isBoardComplete(board);
  const hasAnyPlaceValue =
    board.hundreds !== null || board.tens !== null || board.ones !== null;

  const accentBorder =
    player === 1
      ? isActiveTurn
        ? 'ring-3 ring-periwinkle border-ink-black'
        : 'border-ink-black/30'
      : isActiveTurn
        ? 'ring-3 ring-powder-blush border-ink-black'
        : 'border-ink-black/30';

  const headerBadgeBg =
    player === 1
      ? 'bg-periwinkle/30 text-ink-black border-periwinkle'
      : 'bg-powder-blush/30 text-ink-black border-powder-blush';

  const hundredsEmpty = board.hundreds === null;
  const tensEmpty = board.tens === null;
  const onesEmpty = board.ones === null;
  const binEmpty = board.bin === null;

  const slotInteractiveClass = (isEmpty: boolean) =>
    canPlace && isEmpty
      ? 'cursor-pointer hover:bg-electric-aqua/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-black'
      : 'cursor-default';

  return (
    <div
      data-testid={`player-${player}-table`}
      className={`overflow-hidden rounded-xl border-2 bg-white text-ink-black shadow-sm transition-shadow ${accentBorder}`}
    >
      {/* Player Table Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink-black/15 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${headerBadgeBg}`}
          >
            P{player}
          </span>
          <h3 className="text-base font-bold text-ink-black">{playerName}</h3>
          {isActiveTurn && (
            <span className="rounded-full bg-tea-green px-2 py-0.5 text-[11px] font-semibold text-ink-black border border-ink-black/20">
              {canPlace ? `Place ${pendingRoll}` : 'Rolling'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm">
          <div className="text-right">
            <span className="text-xs text-ink-black/60 mr-1">Round:</span>
            <span
              data-testid={`player-${player}-round-score`}
              className="font-mono text-base font-extrabold text-ink-black"
            >
              {complete
                ? roundScore
                : hasAnyPlaceValue
                  ? `${board.hundreds ?? '_'}${board.tens ?? '_'}${board.ones ?? '_'}`
                  : '---'}
            </span>
          </div>
          <div className="h-4 w-px bg-ink-black/15" />
          <div className="text-right">
            <span className="text-xs text-ink-black/60 mr-1">Total:</span>
            <span
              data-testid={`player-${player}-total-score`}
              className="font-mono text-base font-extrabold text-ink-black"
            >
              {totalScore}
            </span>
          </div>
        </div>
      </div>

      {/* White Number Table: Hundreds | Tens | Ones | Bin */}
      <div className="grid grid-cols-[1fr_1fr_1fr_0.75fr] divide-x-2 divide-ink-black/20 bg-white">
        {/* Column Headers */}
        <div className="border-b-2 border-ink-black/20 bg-white px-2 py-2 text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-ink-black/70">
            Hundreds
          </div>
          <div className="text-[11px] font-mono text-ink-black/50">100s</div>
        </div>
        <div className="border-b-2 border-ink-black/20 bg-white px-2 py-2 text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-ink-black/70">
            Tens
          </div>
          <div className="text-[11px] font-mono text-ink-black/50">10s</div>
        </div>
        <div className="border-b-2 border-ink-black/20 bg-white px-2 py-2 text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-ink-black/70">
            Ones
          </div>
          <div className="text-[11px] font-mono text-ink-black/50">1s</div>
        </div>
        <div className="border-b-2 border-ink-black/20 bg-white px-2 py-2 text-center">
          <div className="flex items-center justify-center gap-1 text-xs font-bold uppercase tracking-wider text-ink-black/70">
            <TrashBinIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Bin</span>
          </div>
          <div className="text-[11px] font-mono text-ink-black/50">Discard</div>
        </div>

        {/* HUNDREDS CELL */}
        <div className="flex min-h-[152px] flex-col bg-white p-2">
          <button
            ref={slotRefs?.hundreds}
            type="button"
            disabled={!canPlace || !hundredsEmpty}
            onClick={() => onSelectSlot('hundreds')}
            aria-label={`${playerName} Hundreds column${
              board.hundreds !== null ? `: ${board.hundreds}` : ' (empty)'
            }`}
            data-testid={`p${player}-slot-hundreds`}
            className={`flex flex-1 w-full flex-col items-center justify-center rounded-lg p-2 transition-all ${slotInteractiveClass(
              hundredsEmpty
            )} ${
              canPlace && hundredsEmpty
                ? 'border-2 border-dashed border-ink-black/35 bg-cream/25'
                : 'border border-transparent'
            }`}
          >
            {board.hundreds !== null ? (
              <div
                className={
                  recentlyPlacedSlot === 'hundreds' ? 'animate-token-pop' : ''
                }
              >
                <PlaceValueTokens slot="hundreds" value={board.hundreds} />
              </div>
            ) : canPlace ? (
              <span className="text-xs font-semibold text-ink-black/65">
                + Place {pendingRoll}00
              </span>
            ) : (
              <span className="text-xs text-ink-black/30">Empty</span>
            )}
          </button>
        </div>

        {/* TENS CELL */}
        <div className="flex min-h-[152px] flex-col bg-white p-2">
          <button
            ref={slotRefs?.tens}
            type="button"
            disabled={!canPlace || !tensEmpty}
            onClick={() => onSelectSlot('tens')}
            aria-label={`${playerName} Tens column${
              board.tens !== null ? `: ${board.tens}` : ' (empty)'
            }`}
            data-testid={`p${player}-slot-tens`}
            className={`flex flex-1 w-full flex-col items-center justify-center rounded-lg p-2 transition-all ${slotInteractiveClass(
              tensEmpty
            )} ${
              canPlace && tensEmpty
                ? 'border-2 border-dashed border-ink-black/35 bg-cream/25'
                : 'border border-transparent'
            }`}
          >
            {board.tens !== null ? (
              <div
                className={
                  recentlyPlacedSlot === 'tens' ? 'animate-token-pop' : ''
                }
              >
                <PlaceValueTokens slot="tens" value={board.tens} />
              </div>
            ) : canPlace ? (
              <span className="text-xs font-semibold text-ink-black/65">
                + Place {pendingRoll !== null ? pendingRoll * 10 : ''}
              </span>
            ) : (
              <span className="text-xs text-ink-black/30">Empty</span>
            )}
          </button>
        </div>

        {/* ONES CELL */}
        <div className="flex min-h-[152px] flex-col bg-white p-2">
          <button
            ref={slotRefs?.ones}
            type="button"
            disabled={!canPlace || !onesEmpty}
            onClick={() => onSelectSlot('ones')}
            aria-label={`${playerName} Ones column${
              board.ones !== null ? `: ${board.ones}` : ' (empty)'
            }`}
            data-testid={`p${player}-slot-ones`}
            className={`flex flex-1 w-full flex-col items-center justify-center rounded-lg p-2 transition-all ${slotInteractiveClass(
              onesEmpty
            )} ${
              canPlace && onesEmpty
                ? 'border-2 border-dashed border-ink-black/35 bg-cream/25'
                : 'border border-transparent'
            }`}
          >
            {board.ones !== null ? (
              <div
                className={
                  recentlyPlacedSlot === 'ones' ? 'animate-token-pop' : ''
                }
              >
                <PlaceValueTokens slot="ones" value={board.ones} />
              </div>
            ) : canPlace ? (
              <span className="text-xs font-semibold text-ink-black/65">
                + Place {pendingRoll}
              </span>
            ) : (
              <span className="text-xs text-ink-black/30">Empty</span>
            )}
          </button>
        </div>

        {/* BIN COLUMN (current round discard + history of previously binned digits) */}
        <div className="flex min-h-[152px] flex-col justify-between bg-ink-black/[0.02] p-2">
          <button
            ref={slotRefs?.bin}
            type="button"
            disabled={!canPlace || !binEmpty}
            onClick={() => onSelectSlot('bin')}
            aria-label={`${playerName} Bin${
              board.bin !== null ? `: ${board.bin} discarded` : ' (empty)'
            }`}
            data-testid={`p${player}-slot-bin`}
            className={`flex flex-1 w-full flex-col items-center justify-center gap-1 rounded-lg p-2 transition-all ${
              canPlace && binEmpty
                ? 'cursor-pointer border-2 border-dashed border-ink-black/50 bg-powder-blush/20 hover:bg-powder-blush/35'
                : 'cursor-default border border-transparent'
            }`}
          >
            <TrashBinIcon className="h-5 w-5 text-ink-black/55" />
            {board.bin !== null ? (
              <div
                className={
                  recentlyPlacedSlot === 'bin' ? 'animate-token-pop' : ''
                }
              >
                <PlaceValueTokens slot="bin" value={board.bin} />
              </div>
            ) : canPlace ? (
              <span className="text-xs font-bold text-ink-black">
                Bin {pendingRoll}
              </span>
            ) : (
              <span className="text-xs text-ink-black/30">Empty</span>
            )}
          </button>

          {binHistory.length > 0 && (
            <div
              data-testid={`p${player}-bin-history`}
              className="mt-1.5 border-t border-ink-black/15 pt-1.5 text-center"
            >
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-black/50">
                History
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1">
                {binHistory.map((digit, idx) => (
                  <PlaceValueTokens key={idx} slot="bin" value={digit} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
