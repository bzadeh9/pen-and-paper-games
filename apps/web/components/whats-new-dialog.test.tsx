import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  WHATS_NEW_STORAGE_KEY,
  WhatsNewDialog,
  computeUnseenCount,
} from './whats-new-dialog';
import type { WhatsNewEntry } from '@/lib/whats-new';

const sampleEntries: WhatsNewEntry[] = [
  {
    id: 'changeset-stained-glass-end-fill',
    title: 'Stained Glass: fill remaining panes with random theme colours',
    date: '2026-12-13',
    kind: 'feature',
    gameId: 'stained-glass',
    gameName: 'Stained Glass',
    gameHref: '/games/stained-glass',
  },
  {
    id: 'commit-53d341e',
    title: 'Add Chopsticks finger-counting game',
    date: '2026-04-26',
    kind: 'game',
    gameId: 'chopsticks',
    gameName: 'Chopsticks',
    gameHref: '/games/chopsticks',
  },
  {
    id: 'changeset-fix-line-intersection',
    title: 'Fix line intersection bug in Hold The Line game',
    highlights: ['Added line segment intersection detection'],
    date: '2026-01-25',
    kind: 'fix',
    gameId: 'hold-the-line',
    gameName: 'Hold the Line',
    gameHref: '/games/hold-the-line',
  },
  {
    id: 'commit-older',
    title: 'Add search and category filtering to games list',
    date: '2026-02-15',
    kind: 'feature',
  },
];

describe('WhatsNewDialog', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('caps first-time visitor unseen badge count at 3 and counts exact unseen items thereafter', () => {
    expect(computeUnseenCount(sampleEntries, null)).toBe(3);
    expect(
      computeUnseenCount(
        sampleEntries,
        new Set([
          'changeset-stained-glass-end-fill',
          'commit-53d341e',
          'changeset-fix-line-intersection',
        ])
      )
    ).toBe(1);
    expect(
      computeUnseenCount(
        sampleEntries,
        new Set(sampleEntries.map((entry) => entry.id))
      )
    ).toBe(0);
  });

  it('shows unread badge, opens timeline dialog, marks items seen in localStorage, and links to games', () => {
    render(<WhatsNewDialog entries={sampleEntries} />);

    const badge = screen.getByTestId('whats-new-badge');
    expect(badge).toHaveTextContent('3');

    const trigger = screen.getByRole('button', {
      name: /see what's new/i,
    });
    fireEvent.click(trigger);

    expect(
      screen.getByRole('dialog', { name: /what's new/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Stained Glass: fill remaining panes with random theme colours'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText('Add Chopsticks finger-counting game')
    ).toBeInTheDocument();

    const playLink = screen.getByRole('link', { name: /play chopsticks/i });
    expect(playLink).toHaveAttribute('href', '/games/chopsticks');

    // Badge clears immediately once opened and seen IDs persist
    expect(screen.queryByTestId('whats-new-badge')).not.toBeInTheDocument();
    const stored = JSON.parse(
      localStorage.getItem(WHATS_NEW_STORAGE_KEY) ?? '[]'
    ) as string[];
    expect(stored).toEqual(
      expect.arrayContaining(sampleEntries.map((entry) => entry.id))
    );

    // Pressing Escape closes the dialog
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('highlights only newly added entries for returning users', () => {
    localStorage.setItem(
      WHATS_NEW_STORAGE_KEY,
      JSON.stringify(sampleEntries.slice(1).map((entry) => entry.id))
    );

    render(<WhatsNewDialog entries={sampleEntries} />);

    expect(screen.getByTestId('whats-new-badge')).toHaveTextContent('1');
    fireEvent.click(screen.getByRole('button', { name: /see what's new/i }));

    expect(screen.getAllByTestId('whats-new-entry-new-tag')).toHaveLength(1);
  });
});
