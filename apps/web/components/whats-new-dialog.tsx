'use client';

import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { GameIcon, gameColors } from '@/components/game-icon';
import type { UpdateKind, WhatsNewEntry } from '@/lib/whats-new';

export const WHATS_NEW_STORAGE_KEY = 'pen-and-paper-games:whats-new-seen';

interface WhatsNewDialogProps {
  entries: WhatsNewEntry[];
  variant?: 'desktop' | 'mobile';
  onMobileSelect?: () => void;
}

const KIND_STYLES: Record<UpdateKind, { label: string; badgeClass: string }> = {
  game: {
    label: 'New Game',
    badgeClass: 'bg-tea-green/30 text-foreground border-tea-green/60',
  },
  feature: {
    label: 'Update',
    badgeClass: 'bg-periwinkle/30 text-foreground border-periwinkle/60',
  },
  fix: {
    label: 'Fix',
    badgeClass: 'bg-apricot-cream/30 text-foreground border-apricot-cream/60',
  },
};

function formatEntryDate(isoDate?: string): string | null {
  if (!isoDate) return null;
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function computeUnseenCount(
  entries: WhatsNewEntry[],
  seenIds: Set<string> | null
): number {
  if (entries.length === 0) return 0;
  if (!seenIds) {
    // First-time visitors see up to 3 recent highlights flagged as new
    return Math.min(entries.length, 3);
  }
  return entries.filter((entry) => !seenIds.has(entry.id)).length;
}

function loadSeenIds(): Set<string> | null {
  try {
    const raw = localStorage.getItem(WHATS_NEW_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.filter((item): item is string => typeof item === 'string')
      );
    }
    return null;
  } catch {
    return null;
  }
}

