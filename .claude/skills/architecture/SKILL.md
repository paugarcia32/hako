---
name: architecture
description: Hako's code layers and where each kind of code goes. Use before adding a feature, a package, an endpoint, a service, a DB query or a background job, or when unsure which package something belongs in.
---

# Architecture and layers

## The layers

```
apps/web, apps/extension, apps/cli          clients: UI and commands only
        │  HTTP, through packages/sdk
apps/server                                 transport: HTTP routes, MCP, auth, job runner wiring
        │
packages/core                               business rules: services, permissions, activity log
        │
packages/db                                 persistence: Drizzle schema, migrations, repositories
```

Support packages that any server-side layer may use: `schemas` (zod contract), `query` (filter parser), `extractors`, `search`, `jobs`. Clients share `ui`: design tokens and presentational components (plain props, no data fetching). `bench` is a dev-only tool (benchmark library and suites) that may import any server-side package; nothing imports it.

## Import rules

| Package                        | May import                                       | Must never import               |
| ------------------------------ | ------------------------------------------------ | ------------------------------- |
| `apps/web`, `extension`, `cli` | `sdk`, `schemas`, `query`, `ui`                  | `core`, `db`, server code       |
| `apps/server`                  | anything in `packages/`                          | —                               |
| `core`                         | `db`, `schemas`, `query`, `extractors`, `search` | `hono`, anything HTTP, `apps/*` |
| `db`                           | `drizzle-orm`, `better-sqlite3`                  | `core`, `apps/*`                |
| `schemas`, `query`             | `zod` only                                       | everything else                 |
| `ui`                           | React, Tailwind, its own UI deps (Radix, cmdk…)  | `sdk`, `schemas`, any data code |

If you need to break one of these, stop: the code is in the wrong layer.

Lists of items always go through `GET /api/items`; new features that show items save a query, they don't add item endpoints.

## What goes where

**Route handler (`apps/server/src/routes/*`)** — thin:

1. Validate input (zod schema from `schemas`).
2. Check permission level (`requireLevel`).
3. Call one `core` service of the caller's library (`currentServices(c)`) with the `actor`.
4. Return the result as JSON.

No business rules, no SQL, no try/catch for expected errors (the global handler maps them).

```ts
items.post("/", requireLevel("add"), zValidator("json", CreateItemInput), async (c) => {
  const item = await currentServices(c).items.create(currentActor(c), c.req.valid("json"));
  return c.json(item, 201);
});
```

**Service (`packages/core/src/<domain>/<domain>-service.ts`)** — the rules:

- Receives its dependencies (repositories, `enqueue`, clock, logger) in a factory function, not via imports of globals. The container builds one set of services per user (`servicesFor`), each with that user's store and `enqueue`. Instance-wide services (setup, user administration) sit on the container itself (`container.setup`, `container.users`).
- Takes the `actor` on every mutation and writes the activity log.
- Throws `AppError` subclasses for expected failures (`NotFoundError` when a repository returns `undefined`).

```ts
// ItemServiceDeps is declared in core/src/items/models/item-service-deps.ts
export function createItemService(deps: ItemServiceDeps) {
  return {
    async create(actor: Actor, input: CreateItemInput) {
      /* rules here */
    },
  };
}
```

**Repository (`packages/db/src/repositories/*`)** — queries only:

- Returns rows or `undefined`; never throws for "not found", never contains business rules.
- One repository per aggregate (`items`, `projects`, `tags`…). Multi-table writes that must be atomic run inside a transaction here.

