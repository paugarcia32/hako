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
