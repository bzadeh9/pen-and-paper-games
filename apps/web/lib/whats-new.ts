import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { games } from '@/config/games';

export type UpdateKind = 'game' | 'feature' | 'fix';

export interface WhatsNewEntry {
  id: string;
  title: string;
  summary?: string;
  highlights?: string[];
  date?: string;
  version?: string;
  kind: UpdateKind;
  gameId?: string;
  gameName?: string;
  gameHref?: string;
}

const WEB_PACKAGE_NAME = '@pen-and-paper-games/web';

/**
 * Patterns matching internal, repo-chore, or work-in-progress entries that
 * should never surface in the user-facing "See what's new" feed.
 */
const INTERNAL_COMMIT_PATTERNS: RegExp[] = [
  /^merge\b/i,
  /^\[wip\]/i,
  /\bagents\.md\b/i,
  /\breadme(?:\.md)?\b/i,
  /\bmultiplayer implementation plan\b/i,
  /\bpackage-lock\.json\b/i,
  /\beas\.json\b/i,
  /\bvercel deployment\b/i,
  /^formatted$/i,
  /^initial plan$/i,
  /^update (?:header|page)\.tsx$/i,
  /^create games page component$/i,
  /^issue \d+\b/i,
  /\b(?:ci|eslint|prettier|vitest|turbo|changeset|linting issues)\b/i,
];

interface GameAlias {
  id: string;
  name: string;
  href: string;
  patterns: RegExp[];
}

const GAME_ALIASES: GameAlias[] = buildGameAliases();

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildGameAliases(): GameAlias[] {
  const extraAliases: Record<string, string[]> = {
    scribbl: ['Scribble', 'Scribbl', 'Canvas'],
    'bee-game': ['Virtue Chase', 'Bee Game'],
    'maze-game': ['Ayyam-i-Ha Maze', 'Maze game'],
    'hide-and-seek': ['Hide & Seek', 'Hide and Seek'],
    'flower-hop': ['Flower Hop'],
    'virtue-memory': ['Virtue Memory'],
    'stained-glass': ['Stained Glass', 'Reverse Stained Glass'],
    'hold-the-line': ['Hold The Line', 'Hold the Line'],
    'ultimate-tic-tac-toe': ['Ultimate Tic-Tac-Toe', 'Ultimate Tic Tac Toe'],
    'abbee-and-dot': ['Abbee & Dot', 'Abbee and Dot', 'Ayyam-i-Ha category'],
  };

  return games
    .map((game) => {
      const names = new Set<string>([
        game.name,
        ...(extraAliases[game.id] ?? []),
      ]);
      const patterns = Array.from(names)
        .sort((a, b) => b.length - a.length)
        .map((alias) => new RegExp(`\\b${escapeRegExp(alias)}\\b`, 'i'));

      return {
        id: game.id,
        name: game.name,
        href: game.href,
        patterns,
      };
    })
    .sort((a, b) => b.name.length - a.name.length);
}

export function matchGameFromText(
  text: string
): Pick<WhatsNewEntry, 'gameId' | 'gameName' | 'gameHref'> {
  const normalized = text.replace(/&amp;/g, '&');
  for (const alias of GAME_ALIASES) {
    if (alias.patterns.some((pattern) => pattern.test(normalized))) {
      return {
        gameId: alias.id,
        gameName: alias.name,
        gameHref: alias.href,
      };
    }
  }
  return {};
}

