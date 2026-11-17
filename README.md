# Hako

Self-hosted, single-user app to save, organize and search links, articles, videos, PDFs and other references.
One Docker image, one Node process, SQLite, all state in `/data`.

## Requirements

- Node.js 24 (`.nvmrc`)
- pnpm 11 (`corepack enable` picks the version from `package.json`)
- Docker (optional, for the image)

## Development

```bash
pnpm install
pnpm dev          # server on :3000 (watch) + web on :5173 (proxies /api to the server)
```

Open http://localhost:5173. In dev the database lives in `./data/hako.db` (see `apps/server/.env.development`).

```bash
pnpm lint         # Biome (pnpm lint --write to fix)
pnpm typecheck
pnpm test         # Vitest, all packages
pnpm build        # builds packages, server and web
```

Run `pnpm lint && pnpm typecheck && pnpm test` before every commit.

## Docker

```bash
docker compose -f docker/compose.yaml up -d --build
```

Serves the app on http://localhost:3000 and stores everything in `./data` (mounted at `/data`).
The container runs as uid 1000: on Linux, make sure `./data` is writable by that user.

| Variable         | Default |                                                              |
| ---------------- | ------- | ------------------------------------------------------------ |
| `HAKO_DATA_DIR`  | `/data` | SQLite database and (later) assets                           |
| `HAKO_PORT`      | `3000`  | HTTP port                                                    |
| `HAKO_LOG_LEVEL` | `info`  | `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent` |

## Layout

```
apps/server      Hono API, config, logging, error handling; serves the web build in production
apps/web         Vite + React + Tailwind SPA
packages/config  shared tsconfig + Biome config
packages/core    business rules (for now, only the error classes)
packages/db      SQLite connection, Drizzle migrations
docker/          Dockerfile, compose.yaml
docs/            decisions.md
```

Rules for contributors and agents: [CLAUDE.md](CLAUDE.md) and `.claude/skills/`.