function saveSeenIds(ids: Iterable<string>): void {
  try {
    localStorage.setItem(
      WHATS_NEW_STORAGE_KEY,
      JSON.stringify(Array.from(ids))
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function WhatsNewDialog({
  entries,
  variant = 'desktop',
  onMobileSelect,
}: WhatsNewDialogProps) {
  const [open, setOpen] = React.useState(false);
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [seenIds, setSeenIds] = React.useState<Set<string> | null>(() =>
    typeof window !== 'undefined' ? loadSeenIds() : null
  );
  const [newlyHighlightedIds, setNewlyHighlightedIds] = React.useState<
    Set<string>
  >(new Set());

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const unseenCount = mounted ? computeUnseenCount(entries, seenIds) : 0;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      // Snapshot which items were unseen when opening so we can highlight them during this view
      const currentUnseen = new Set<string>();
      if (!seenIds) {
        entries.slice(0, 3).forEach((entry) => currentUnseen.add(entry.id));
      } else {
        entries.forEach((entry) => {
          if (!seenIds.has(entry.id)) currentUnseen.add(entry.id);
        });
      }
      setNewlyHighlightedIds(currentUnseen);

      const nextSeen = new Set<string>(seenIds ?? []);
      entries.forEach((entry) => nextSeen.add(entry.id));
      setSeenIds(nextSeen);
      saveSeenIds(nextSeen);
    }
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {variant === 'mobile' ? (
        <button
          type="button"
          onClick={() => handleOpenChange(true)}
          className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-base font-medium text-foreground/60 transition-colors hover:bg-foreground/5 hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            <SparklesIcon className="h-4 w-4 text-powder-blush" />
            <span>See what&apos;s new</span>
          </span>
          {unseenCount > 0 && (
            <span
              data-testid="whats-new-badge"
              className="inline-flex min-w-5 items-center justify-center rounded-full bg-powder-blush px-1.5 py-0.5 text-xs font-semibold text-ink-black"
            >
              {unseenCount}
            </span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => handleOpenChange(true)}
          aria-label={
            unseenCount > 0
              ? `See what's new (${unseenCount} new updates)`
              : "See what's new"
          }
          className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-foreground/15 bg-foreground/[0.03] px-3 text-xs font-medium text-foreground/80 transition-colors hover:border-foreground/30 hover:bg-foreground/10 hover:text-foreground"
        >
          <SparklesIcon className="h-3.5 w-3.5 text-powder-blush" />
          <span className="hidden sm:inline">See what&apos;s new</span>
          <span className="sm:hidden">New</span>
          {unseenCount > 0 && (
            <span
              data-testid="whats-new-badge"
              className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-powder-blush px-1 text-[10px] font-bold leading-none text-ink-black"
            >
              {unseenCount > 9 ? '9+' : unseenCount}
            </span>
          )}
        </button>
      )}

      <DialogContent
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-dialog-title"
        className="mx-4 flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden p-0"
      >
        <div className="flex items-start justify-between border-b border-foreground/10 px-6 py-4">
          <DialogHeader className="text-left">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-powder-blush/25 text-powder-blush">
                <SparklesIcon className="h-4 w-4" />
              </span>
              <DialogTitle id="whats-new-dialog-title" className="text-xl">
                What&apos;s New
              </DialogTitle>
            </div>
            <DialogDescription className="pt-1">
              Latest games, features, and improvements across Pen &amp; Paper
              Games.
            </DialogDescription>
          </DialogHeader>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            aria-label="Close what's new"
            className="rounded-md p-1.5 text-foreground/50 transition-colors hover:bg-foreground/10 hover:text-foreground"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-4">
          {entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-foreground/60">
              No updates to show yet — check back soon!
            </p>
          ) : (
            <ol className="relative space-y-4 border-l border-foreground/15 pl-5">
              {entries.map((entry) => {
                const kindMeta = KIND_STYLES[entry.kind];
                const formattedDate = formatEntryDate(entry.date);
                const isNew = newlyHighlightedIds.has(entry.id);
                const colors = entry.gameId
                  ? (gameColors[entry.gameId] ?? {
                      bg: 'bg-foreground/10',
                      text: 'text-foreground/70',
                    })
                  : null;

                return (
                  <li key={entry.id} className="relative">
                    {/* Timeline dot */}
                    <span
                      className={cn(
                        'absolute -left-[25px] top-3 h-2.5 w-2.5 rounded-full border-2 border-background',
                        isNew ? 'bg-powder-blush' : 'bg-foreground/30'
                      )}
                    />

                    <div
                      className={cn(
                        'rounded-lg border p-4 transition-colors',
                        isNew
                          ? 'border-powder-blush/50 bg-powder-blush/[0.06]'
                          : 'border-foreground/10 bg-foreground/[0.02]'
                      )}
                    >
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold',
                            kindMeta.badgeClass
                          )}
                        >
                          {kindMeta.label}
                        </span>
                        {isNew && (
                          <span
                            data-testid="whats-new-entry-new-tag"
                            className="inline-flex items-center rounded-full bg-powder-blush px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-black"
                          >
                            New
                          </span>
                        )}
                        {entry.version && (
                          <span className="font-mono text-xs text-foreground/50">
                            v{entry.version}
                          </span>
                        )}
                        {formattedDate && (
                          <time
                            dateTime={entry.date}
                            className="ml-auto text-xs text-foreground/50"
                          >
                            {formattedDate}
                          </time>
                        )}
                      </div>

                      <h3 className="text-sm font-semibold leading-snug text-foreground">
                        {entry.title}
                      </h3>

                      {entry.summary && (
                        <p className="mt-1 text-xs leading-relaxed text-foreground/70">
                          {entry.summary}
                        </p>
                      )}

                      {entry.highlights && entry.highlights.length > 0 && (
                        <ul className="mt-2 space-y-1 text-xs text-foreground/70">
                          {entry.highlights.map((bullet, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-foreground/40" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {entry.gameHref && entry.gameName && (
                        <div className="mt-3">
                          <Link
                            href={entry.gameHref}
                            onClick={() => {
                              handleOpenChange(false);
                              onMobileSelect?.();
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-background px-2.5 py-1 text-xs font-medium text-foreground/80 transition-colors hover:border-foreground/35 hover:text-foreground"
                          >
                            {entry.gameId && colors && (
                              <span
                                className={cn(
                                  'flex h-4 w-4 items-center justify-center rounded-full',
                                  colors.bg
                                )}
                              >
                                <GameIcon
                                  id={entry.gameId}
                                  className={cn('h-2.5 w-2.5', colors.text)}
                                />
                              </span>
                            )}
                            <span>Play {entry.gameName}</span>
                            <span aria-hidden="true">→</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SparklesIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
      />
    </svg>
  );
}
