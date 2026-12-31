# Database conventions

Hako stores everything in one SQLite file. The schema is defined with Drizzle in `packages/db/src/schema/`, and the SQL migrations live in `packages/db/migrations/`. Follow these rules for every new table or column, and for every change to an existing one. Decisions that only explain one case go in `docs/decisions.md`.

## Normal form

The schema is in **BCNF**: every column depends on the key, the whole key and nothing but the key. Most tables have a surrogate `id` plus a `UNIQUE` on the natural key, so the overlapping candidate keys that separate BCNF from 3NF do not come up.

- Don't copy a value that another table already holds. Read it with a join instead. For example, the actor of an activity row or a deletion is `operations.actor`, reached through `operation_id`.
- Don't store the same fact twice in different shapes. A hand-written title is `title_source = 'user'`, and nothing else records it.
- Before adding a column, ask what it depends on. If the answer is another non-key column, the column belongs in another table, or it should be computed when read.

### Deliberate exceptions

A derived value may be stored when an index or a frequent query needs it. Each exception is listed here, and every pair of columns that could disagree has a CHECK.

| Column | Derived from | Why it is stored | Guard |
|---|---|---|---|
| `items/feed_entries/import_entries.url_normalized` | `url` | Unique index and deduplication | Written only through `normalizeUrl` |
| `tags.name_key` | `name` | Case-insensitive uniqueness (SQLite `lower()` only folds ASCII) | Written only through `tagNameKey` |
| `item_content.word_count` | `content_md` | Lists don't recount the words | Written together with `content_md` |
| `items/projects.deleted_at` | `deletion_id → deletions.created_at` | Partial indexes `WHERE deleted_at IS NULL` | `*_trashed_check` |
| `items.archived_at` | `status` | When an item was archived | `items_archived_check` |
| `operations.session_id` | The actor's previous operation and the session gap setting | The history pages sessions without windowing every operation | Set by `operations.insert`; `recomputeSessions` when the gap changes |
| `operations.actor_name`, `notes.author_name` | The API key's name | Kept after the key is deleted (history) | None needed |

