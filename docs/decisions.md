# Decisions

One line per decision not covered by a plan: what + why. Newest last.

- **2026-11-17** — Workspace packages export TS sources under the `@hako/source` condition (used by dev, tests and typecheck) and `dist/` by default (used in production): no build step during development, plain Node in production.
- **2026-11-17** — Packages and server are compiled with `tsc` (no bundler); Docker uses `pnpm deploy --legacy` to get a prod-only `node_modules`. Keeps `import.meta.url` paths (migrations, package.json) working unchanged.
- **2026-11-17** — `pnpm lint` runs Biome once from the root instead of through Turborepo: Biome is fast and whole-repo, and it avoids per-package Biome installs.
- **2026-11-17** — Shared Biome config is `packages/config/biome.shared.json` (not `biome.json`), because Biome rejects nested root configs.
- **2026-11-17** — Server dev uses `node --watch --import tsx` instead of `tsx watch`: `tsx watch` hangs silently when run by Turborepo on Windows.
- **2026-11-17** — `better-sqlite3` builds are disabled in `allowBuilds`: v13 ships prebuilt binaries (incl. linux x64/arm64), and allowing its build makes pnpm run `node-gyp`, which needs Python/C++.
- **2026-11-17** — The initial migration is `SELECT 1;`: Drizzle's migrator fails on a migration without statements, and plan 01 has no tables yet.
- **2026-11-17** — Unknown routes return `route_not_found` (404); unexpected errors return `internal_error` (500).
- **2026-11-17** — Production web build is located relative to the server build (`apps/web/dist`), so no extra config variable is needed.
- **2026-11-17** — Kept pnpm's default `minimumReleaseAge` supply-chain policy; pinned `@hono/node-server` to 2.1.8 instead of excluding the newer 2.1.9.
- **2026-11-17** — Code-style rules (types only in models folders, no `any`, `unknown`/`null` only where needed, no comments by default) live in the `code-style` skill; `packages/schemas` was created early so the web app can use `HealthResponse` instead of its own type.
- **2026-11-17** — Biome does not check Markdown: its formatter breaks the skills' YAML frontmatter.
- **2026-11-17** — API key levels are stored as the Better Auth key's permissions `{ hako: [level] }`; the cumulative check (`reorganize` ⊃ `add` ⊃ `read`) lives in `core` (`hasLevel`), so Better Auth only stores the level.
- **2026-11-17** — Keys are created server-side with `userId` after resolving the session: Better Auth rejects `permissions` on calls that carry request headers. Better Auth's per-key rate limit is off (its default is 10 requests/day).
- **2026-11-17** — Managing API keys (`/api/api-keys`) needs the web session; a key, even `reorganize`, gets 403 `session_required`, so a leaked key cannot mint more.
- **2026-11-17** — Auth rate limits are stored in the DB (`rate_limit` table): survive restarts and keep tests isolated (Better Auth's memory store is module-global).
- **2026-11-17** — The rate-limit client IP is the socket address, passed to Better Auth in `x-hako-client-ip` (any client value is dropped). Trusting `X-Forwarded-For` would let a client rotate it to dodge the limit; behind a reverse proxy all clients share the proxy's bucket, fine for one user.
- **2026-11-17** — `/api/auth/*` keeps Better Auth's own error body (`{ code, message }`); the web parses both shapes (`ApiErrorBody`).
- **2026-11-17** — Auth runs before routing, so an unknown `/api` path answers 401 to anonymous callers and 404 only once signed in.
- **2026-11-17** — Better Auth's internal logs go to pino as `component: "better-auth"` instead of its console logger.
- **2026-11-17** — `pnpm --filter @hako/server auth:schema` regenerates `packages/db/src/schema/auth.ts` with the Better Auth CLI; it builds the dependencies first because the CLI's loader (jiti) ignores the `@hako/source` condition. Run `pnpm lint --write` and `db:generate` afterwards.
- **2026-11-17** — `apps/server` typechecks with `declaration: false` like its build: Better Auth's inferred types are not nameable in `.d.ts`, and an app emits none.
- **2026-11-17** — Until `packages/sdk` exists, the web calls the API only from `apps/web/src/api/` (marked `TODO(sdk)`), and switches its two pages with a small `useAppPath` hook instead of a router (`TODO(router)`).
- **2026-11-17** — In dev, `HAKO_BASE_URL` is Vite's origin (`http://localhost:5173`), since that's the origin the browser sends through the proxy.
- **2026-11-17** — `PATCH /api/items/:id` accepts `projectId: null` to clear the project (omitted = unchanged). This is the one allowed `null` outside DB columns: it exists only in `UpdateItemInput`, and the route maps it to `{ kind: "clear" }` before calling `core`.
- **2026-11-17** — Services are synchronous (better-sqlite3); atomic multi-table changes go through `Store.transaction(work)` in `db`, which passes repositories bound to the transaction. SQL stays in `db`, `core` decides what shares a transaction (activity rows included).
- **2026-11-17** — Saving an already-saved URL returns the existing item unchanged (any `projectId`/`tags` in the request are ignored), so an `add` key can never modify an existing item.
- **2026-11-17** — Levels are checked on routes (`requireLevel`) and again in services (`assertLevel`), so future callers (MCP, jobs) get the same rules.
- **2026-11-17** — `GET /api/items?tag=` takes the tag name (unique, and what clients send in `tags`); web tag pages use the name in the URL.
- **2026-11-17** — Activity rows for updates store `{ field: { from, to } }`, omitting an absent side (a cleared project has no `to`). An update that changes nothing writes no row and keeps `updated_at`.
- **2026-11-17** — Project names are unique case-insensitively through a unique index on `lower(name)`.
- **2026-11-17** — Item list cursors are base64url `<createdAtMs>:<id>`, ordered by `created_at DESC, id DESC`, so items saved in the same millisecond still page correctly.
- **2026-11-17** — In the web, "All" lists every item, archived ones included.
- **2026-11-17** — Web routes are code-based TanStack Router routes (no file-based plugin or generated route tree): there are only a handful.
- **2026-11-17** — `@tanstack/react-query` is pinned to 5.107.1 to respect `minimumReleaseAge` (5.108.0 was released the same day).
