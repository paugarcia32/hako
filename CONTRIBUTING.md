# Contributing to Hako

Thanks for helping. Bug reports, ideas and pull requests are all welcome.

## Before you start

- For anything bigger than a small fix, open an issue first so we can agree on the approach.
- Security problems go through [SECURITY.md](SECURITY.md), not public issues.

## Setup

Node.js 24 (`.nvmrc`) and pnpm 11 (`corepack enable`).

```bash
pnpm install
pnpm dev          # server on :3000 + web on :5173
```

Before every push:

```bash
pnpm lint && pnpm typecheck && pnpm test
```

## How the code is organised

[CLAUDE.md](CLAUDE.md) has the rules that always apply (layers, errors, logging, tests, database, TypeScript style), and `.claude/skills/` and `docs/` go into detail. In short:

- `apps/*` → `packages/core` → `packages/db`; dependencies only point down.
- Every change in behaviour comes with tests; every bug fix starts with a failing test. Real SQLite, no network.
- Strict TypeScript, no `any`, no default exports, `kebab-case.ts` files, types in `models/` folders.
- Almost no comments: names explain the what. Decisions not covered by a plan go in `docs/decisions.md`.

## Pull requests

1. Branch from `main` and keep the PR to one change.
2. CI (`lint`, `typecheck`, `test`) must pass and a maintainer must approve it.
3. PRs are squash-merged, so the PR title becomes the commit: short, in the imperative ("Add tag merging").

By contributing you agree that your work is released under the [AGPL-3.0](LICENSE).
