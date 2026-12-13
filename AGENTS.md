# Agent Instructions

Guidance for AI coding agents working in this repository.

## Change workflow (required)

Every change must end with a changeset and a pull request. Changes are reviewed on the live preview
environment that is deployed for each PR, so work that is uncommitted or only on a local branch cannot
be reviewed.

- Open the PR automatically as soon as the change is implemented and verified. **Do not ask** whether to
  commit, push, or open a PR, and never end a turn with unpushed changes.
- Follow-up changes go in a new PR (stacked on the earlier PR's branch if that PR is still open), not as
  uncommitted edits.
- Finish by sharing the PR link with the user.

1. **Branch** – Create a descriptive feature branch from `develop` (e.g. `stained-glass-winner-overlay`). Never commit directly to `develop` or `main`.
2. **Changeset** – Add a changeset file in `.changeset/` describing the change:
   - Run `pnpm changeset`, or create `.changeset/<short-kebab-name>.md` manually:
     ```md
     ---
     "@pen-and-paper-games/web": minor
     ---

     Short, user-facing description of the change.
     ```
   - Use `patch` for bug fixes, `minor` for new features or behaviour changes, `major` for breaking changes.
   - For docs/tooling-only changes that don't affect any package, add an empty changeset (`pnpm changeset --empty`).
   - Changeset files must be committed; the Release workflow (`changesets/action`) relies on them.
3. **Verify** – Run the relevant checks in `apps/web` before committing: `npx eslint <changed paths>` and `npx vitest run <area>` (add or update tests for new behaviour).
4. **Commit & push** – Commit with a clear message and push the branch to `origin`.
5. **Pull request** – Open a PR against `develop` (`gh pr create --base develop`) with a summary of what changed and why. If the work builds on another open PR, stack it on that PR's branch and say so in the description.