**Background jobs** — the handler lives in `core` (it's business logic); `apps/server` only registers it in the runner.

**Models and DTOs** — never declared in routes, services, repositories or components:

- API DTOs: zod schemas in `packages/schemas/src/<domain>/`.
- Domain models: `packages/core/src/<domain>/models/`.
- Persistence types: `packages/db/src/models/`; server-only types: `apps/server/src/models/`; web UI state: `apps/web/src/models/`.

Details in the `code-style` skill.

## Trash, operations and undo

- Item queries go through the live-item helpers (`liveItems` in `db/src/repositories/live-items.ts`); only the trash repository reads trashed rows. A new listing or count endpoint must be added to the trash leak test suite (`apps/server/src/routes/trash-leak.test.ts`).
- Every mutating service runs in `withOperation`, and every new activity action needs invertible `data` and an inverse in the undo service (`core/src/undo/inverses.ts`), or an explicit `notUndoable` entry.
- Delete means move to trash: it needs `reorganize` + Can delete (`requireDelete()` / `assertCanDelete`). Purge, empty trash and undo are web-session only.
- Scheduled jobs reschedule themselves with `JobHandler.next` and a dedupe key, and are enqueued once at startup.

## Agents history

- Every new activity action also needs a describer in `core/src/history/describers.ts`, next to its inverse; both maps are exhaustive and tested.
- Agent history is web-session only: API keys never read operations or activity. Sessions are computed when reading (`OperationsRepository.listAgentPage`), never stored.
- The user's operations can be undone for an hour (toast, Ctrl/Cmd+Z); an agent's at any age from its history, where each inverse's conflict check is what keeps it safe.

## Background jobs

- Every job type is registered with `visibility`. User-visible jobs set a `target` on enqueue, report progress with step codes, and fail with `AppError`s that have stable codes and public `details` (`publicFields`). Add the text for new codes and steps to the web's message map (`apps/web/src/lib/job-messages.ts`).
- Job hooks (`onRetry`, `onCancel`, `onDismiss`) keep the target's domain state in sync; the runner itself never touches domain tables.

## Fetching items

- New ways of reading a site are `SiteAdapter`s in `extractors` (one file per site in `src/sites/`, registered in `site-adapters.ts`, with recorded fixtures). They only use `fetchPage` / `fetchJson`, never `fetch` directly, and never get around bot detection (no solving challenge pages, no crawler User-Agents).
- Fields the user can edit are listed in `items.edited_fields`. A fetch (any strategy) never writes a field that is listed there; a new editable field is added to `EditableField` and to the `fetch_item` rule. Item edits go through `reviseItem` (also used by undo).
- A fetch that works but brings nothing useful is `limited` with a reason (`generic_page`, `login_wall`, `challenge_page`), not `ok` and not `failed`. Detection lives in `assessPage`; new placeholder pages get a fixture there.

## Tags

- Tags are looked up by `name_key` (case-insensitive); never compare tag names directly. Tags created by API keys start as `suggested`; only the web session confirms or rejects them.

## Images and files

- Files live under `/data/assets/<assetId>/` with a row in `assets`, written by the `AssetStore` in `core` (never by routes). An asset never changes: a new image is a new asset, so its URL can be cached forever. Never delete an asset's files directly: point the item away from it (`items.setImage`) and let `sweep_assets` remove it after the undo window.
- Images from the web are fetched only through `fetchImage` (same SSRF guard as pages, raster types only) and always go through `processImage` (sharp) before they are stored.
- A file is an item with `type = 'file'` and no URL; its original bytes are a `file` asset (`/data/assets/<assetId>/file`). Link code reads the URL only for links (`item.url` is optional): check `item.url` before using it, never assume it. Dedupe files by `assets.sha256`, links by `url_normalized` (partial unique index, links only).
- Uploads go through `FileService` (`core/src/files`), which checks the size with `assertMaxBytes` and the content with `sniffFileKind` before anything is written. Reading text and pages is the `process_file` job; scanned pages and images get `ocr_file`. Both read through `AssetStore.readFile`.
- Table rebuilds in migrations are safe only because `runMigrations` turns foreign keys off around them; a new migration that rebuilds a table needs nothing else, but test that its children survive (see `file-upload-migration.test.ts`).

## Account

- Account actions (password, email, sessions) are web-session only. `hako-admin` (`apps/server/src/admin/`) is the only path that changes credentials outside HTTP; it is a server tool that talks to the database, not the SDK CLI. Session tokens never leave `session-manager.ts`.

## MCP

- `/mcp` (`apps/server/src/routes/mcp.ts`) only accepts API keys. Each tool is a file in `src/mcp/tools/` made with `defineTool` (level, zod input from `schemas`, calls to `core` services only), listed in `create-mcp-server.ts`: no business rules there.
- Tools answer with text only (some clients ignore the rest). Anything saved goes through `savedContent`, and one-line fields through `oneLine`. Never log a tool's arguments.
- Long texts are read with `items.read`: an outline first, then sections or PDF pages. A new tool that returns text has a size limit and says how to go on.
- A new tool needs a case for other users' data (and trash, if it reads items) in `routes/mcp.test.ts`.

## Notes

- Notes have an author. The user's note (one per item) is user-only; API keys only add notes, never edit or delete them. Note text is indexed as `chunks` with a `note_id`: code that replaces an item's content chunks (`replaceForItem`) never touches note chunks.

## Related items

- Related items are computed on request from the FTS index (`core/src/search/related-item-ids.ts` → `search.relatedItemIds`); nothing is stored. The item's key words (`keyTerms`) are the ones other items have but few documents do, so the query only reads short posting lists.

## Feeds

- Feed entries are not items: never join them into item lists, search or counts. Saving an entry goes through the item service's create path (`saveUrl` in `core/src/items/save-url.ts`).
- Network access for feeds goes through `fetchFeed` (same SSRF guard as `fetchPage`). Feed HTML is turned into plain text in `extractors`; no raw HTML is stored.

## Composition

`apps/server/src/container.ts` is the only place that creates the DB, repositories, services and the logger, and wires them together. Tests build their own container with a temp DB.

## Adding something new — checklist

1. Contract first: zod schema in `schemas`.
2. Migration + repository in `db`.
3. Service in `core`, with unit tests.
4. Route in `server`, with an API test.
5. SDK method, then UI.
