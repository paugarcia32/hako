# Hako

Self-hosted app to save, organize and search links, articles, videos, PDFs and other references. Each user has a private library. One Docker image, one Node process, SQLite, all state in `/data`.

## Commands

- `pnpm dev` — server + web in watch mode
- `pnpm test` — all tests (Vitest)
- `pnpm typecheck` / `pnpm lint` (Biome; `pnpm lint --write` to fix)
- `pnpm bench [suite] [--plans]` — query benchmarks on a 100k-item library (`packages/bench`, see `docs/database.md` → Measuring)
- Run `pnpm lint && pnpm typecheck && pnpm test` before every commit. Never commit with failures.

## Rules that always apply

- **Layers** (details in the `architecture` skill): `apps/*` → `packages/core` → `packages/db`. Dependencies only point downward. HTTP routes never query the DB; `core` never imports Hono; clients (web, extension, mobile, CLI) only use the API through `packages/sdk`.
- **Errors**: throw the `AppError` subclasses from `@hako/core/errors`; never return error objects or swallow errors. See the `error-handling` skill.
- **Logs**: use the injected pino logger, never `console.*`. Never log passwords, API keys, session tokens or item content. See the `logging` skill.
- **Tests**: every change to behaviour comes with tests; every bug fix starts with a failing test. Real SQLite in tests, no network. See the `testing` skill.
- **Database**: tables, migrations, repository queries, transactions and job handlers follow `docs/database.md` (BCNF, keys, CHECKs, naming, migrations, queries, transactions). See the `database` skill. Always: one transaction per user action and no `await` inside it; new list and poll queries get a plan test; every migration gets a test; measure with `pnpm bench` before calling a query slow or fast, or optimizing it.
- **Libraries**: a user's data is only read and written through that user's store (`stores.forUser`), and every query on a table with `user_id` filters by it. `stores.all` is only for the jobs runner, housekeeping jobs and the admin CLI (`docs/database.md` → Libraries).
- **Validation** happens at the edges (HTTP input, env config, job payloads, external data) with zod. Inside `core`, types are trusted.
- **TypeScript**: strict, ESM, no default exports, named files in `kebab-case.ts`. No `any`, ever. `unknown` and `null` only where strictly necessary (see the `code-style` skill).
- **Models and DTOs**: every `type`/`interface` lives in a models folder (`schemas` for API DTOs, `<pkg>/src/models/` or `core/src/<domain>/models/` for the rest). Routes, services, repositories and components import types; they never declare them. See the `code-style` skill.
- **Reuse**: before writing a helper, search for one that already exists and import it. The same logic in two places moves to the one layer that owns it. Never copy a helper into a second file. See the `code-style` skill.
- **Comments**: none by default; names explain the _what_. Only a one-line _why_ that stops a wrong "fix", a contract the signature can't show, an example or meaning the name can't give (`"today, 11:36"`), or a `TODO(<topic>)`. No history, measurements or explanations: those go in `docs/`. See the `code-style` skill.
- **Scope**: implement what the current plan asks. Leave `TODO(<topic>)` for anything else; don't add features "while you're there".
- **Decisions** not covered by a plan go in `docs/decisions.md` (one line: what + why).