export function classifyUpdateKind(
  title: string,
  bump?: 'major' | 'minor' | 'patch'
): UpdateKind {
  const trimmed = title.trim();
  if (
    /^(?:feat:\s*)?(?:add|build|implement|introduce)\b/i.test(trimmed) &&
    (/\bgame\b/i.test(trimmed) || Boolean(matchGameFromText(trimmed).gameId)) &&
    !/\b(?:search|filter|icon|palette|mode|plan|feature|whats?\s*new)\b/i.test(
      trimmed.split(':')[0] ?? ''
    )
  ) {
    // Distinguish adding a brand-new game from adding a feature to an existing game
    if (
      /^(?:feat:\s*)?(?:add|build)\s+(?:new\s+game[:\s]+)?['"]?[a-z0-9\s&-]+['"]?(?:\s+game\b|\s+to\b|\s+with\b|\s+finger-counting\b|\s+two-player\b|$)/i.test(
        trimmed
      ) &&
      !/\b(?:search|filtering|icons|palette|advanced mechanics|what'?s new|feature)\b/i.test(
        trimmed
      )
    ) {
      return 'game';
    }
  }

  if (
    bump === 'patch' ||
    (bump === undefined &&
      (/^(?:fix|bugfix|hotfix|resolve)\b/i.test(trimmed) ||
        /\bfix(?:ed)?\s+(?:bug|issue|overflow|soft-lock)\b/i.test(trimmed)))
  ) {
    return 'fix';
  }

  return 'feature';
}

