---
name: database
description: How Hako uses SQLite — schema (BCNF, keys, CHECKs, naming), migrations, repository queries, transactions, jobs that write, and search. Use before adding or changing a table, column, index or migration, writing or changing a repository query, opening a transaction, writing a job handler, or touching FTS search.
---

# Database

`docs/database.md` is the reference; this is the checklist. Read the section named in each step before doing it. Decisions and their measurements are in `docs/decisions.md`.

## A table, column or index

1. Normal form: every column depends on the key and nothing else. A value derived from other columns is stored only for an index or a hot query, and goes in the exceptions table (**Normal form**).
2. Keys: `id text` from `runtime.newId()` (UUID v7); natural keys get a `UNIQUE` index (**Keys**).
3. Every reference is a foreign key with an index and an explicit `ON DELETE`, unless it is in the no-foreign-key list (**Foreign keys**).
4. Every enum column gets a `oneOf` CHECK; every invariant between columns gets a CHECK that survives each `SET NULL` (**Constraints**).
5. Names follow **Naming**: `<thing>_id`, `<event>_at`, `is_`, `_count`, `created_by`, `<table>_<columns>_idx`.
6. A new index goes filter → order → read columns. It replaces an index it widens; no index is a prefix of another. An index over a condition nearly every row meets is partial on the rare side (**Queries**).
7. A table that holds a user's data gets `user_id` when it is a root, or reaches its owner through its parent; its natural keys are unique per `user_id` and its list indexes start with it (**Libraries**).
8. A new table or column that grows with the library is filled in `packages/bench/src/seed-library.ts` with realistic amounts; bump `seedVersion` there so the cached library is built again (**Measuring**).

## A migration

1. Change `packages/db/src/schema/`, run `pnpm --filter @hako/db db:generate`, then read the SQL and fix what drizzle-kit gets wrong (**Migrations**): backticks around expression index columns, `PRAGMA foreign_keys` lines, the `items` FTS triggers a rebuild drops (copy them from `0027`), renames (`--custom`).
2. Rows a new CHECK would reject are fixed with `UPDATE`s before the rebuild. A dangling reference fails `runMigrations`.
3. Never edit a migration that is committed: it may be applied. Write a new one.
4. Add `packages/db/src/<name>-migration.test.ts`: migrate up to the previous tag with `migrationsUpTo`, insert old rows, migrate, check them.
5. Afterwards `drizzle-kit generate` must report no changes.

## A repository query

1. On a table with `user_id`, the query filters by the scope's owner (`ownedBy`, `withOwner`) and an insert writes `ownerOf(scope)`; an owner check through another table is a correlated `EXISTS` (**Libraries**).
2. Check its plan with `queryPlans(db, work)` from `@hako/db/testing`. A list or poll query on a growing table shows no `SCAN <table>` and no `USE TEMP B-TREE` for its own order. Pin it in `repositories/query-plans.test.ts`. An empty test DB has no statistics, so a plan can look right there and be wrong on a real library: check it with `pnpm bench <suite> --plans`, and when they differ, write that library's `sqlite_stat1` rows in the test (see the `chunks_item_idx` test).
3. A partial or expression index is used only when the query repeats its condition as a literal: `oneOf`, `hasNormalizedUrl`, `rankOf`, a raw GLOB. Never `inArray` or a bound parameter for those.
4. Prefixes use `GLOB`, never `LIKE`; free text uses FTS5.
5. Id lists with no upper bound go through `inIds`; multi-row inserts through `inBatches`.
6. A page loads related rows with one `IN` per relation (`item-reader`). No `findById` in a loop; add a lookup for many ids.
7. Lists and polls select only what they show; `db.select().from(t)` is `SELECT *`.
8. Keyset pagination with a row-value cursor (`afterCursor`, `olderThan`); `OFFSET` only in the ranked search.
9. Counts on a poll only touch rows that can count; `count()`, not `countDistinct`, without a join.
10. Measure with `pnpm bench` (100k items, see **Measuring**) before calling something slow or fast, and before adding an index for it. Add the case to `packages/bench/src/suites/` instead of a throwaway script, and keep it.

## A write

1. A user's change goes through `withOperation` (or `continueOperation`): one transaction with its `operations` row and activity (**Transactions**).
2. No `await` inside a transaction. Read files and the network first; after an `await`, read the row again inside the transaction before writing.
3. A state change names the state it leaves (`WHERE status IN (…)`) and acts on whether a row changed.
4. A file is written before its row commits, and a sweeper removes files no row owns (**Files**).
5. Thousands of rows are written in batches, not one long transaction.

## A job handler

1. `run` commits its own result and must be idempotent: a crash can run it again (**Jobs**).
2. `onFailed` is synchronous and writes through the `repos` it is given; it runs in the transaction that fails the job.
3. A job about an item sets `target: { kind: "item", id }`, so trashing the item drops it.

## Search

1. Each term reads each FTS table once (`termMatches`, `searchSql`); scores come from that same read (**Search**, **Queries**).
2. Put each `UNION` in its own subquery before an `INTERSECT`.
3. No FTS prefix indexes: they made inserts slower as the library grew.

## Before you finish

- Tests for the behaviour, the migration and the plans above; `pnpm lint && pnpm typecheck && pnpm test`.
- A decision a plan didn't cover gets one line in `docs/decisions.md`, with the measurement if there was one.
- A new rule or exception goes in `docs/database.md`, not only here.
