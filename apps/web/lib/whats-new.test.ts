import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  classifyUpdateKind,
  getWhatsNewEntries,
  isUserFacingCommitSubject,
  matchGameFromText,
  parseChangelogMarkdown,
  parseChangesetMarkdown,
} from './whats-new';

describe('whats-new automated parser', () => {
  it('parses user-facing changeset markdown with summary and highlights', () => {
    const raw = `---
"@pen-and-paper-games/web": minor
---

Add Ultimate Tic-Tac-Toe game with standard and strict modes

Implements a new game featuring:
- 3x3 grid of 3x3 tic-tac-toe boards (81 cells total)
- Two game modes: Standard and Strict
- Comprehensive unit tests for game engine
`;

    const parsed = parseChangesetMarkdown(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.packages).toEqual({ '@pen-and-paper-games/web': 'minor' });
    expect(parsed?.title).toBe(
      'Add Ultimate Tic-Tac-Toe game with standard and strict modes'
    );
    // Boilerplate "Implements a new game featuring:" heading is stripped cleanly
    expect(parsed?.summary).toBeUndefined();
    // Internal unit-test bullets are automatically filtered out
    expect(parsed?.highlights).toEqual([
      '3x3 grid of 3x3 tic-tac-toe boards (81 cells total)',
      'Two game modes: Standard and Strict',
    ]);
  });

  it('ignores empty docs/tooling-only changesets', () => {
    const raw = `---
---

Update AGENTS.md to explain live preview reviews.
`;
    expect(parseChangesetMarkdown(raw)).toBeNull();
  });

  it('parses Changesets-generated CHANGELOG.md entries', () => {
    const changelog = `# @pen-and-paper-games/web

## 0.2.0

### Minor Changes

- abc1234: Add Chopsticks finger-counting game
- Stained Glass: show a subtle winner badge overlaid on the board when the game ends.

### Patch Changes

- Fix line intersection bug in Hold The Line game
`;

    const entries = parseChangelogMarkdown(changelog);
    expect(entries).toHaveLength(3);
    expect(entries[0]).toMatchObject({
      version: '0.2.0',
      title: 'Add Chopsticks finger-counting game',
      kind: 'game',
      gameId: 'chopsticks',
      gameHref: '/games/chopsticks',
    });
    expect(entries[1]).toMatchObject({
      version: '0.2.0',
      kind: 'feature',
      gameId: 'stained-glass',
    });
    expect(entries[2]).toMatchObject({
      version: '0.2.0',
      kind: 'fix',
      gameId: 'hold-the-line',
    });
  });

  it('matches game metadata from update titles', () => {
    expect(
      matchGameFromText(
        'Stained Glass: fill remaining panes with random theme colours'
      )
    ).toEqual({
      gameId: 'stained-glass',
      gameName: 'Stained Glass',
      gameHref: '/games/stained-glass',
    });

    expect(
      matchGameFromText('Flower Hop: add double-jump and visual polish pass')
    ).toEqual({
      gameId: 'flower-hop',
      gameName: 'Ayyam-i-Ha Flower Hop',
      gameHref: '/games/flower-hop',
    });
  });

  it('classifies new games, fixes, and feature updates', () => {
    expect(classifyUpdateKind('Add Chopsticks finger-counting game')).toBe(
      'game'
    );
    expect(classifyUpdateKind("Build new game 'Sim'")).toBe('game');
    expect(
      classifyUpdateKind('Fix Hold The Line: unblock second move', 'patch')
    ).toBe('fix');
    expect(
      classifyUpdateKind(
        'Stained Glass: show a subtle winner badge overlaid on the board',
        'minor'
      )
    ).toBe('feature');
    expect(
      classifyUpdateKind(
        'Add an automated "See what\'s new" timeline showing recent games, features, and fixes',
        'minor'
      )
    ).toBe('feature');
  });

  it('filters out internal repo/tooling commits while keeping user-facing commits', () => {
    expect(
      isUserFacingCommitSubject(
        'AGENTS.md: explain live preview review and open PRs without asking (#90)'
      )
    ).toBe(false);
    expect(isUserFacingCommitSubject('Delete eas.json')).toBe(false);
    expect(
      isUserFacingCommitSubject('Merge pull request #14 from bzadeh9/feature')
    ).toBe(false);
    expect(
      isUserFacingCommitSubject('Add multiplayer implementation plan (#81)')
    ).toBe(false);
    expect(
      isUserFacingCommitSubject('Add Chopsticks finger-counting game (#79)')
    ).toBe(true);
  });

  it('aggregates changesets and changelog files from a workspace directory without manual config', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'whats-new-test-'));
    try {
      fs.mkdirSync(path.join(tmpRoot, '.changeset'), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, 'apps', 'web'), { recursive: true });

      fs.writeFileSync(
        path.join(tmpRoot, '.changeset', 'README.md'),
        '# Changesets\n'
      );
      fs.writeFileSync(
        path.join(tmpRoot, '.changeset', 'docs-only.md'),
        '---\n---\n\nInternal tooling note.\n'
      );
      fs.writeFileSync(
        path.join(tmpRoot, '.changeset', 'splatter-controls.md'),
        `---
"@pen-and-paper-games/web": minor
---

Splatter: tap-to-select with 3x3 preview for mobile
`
      );
      fs.writeFileSync(
        path.join(tmpRoot, 'apps', 'web', 'CHANGELOG.md'),
        `# @pen-and-paper-games/web

## 0.1.1

### Patch Changes

- Fix Knight Chase board overflow on mobile viewports
`
      );

      const entries = getWhatsNewEntries({ repoRoot: tmpRoot });
      expect(entries.map((entry) => entry.title)).toEqual([
        'Splatter: tap-to-select with 3x3 preview for mobile',
        'Fix Knight Chase board overflow on mobile viewports',
      ]);
      expect(entries[0]?.gameId).toBe('splatter');
      expect(entries[1]?.gameId).toBe('knight-chase');
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