function cleanTextLine(line: string): string {
  return line
    .replace(/&amp;/g, '&')
    .replace(/\s+\(#\d+\)(?:\s*\(#\d+\))*$/g, '')
    .replace(/^(?:feat|fix|chore|refactor|perf|style|docs):\s*/i, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

export interface ParsedChangeset {
  packages: Record<string, 'major' | 'minor' | 'patch'>;
  title: string;
  summary?: string;
  highlights: string[];
}

export function parseChangesetMarkdown(raw: string): ParsedChangeset | null {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;

  const [, frontmatter, body] = match;
  const packages: Record<string, 'major' | 'minor' | 'patch'> = {};

  for (const line of frontmatter.split(/\r?\n/)) {
    const pkgMatch = line.match(
      /^\s*["']?([^"':]+)["']?\s*:\s*(major|minor|patch)\s*$/
    );
    if (pkgMatch) {
      packages[pkgMatch[1].trim()] = pkgMatch[2] as 'major' | 'minor' | 'patch';
    }
  }

  // Empty changesets are strictly for docs/tooling per repo convention
  if (Object.keys(packages).length === 0) {
    return null;
  }

  const parsedBody = parseMarkdownBody(body);
  if (!parsedBody) return null;

  return {
    packages,
    ...parsedBody,
  };
}

function parseMarkdownBody(
  body: string
): Omit<ParsedChangeset, 'packages'> | null {
  const lines = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) return null;

  const title = cleanTextLine(lines[0].replace(/^#+\s*/, ''));
  if (!title) return null;

  const paragraphs: string[] = [];
  const highlights: string[] = [];

  for (const line of lines.slice(1)) {
    // Skip section subheadings like "**Changes:**" or "**Impact:**"
    if (/^(?:\*\*[^*]+:\*\*|#+ .*|[A-Za-z ]+:)$/.test(line)) {
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const bullet = cleanTextLine(line.replace(/^[-*]\s+/, ''));
      // Filter purely internal test/refactor bullets from user-facing release notes
      if (
        bullet &&
        !/^(?:added?|updated?|comprehensive)\s+(?:unit\s+)?tests?\b/i.test(
          bullet
        )
      ) {
        highlights.push(bullet);
      }
    } else {
      const cleaned = cleanTextLine(line);
      if (cleaned) {
        paragraphs.push(cleaned);
      }
    }
  }

  return {
    title,
    summary: paragraphs[0],
    highlights: highlights.slice(0, 4),
  };
}

export function parseChangelogMarkdown(raw: string): WhatsNewEntry[] {
  const entries: WhatsNewEntry[] = [];
  const versionBlocks = raw.split(/^##\s+/m).slice(1);

  for (const block of versionBlocks) {
    const lines = block.split(/\r?\n/);
    const version = lines[0]?.trim();
    if (!version) continue;

    let currentBump: 'major' | 'minor' | 'patch' = 'minor';
    let itemBuffer: string[] = [];
    let itemIndex = 0;

    const flushItem = () => {
      if (itemBuffer.length === 0) return;
      const rawItem = itemBuffer
        .join('\n')
        .replace(/^(?:[a-f0-9]{7,}:\s*)/i, '');
      const parsed = parseMarkdownBody(rawItem);
      itemBuffer = [];
      if (!parsed) return;

      itemIndex += 1;
      const gameInfo = matchGameFromText(
        `${parsed.title} ${parsed.summary ?? ''}`
      );
      entries.push({
        id: `changelog-${version}-${itemIndex}`,
        version,
        title: parsed.title,
        summary: parsed.summary,
        highlights:
          parsed.highlights.length > 0 ? parsed.highlights : undefined,
        kind: classifyUpdateKind(parsed.title, currentBump),
        ...gameInfo,
      });
    };

    for (const line of lines.slice(1)) {
      const sectionMatch = line.match(/^###\s+(Major|Minor|Patch)\s+Changes/i);
      if (sectionMatch) {
        flushItem();
        currentBump = sectionMatch[1].toLowerCase() as
          | 'major'
          | 'minor'
          | 'patch';
        continue;
      }

      if (/^-\s+/.test(line)) {
        flushItem();
        itemBuffer.push(line.replace(/^-\s+/, ''));
      } else if (itemBuffer.length > 0) {
        itemBuffer.push(line);
      }
    }

    flushItem();
  }

  return entries;
}

export function isUserFacingCommitSubject(subject: string): boolean {
  const trimmed = subject.trim();
  if (!trimmed) return false;
  if (INTERNAL_COMMIT_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return false;
  }

  const cleaned = cleanTextLine(trimmed);
  return cleaned.length >= 12;
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'at',
  'be',
  'by',
  'for',
  'from',
  'in',
  'into',
  'of',
  'on',
  'or',
  'the',
  'to',
  'when',
  'with',
]);

function significantTokens(title: string): string[] {
  return normalizeTitleKey(title)
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function titlesOverlap(a: string, b: string): boolean {
  const keyA = normalizeTitleKey(a);
  const keyB = normalizeTitleKey(b);
  if (!keyA || !keyB) return false;
  if (keyA === keyB) return true;
  if (keyA.length >= 20 && keyB.includes(keyA)) return true;
  if (keyB.length >= 20 && keyA.includes(keyB)) return true;

  const tokensA = significantTokens(a);
  const tokensB = significantTokens(b);
  if (tokensA.length >= 4 && tokensB.length >= 4) {
    const setB = new Set(tokensB);
    const shared = tokensA.filter((token) => setB.has(token)).length;
    const minLen = Math.min(tokensA.length, tokensB.length);
    if (shared / minLen >= 0.7) {
      return true;
    }
  }

  return false;
}

function findRepoRoot(startDir: string): string {
  let current = startDir;
  for (let depth = 0; depth < 6; depth += 1) {
    if (
      fs.existsSync(path.join(current, 'pnpm-workspace.yaml')) ||
      fs.existsSync(path.join(current, '.changeset'))
    ) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return startDir;
}

function getFileGitDate(
  repoRoot: string,
  relativeFilePath: string
): string | undefined {
  try {
    const output = execFileSync(
      'git',
      ['log', '-1', '--format=%cs', '--', relativeFilePath],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }
    ).trim();
    return output || undefined;
  } catch {
    return undefined;
  }
}

interface GitCommitRecord {
  hash: string;
  date: string;
  subject: string;
}

function readGitCommitHistory(
  repoRoot: string,
  maxCommits = 60
): GitCommitRecord[] {
  try {
    const output = execFileSync(
      'git',
      ['log', `-n`, String(maxCommits), '--format=%h|%cs|%s'],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }
    );

    return output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [hash, date, ...subjectParts] = line.split('|');
        return {
          hash: hash ?? '',
          date: date ?? '',
          subject: subjectParts.join('|'),
        };
      })
      .filter((commit) => Boolean(commit.hash && commit.subject));
  } catch {
    return [];
  }
}

export interface LoadWhatsNewOptions {
  repoRoot?: string;
  limit?: number;
}

/**
 * Automatically collects user-facing updates at build / server render time from:
 * 1. Pending `.changeset/*.md` files (every PR adds one per repo workflow)
 * 2. Released `apps/web/CHANGELOG.md` sections (created by `changesets/action`)
 * 3. Recent user-facing git commits (fills in historical updates without manual upkeep)
 */
export function getWhatsNewEntries(
  options: LoadWhatsNewOptions = {}
): WhatsNewEntry[] {
  const repoRoot = options.repoRoot ?? findRepoRoot(process.cwd());
  const limit = options.limit ?? 15;
  const collected: WhatsNewEntry[] = [];

  // 1. Read pending changeset files
  const changesetDir = path.join(repoRoot, '.changeset');
  if (fs.existsSync(changesetDir)) {
    const files = fs
      .readdirSync(changesetDir)
      .filter(
        (file) => file.endsWith('.md') && file.toLowerCase() !== 'readme.md'
      );

    for (const file of files) {
      const slug = file.replace(/\.md$/i, '');
      const fullPath = path.join(changesetDir, file);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const parsed = parseChangesetMarkdown(raw);
      if (!parsed) continue;

      const bump =
        parsed.packages[WEB_PACKAGE_NAME] ?? Object.values(parsed.packages)[0];
      const relPath = path.join('.changeset', file);
      const gitDate = getFileGitDate(repoRoot, relPath);
      const statDate = fs.statSync(fullPath).mtime.toISOString().slice(0, 10);

      const gameInfo = matchGameFromText(
        `${parsed.title} ${parsed.summary ?? ''}`
      );

      collected.push({
        id: `changeset-${slug}`,
        title: parsed.title,
        summary: parsed.summary,
        highlights:
          parsed.highlights.length > 0 ? parsed.highlights : undefined,
        date: gitDate ?? statDate,
        kind: classifyUpdateKind(parsed.title, bump),
        ...gameInfo,
      });
    }
  }

  // 2. Read apps/web/CHANGELOG.md if present (populated automatically on release)
  const changelogCandidates = [
    path.join(repoRoot, 'apps', 'web', 'CHANGELOG.md'),
    path.join(repoRoot, 'CHANGELOG.md'),
  ];
  for (const changelogPath of changelogCandidates) {
    if (fs.existsSync(changelogPath)) {
      const raw = fs.readFileSync(changelogPath, 'utf8');
      for (const entry of parseChangelogMarkdown(raw)) {
        if (
          !collected.some((existing) =>
            titlesOverlap(existing.title, entry.title)
          )
        ) {
          collected.push(entry);
        }
      }
    }
  }

  // 3. Backfill with user-facing git commits so every merged PR is automatically represented
  const commits = readGitCommitHistory(repoRoot);
  for (const commit of commits) {
    if (!isUserFacingCommitSubject(commit.subject)) continue;
    const cleanedTitle = cleanTextLine(commit.subject);
    if (!cleanedTitle) continue;

    // If an entry already exists with a matching title (e.g. from a changeset),
    // enrich its date if missing and skip adding a duplicate.
    const existing = collected.find((entry) =>
      titlesOverlap(entry.title, cleanedTitle)
    );
    if (existing) {
      if (!existing.date && commit.date) {
        existing.date = commit.date;
      }
      continue;
    }

    const gameInfo = matchGameFromText(cleanedTitle);
    collected.push({
      id: `commit-${commit.hash}`,
      title: cleanedTitle,
      date: commit.date || undefined,
      kind: classifyUpdateKind(cleanedTitle),
      ...gameInfo,
    });
  }

  // Sort newest first by ISO date (YYYY-MM-DD), preserving stable order for ties
  collected.sort((a, b) => {
    const dateA = a.date ?? '0000-00-00';
    const dateB = b.date ?? '0000-00-00';
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA);
    }
    return 0;
  });

  return collected.slice(0, limit);
}
