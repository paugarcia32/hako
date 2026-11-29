<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg" />
    <img src="docs/brand/logo.svg" alt="Hako" width="180" />
  </picture>
</h1>

Self-hosted app to save, organize and search links, articles, videos, PDFs and other references. Each person who uses it has their own private library.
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
pnpm build        # builds packages, server, web and the extension zips
```

Run `pnpm lint && pnpm typecheck && pnpm test` before every commit.

### Browser extension

```bash
pnpm --filter @hako/extension dev       # Chrome with the extension loaded (dev:firefox for Firefox)
pnpm --filter @hako/extension build     # zips for manual install in apps/extension/.output
```

In Hako, open Settings → _Connect browser extension_ and paste the server URL and key in the extension's settings. To install a build by hand: Chrome → `chrome://extensions` → Developer mode → _Load unpacked_ (`apps/extension/.output/chrome-mv3`); Firefox → `about:debugging` → _Load Temporary Add-on_ (`apps/extension/.output/firefox-mv3/manifest.json`).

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
| `HAKO_JOB_CONCURRENCY` | `2` | Background jobs (page fetches) run at the same time |
| `HAKO_FETCH_ALLOW_PRIVATE` | `false` | `true` lets Hako fetch private/LAN addresses (homelab pages); off by default to block SSRF |
| `HAKO_DB_CACHE_MB` | `256` | Most memory SQLite keeps for pages; raise it past ~140k articles, lower it on a very small server (saves get slower once the search index outgrows it) |
| `HAKO_SIGNUPS` | `closed` | `open` lets anyone who reaches Hako create an account; `closed` leaves it to admins and invites |
| `HAKO_TRUSTED_PROXIES` | (none) | Reverse proxies, as IPs or CIDR ranges separated by commas (e.g. `172.16.0.0/12`); behind them, sign-in limits count each client from `X-Forwarded-For` instead of the proxy as one |

### Users

The first account created in the browser is the admin. Everyone else gets a private library of their own; admins manage the accounts in **Settings → Users**, not what is in them.

- **Add user…** creates an account with a password you share with them.
- **Invite…** makes a link that creates one account and works for 7 days. Hako has no mail server, so send it however you like.
- With `HAKO_SIGNUPS=open`, the sign-in page also offers to create an account. Only do this on an instance that strangers can't reach, or that you mean to share.
- From the same page an admin changes roles, resets passwords, bans someone (signed out, and their API keys stop working until the ban is lifted) or deletes them with their whole library. Hako always keeps one admin who can sign in.

### Locked out?

There is no password reset by email. Reset it from inside the container:

```bash
docker compose -f docker/compose.yaml exec hako hako-admin reset-password
```

(With plain Docker: `docker exec -it <container> hako-admin reset-password`.)

It asks for the new password (or use `--generate` to get a random one) and signs out every session; API keys keep working. With more than one user, name the account: `hako-admin reset-password ana@example.com`.

The same tool lists the users (`hako-admin list-users`), makes someone an admin again (`hako-admin set-role ana@example.com admin`) and changes a login email (`hako-admin change-email [<email>] <new email>`); `hako-admin` alone shows the users and the help. In development: `pnpm --filter @hako/server admin:dev reset-password`.

## Layout

```
apps/server      Hono API, config, logging, error handling; serves the web build in production
apps/web         Vite + React + Tailwind SPA
apps/extension   WXT + React browser extension (Chrome and Firefox, MV3)
packages/config  shared tsconfig + Biome config
packages/core        business rules: services, permissions, activity log, job handlers
packages/db          SQLite connection, Drizzle schema, migrations, repositories
packages/errors      AppError classes shared by every server-side package
packages/extractors  safe page fetching (SSRF guard) and article extraction (Defuddle)
packages/jobs        SQLite-backed background job runner
packages/schemas     zod API contract shared by server and clients
packages/sdk         typed API client used by the web and the extension
docker/          Dockerfile, compose.yaml
docs/            decisions.md
```

Rules for contributors and agents: [CLAUDE.md](CLAUDE.md) and `.claude/skills/`.