JSON columns that break 1NF on purpose are listed under [JSON](#json).

## Keys

- **Primary key**: `id text`, a UUID v7 from `runtime.newId()`. It is time-ordered, so inserts land at the end of the index, and it says nothing about the row. Never build ids by hand outside tests.
- **Exceptions**:
  - `chunks.id` is an integer, because the `chunks_fts` external-content index needs a stable integer rowid.
  - Join and child tables that are only a pair use a composite primary key (`item_tags`, `file_text`, `tag_duplicate_dismissals`).
- **Natural keys** (a URL, a name, a guid) get a `UNIQUE` index, never the primary key. Soft-deletable tables make that index partial (`WHERE deleted_at IS NULL`) so a trashed name can be reused.

## Foreign keys

- Every reference to another row is a foreign key, and every foreign key has an index. When a parent row is deleted, SQLite scans any child table that has no index on the foreign key column.
- Choose `ON DELETE` deliberately, and write it in the schema even when it is the default:
  - `cascade`: the child belongs to the parent (an item's content, chunks, notes, tags, assets).
  - `set null`: an optional pointer that survives without its target (`items.project_id`, `feeds.destination_project_id`, `feed_entries.item_id`).
  - `no action`: history that must not lose its parent (`operation_id`, `deletion_id`).
- **No foreign key, on purpose**:
  - Polymorphic targets that outlive what they point at: `jobs.target_kind`/`target_id` and `activity_log.target_kind`/`target_id`.
  - Actor refs: `"user"` (the library's own user), `"system"`, `"apiKey:<id>"` (pointing into Better Auth's `apikey` table) or `"feed:<id>"`. Their shape is checked with `isActorRef` (`db/src/schema/actor-ref-check.ts`).
  - `import_entries.item_id`, which stays as a record of what was imported after the item is purged.
  - `items_fts_rows.item_id`: the FTS triggers keep it, and a cascade could run before them.

## Libraries

Each user has a private library, and nothing is shared between libraries.

- **Owner column**: the root tables have `user_id` (a foreign key to `user`, `ON DELETE cascade`): `items`, `projects`, `tags`, `smart_views`, `feeds`, `imports`, `exports`, `operations`, `assets` and `user_settings`. `jobs.user_id` is null for the instance's own housekeeping (sweepers, cleanups). The other tables reach their owner through their parent and have no column of their own (BCNF): `deletions` and `activity_log` through `operations`, `feed_entries` through `feeds`, and the item's children through `items`. `assets` keeps its own because `item_id` is null while an upload is pending.
- **Scope**: repositories are created for a `LibraryScope`. `stores.forUser(userId)` filters every query by the owner and writes the owner on every insert. `stores.all` spans every library: it is only for the jobs runner, the housekeeping jobs and the admin CLI, and writing a library's row through it throws. Core services get one user's store and never see the scope.
- **Natural keys** are unique within a library: `(user_id, url_normalized)`, `(user_id, name_key)`, `(user_id, lower(name))` for live projects and smart views, `(user_id, url)` for feeds.
- **Same-owner references** (an item's project, a tag's link to an item) are checked by the repositories: an id from another library is not found. Composite foreign keys can't do it: `SET NULL` on `(user_id, project_id)` would null `user_id` too.
- **Indexes** of lists start with `user_id`, so a list seeks into one library.
- **Owner checks through another table** are a correlated `EXISTS`, never `IN (SELECT …)`: the uncorrelated `IN` builds the user's whole id list for every statement.
- The `user_id` columns that `0035` added keep the `DEFAULT ''` SQLite needs to add a `NOT NULL` column. An insert without an owner still fails, on the foreign key.

## Constraints

- Decide nullability for every column. `NOT NULL` with a default is the norm. `NULL` means "not set", for example "not trashed" or "never fetched".
- **Enums**: Drizzle's `text({ enum })` only narrows the TypeScript type. Every enum column also gets `check("<table>_<column>_check", oneOf(column, values))`.
  - The exception is `activity_log.action`: new actions come often, and each one would rebuild the largest table.
- **Invariants between columns**: write them as CHECKs, for example "archived ⇔ `archived_at`", "trashed ⇔ `deletion_id`", "an image asset has a size", "`tag_a_id < tag_b_id`". A CHECK must stay true through every `ON DELETE SET NULL` on its columns. Write it one way only when a set-null can break the other direction (`deletions_project_kind_check`, `feeds_destination_project_check`).
- SQLite can't add a CHECK to an existing table. Adding one means a table rebuild (see [Migrations](#migrations)).

## Types

| Data | Column | Drizzle |
|---|---|---|
| Instants | `integer`, ms since epoch (always UTC) | `integer(name, { mode: "timestamp_ms" })` |
| Booleans | `integer` 0/1 | `integer(name, { mode: "boolean" })` |
| Enums | `text` + CHECK | `text(name, { enum })` + `oneOf` |
| Counts, sizes, positions | `integer` | `integer(name)` |
| Structured data | `text` with JSON | `text(name, { mode: "json" }).$type<T>()` |

Every table that is edited gets `created_at` and `updated_at`. Append-only tables (`operations`, `activity_log`, `deletions`) only have `created_at`.

### JSON

Use a JSON column only when Hako never filters or sorts by its contents, or when the value is a document written and read whole. Anything that is queried or validated on its own gets its own column.

Current JSON columns and why:
- `items.edited_fields`: a small closed set, guarded by `items_edited_fields_check`.
- `items.fetch_tried`: diagnostics.
- `item_transcripts.segments` and `chapters`: read whole.
- `jobs.payload` and `error_details`: validated with zod at the job edge.
- `activity_log.data`: the undo/history payload.
- `import_entries.tags` and `folders`: raw import data.
- `imports.options`, `imports.preview`, `exports.scope`: request snapshots.
- `user_settings.value`: checked by the setting's reader in `core`, which falls back to its default.

The TypeScript type of each JSON column lives in `packages/db/src/models/`.

## Naming

- Tables are plural `snake_case` (`items`, `feed_entries`). Columns are singular `snake_case`, and the Drizzle property is the same name in camelCase. The same names carry through records, DTOs and the API (`created_by` → `createdBy`).
- **References**: `<thing>_id` (`project_id`, `undoes_operation_id`). If one table points at another twice, the name says the role (`image_asset_id`, `file_asset_id`).
- **Timestamps**: `<event>_at` (`created_at`, `read_at`, `next_fetch_at`).
- **Booleans**: `is_` or `has_` (`is_auto_generated`).
- **Counts**: `<thing>_count` (`page_count`, `item_count`). Sizes say their unit when it isn't obvious (`bytes`, `duration_seconds`).
- **Ordering**: `position`.
- **Who did it**:
  - `created_by`: who created the row (`items`, `tags`, `feeds`, `imports`, `exports`).
  - `actor`: who performed an operation (`operations`).
  - `author`: who wrote a note.
  - All of them hold an actor ref.
- **`type` vs `kind`**:
  - `type` is an entity's main classification (`items.type`, `jobs.type`).
  - `kind` is a technical variant (`feeds.kind`, `assets.kind`, `deletions.kind`) or the kind of a referenced target (`target_kind`).
- **Indexes and constraints**:
  - Indexes: `<table>_<columns>_idx`, or `_unique` for a unique index.
  - Checks: `<table>_<rule>_check`.
  - `items_file_has_no_url` predates this rule.
- **Exceptions**: Better Auth generates its own tables (`user`, `session`, `account`, `verification`, `apikey`, `rate_limit`), so they follow its names. Don't rename them. The unique index `account_provider_id_account_id_unique` is Hako's: `auth:schema` writes `auth.ts` without it, so put it back.

## Soft delete

Trashing sets `deleted_at` and `deletion_id` together. A `deletions` row groups everything trashed at once, which is what restore and the trash list work from. Queries for live rows go through the `liveItems` and `trashedItems` conditions in `packages/db/src/repositories/live-items.ts`.

## Search

`items_fts` and `chunks_fts` are FTS5 tables, kept in sync by triggers written by hand (`0027` for `items_fts`, `0004_search` for `chunks_fts`):
- `items_fts` is a regular table. Readers use its `item_id`, but its triggers reach a row by `rowid`, taken from `items_fts_rows`, because `item_id` has no index. The update trigger only runs when one of the four fields changes.
- `chunks_fts` is an external-content table over `chunks.id`.

Rebuilding `items` drops its triggers, so a migration that rebuilds `items` must create them again. Recreating an FTS table is the other way round: the triggers live on `items` and `chunks`, so they stay, and the migration only fills the table again (`0028`, `0029`).

FTS5 stores no document count per word: `fts5vocab` computes it by reading the word's whole posting list, about 1 ms for a word in 80k chunks on the `default` bench library, and 60 candidate words per item add up. Related items need to know whether a word is rare, not its exact count, so `termDocuments` counts a `MATCH … LIMIT` that stops past the cap.

## Queries

Target: list and poll queries stay under ~10 ms with 100k items. Background jobs may take longer.

- **Check the plan.** A new query on a table that grows must not show `SCAN <table>`, or a `USE TEMP B-TREE` for its own order. `queryPlans(db, work)` from `@hako/db/testing` returns the `EXPLAIN QUERY PLAN` of every statement `work` runs. `repositories/query-plans.test.ts` uses it to pin the plans that matter.
- **Partial and expression indexes need literals.** With a bound parameter SQLite can't prove that a partial index applies, and it scans instead.
  - Repeat the index's condition as written: `oneOf(jobs.status, […])` rather than `inArray`, and `hasNormalizedUrl` for `items_url_normalized_unique`.
  - An expression index matches only the same expression with the same literals: `rankOf` builds the status rank for both the query and `items_status_rank_created_idx`.
- **Page cache.** `openDb` sets `cache_size` to 256 MB (`HAKO_DB_CACHE_MB`). Every commit that writes text may merge FTS5 segments, and the merge reads the existing index: when `chunks_fts` outgrows the cache (about 180 MB at 100k items), some saves take 1–2 s. The cache is a ceiling, not an allocation, so a small library uses less.
- **Statistics.** `runMigrations` runs `PRAGMA optimize = 0x10002`, the server repeats `optimizeDb` every 6 hours, and `closeDb` runs it too. Without statistics the planner guesses badly.
- **Low-selectivity conditions must not win an index.** Make the index partial on the rare side (`items_trashed_idx`, `jobs_batch_idx`, `chunks_note_idx`). Or put a unary `+` before the column (`+status`), so the planner walks the index that gives the order.
- **A narrow index can beat the rowid.** To go from an FTS match to its item, `chunks_id_item_idx (id, item_id)` reads the item id without loading the chunk's text. The planner always prefers the rowid, so the join names the index with `INDEXED BY` (`chunksById`), and a plan test pins it. Use `INDEXED BY` only where a measurement shows the planner's choice is wrong.
- **Prefixes use `GLOB`.** `LIKE` ignores case, so it can't use an index (`isApiKeyRef`).
- **Free text uses FTS5**, never `LIKE '%…%'`.
  - No FTS prefix indexes. `0028` added them and `0029` removed them: a 2-letter prefix index points at nearly every row, and rewriting it on each merge made inserts slower as the library grew, for a few milliseconds per search. A one-letter last word is searched whole (`ftsMatch`).
  - A query reads each FTS table once per term: `termMatches` for filters and counts, and the term CTEs of `searchSql` for the ranked search, which take their bm25 scores in the same read.
  - In a compound SELECT, `UNION` and `INTERSECT` share one precedence and run left to right. Put each union in its own subquery before intersecting.
- **A list that must sort sorts ids.** When no index gives the order, the sort keeps every matching row until the end: `items.list` sorts only ids in a subquery and reads the page's rows by id afterwards. The outer query starts with `CROSS JOIN`, which keeps the page as the outer loop; with an inner join SQLite walks every item in index order instead.
- **Only the columns the caller needs.** Lists and polls leave out JSON and long text they don't show. `db.select().from(t)` is `SELECT *`.
- **No query per row.**
  - A page loads its related rows with one `IN` per relation, as `item-reader` does.
  - A service never calls `findById` in a loop. When it needs to, the repository offers a light lookup for many ids at once.
- **Lists of ids with no upper bound** go through `inIds(column, ids)`, which passes them as one JSON parameter. A whole tag, an import or the trash can exceed SQLite's 32,766 bound variables.
  - Multi-row inserts go in `inBatches` of at most 500 rows.
- **Keyset pagination**, never `OFFSET`.
  - When every sort column goes the same way, compare a row value, `(created_at, id) < (?, ?)`: SQLite seeks the index range. `afterCursor` and `olderThan` do it, and keep `a < ? OR (a = ? AND …)` only for leading columns that sort the other way.
  - The exception is the ranked search, which pages with `OFFSET`: its order is computed per query, and every page costs the whole match set anyway.
- **Indexes go filter → order → read columns.** An index that widens an existing one replaces it, so no index is a prefix of another. Every index costs on each write.
- **Counts on a poll only touch the rows that can count.** Don't count done jobs on every tick. Use `count()`, not `countDistinct`, when there is no join.

### Measuring

`packages/bench` measures queries on a realistic library, so every number in `decisions.md` can be measured again.

- `pnpm bench` runs every suite on the `default` library (100k items with text, chunks, tags, notes, agent operations, trash, feeds and 50k jobs). The file holds a second library of the same size for another user, so plans and timings see an instance with more than one library; the suites measure the first. `pnpm bench search` runs one suite, `--plans` prints each case's query plans, and `HAKO_BENCH_PROFILE=small` uses 10k items.
- The library is built the first time from the real migrations and repositories with a fixed seed, and kept in `.bench/` (gitignored). It is built again when a migration is added or `seedVersion` changes. Building `default` takes about 4 minutes, so run the first build in the background.
- Each case reports its first run, median and p95 in ms. `HAKO_BENCH_CACHE_KB=2000` shrinks SQLite's page cache so reads go to the file. The OS cache can't be emptied from here, so this is not a cold disk.
- A new measurement is a case in `packages/bench/src/suites/` (a new suite is listed in `suites/index.ts`), and it stays. A case that writes opens `copyLibrary()`.
- `decisions.md` gives the profile with the numbers.
- A new table or column that grows with the library is seeded in `seed-library.ts`, with `seedVersion` bumped, so benches keep seeing realistic data.
- Plans depend on statistics. An empty test DB has none, so a plan test can pass while the real library picks another index. Compare with `--plans`, and pin the real behaviour by writing the library's `sqlite_stat1` rows in the test.

## Transactions

The server has one connection, and better-sqlite3 transactions are synchronous, so a transaction never shares the connection with other work. The admin CLI opens a second connection while the server runs.

- **One action, one transaction.** Every change the user makes goes through `withOperation` (or `continueOperation` for long work), which commits the `operations` row, the changes and the `activity_log` rows together.
- **No `await` inside a transaction.** better-sqlite3 refuses a callback that returns a promise. Read files and call the network before the transaction, then write.
- **Re-read after an `await`.** A handler that waited on the network reads its row again inside the transaction before it writes, so it never overwrites a change made in the meantime.
- **State transitions name the state they leave.** Write `WHERE status IN (…)`, as `transition` and the job methods do, and act on whether a row changed.
- **Transactions are `immediate`.** `store.transaction` takes the write lock at `BEGIN`, so a transaction that reads and then writes never fails with `SQLITE_BUSY` against the other connection.
- **Keep them short.** A handler that writes thousands of rows splits them into batches (`run_import` commits 100 entries at a time). A long transaction blocks the event loop too, not just the database.

### Jobs

- Claiming a job is one `UPDATE … RETURNING`.
- A handler commits its own result. The runner then ends the job, in one transaction with the next job.
  - On a final failure, that transaction also holds `onFailed`, which writes through the `repos` it is given. It runs as a savepoint, so if it throws, only its own writes are undone and the job still fails.
- A crash between a handler's commit and the end of its job runs the job again, so handlers must be idempotent. They guard on status, or replace what they wrote.
- At startup, `recover()` requeues the jobs left running and fails, through `onFailed`, the ones that were on their last attempt.

### Files

A file can't take part in a transaction. Write the file first, then commit its row, and let a sweeper remove files that no row owns once they are older than `orphanGraceMs`:
- Assets: `sweep_assets`.
- Uploaded imports: `cleanup_imports`.
- Exports: `cleanup_exports`.

A crash then leaves at most a file to sweep, never a row without its file.

### Durability

WAL with `synchronous = NORMAL`. A commit survives the process crashing, but the last commits can be lost if the machine loses power. For a self-hosted app, backups protect more than an fsync on every commit would.

## Migrations

1. Change the schema in `packages/db/src/schema/`, then run `pnpm --filter @hako/db db:generate`.
2. Read the generated SQL. drizzle-kit gets several things wrong:
   - On a table rebuild it wraps expression index columns in backticks (`` `lower("name")` ``, `` `"priority" desc` ``). Remove the backticks.
   - A rebuild of `items` drops its FTS triggers. Copy them back from `0027`, the latest version.
   - It asks interactively whether a column was renamed, which fails without a TTY. Use `drizzle-kit generate --custom --name <name>`, write the SQL with `ALTER TABLE … RENAME COLUMN`, and update the new snapshot in `migrations/meta/` to match. Afterwards `drizzle-kit generate` must report no schema changes.
   - Rebuilds copy rows as they are. If a new CHECK would reject existing rows, put `UPDATE` statements before the rebuild that fix them.
3. `runMigrations` turns foreign keys off around the migrator, because rebuilds need them off and SQLite ignores the pragma inside a transaction. drizzle-kit writes `PRAGMA foreign_keys` lines into rebuilds: delete them. Afterwards `runMigrations` runs `PRAGMA foreign_key_check` and fails on any dangling reference, so fix those rows with `UPDATE`s in the migration.
4. Every migration that moves or rewrites data gets a test (`packages/db/src/*-migration.test.ts`):
   - Migrate up to the previous migration with `migrationsUpTo`, insert rows with the old column names, run the rest, and check the result.
   - Tests that insert rows after migrating should stop at their own migration (`migrationsUpTo(tag)`), so later renames don't break them.
5. Hako has no real users yet, so renames and rebuilds happen in one migration. Once it has them, a rename that breaks running code goes expand → migrate → contract.
