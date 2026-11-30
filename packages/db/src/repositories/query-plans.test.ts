import { describe, expect, it } from "vitest";
import type { Store } from "../models/store.js";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb, queryPlans } from "../testing/index.js";

function setUp() {
  const { db } = createTestDb();
  return { db, store: createTestStore(db) };
}

// PRAGMA optimize's statistics of the two-library bench file: sampled, so user_id looks selective.
function withLibraryStats(db: ReturnType<typeof setUp>["db"]) {
  db.$client.exec(`ANALYZE;
    DELETE FROM sqlite_stat1 WHERE tbl IN ('items', 'jobs', 'operations', 'deletions');
    INSERT INTO sqlite_stat1 VALUES
      ('items', 'items_user_created_idx', '200000 1575 1 1'),
      ('items', 'items_project_created_idx', '200000 1575 1 1'),
      ('items', 'items_user_status_created_idx', '200000 1575 1575 1 1'),
      ('items', 'sqlite_autoindex_items_1', '200000 1'),
      ('jobs', 'jobs_user_finished_order_idx', '100000 1575 1 1 1'),
      ('jobs', 'jobs_claim_idx', '100000 1575 1575 2 2 1'),
      ('jobs', 'sqlite_autoindex_jobs_1', '100000 1'),
      ('operations', 'operations_user_actor_idx', '62033 1575 1575 1 1'),
      ('operations', 'operations_user_created_idx', '62033 1575 1'),
      ('operations', 'sqlite_autoindex_operations_1', '62033 1'),
      ('deletions', 'deletions_created_idx', '5757 16 1'),
      ('deletions', 'deletions_operation_idx', '5757 1'),
      ('deletions', 'sqlite_autoindex_deletions_1', '5757 1');
    ANALYZE sqlite_schema;`);
}

// The list's own sort, before the page's rows are read by id.
function sortPlan(plans: ReturnType<typeof queryPlans>) {
  const lines = plans[0]?.plan ?? [];
  return lines.slice(lines.indexOf("CO-ROUTINE sorted"), lines.indexOf("SCAN sorted")).join("\n");
}

function mainPlan(plans: ReturnType<typeof queryPlans>) {
  const first = plans[0];
  if (!first) throw new Error("no statement ran");
  return first.plan.join("\n");
}

describe("query plans", () => {
  it("finds a link by URL through the partial unique index", () => {
    const { db, store } = setUp();

    const live = mainPlan(queryPlans(db, () => store.items.findByNormalizedUrl("https://e.com/")));
    const trashed = mainPlan(
      queryPlans(db, () => store.trash.findItemByNormalizedUrl("https://e.com/")),
    );

    for (const plan of [live, trashed]) {
      expect(plan).toContain("items_user_url_normalized_unique");
      expect(plan).not.toMatch(/SCAN items\b/);
    }
  });

  it("finds the active job with a dedupe key through its partial unique index", () => {
    const { db, store } = setUp();

    const plan = mainPlan(queryPlans(db, () => store.jobs.findActiveByDedupeKey("fetch:1")));

    expect(plan).toContain("jobs_active_dedupe_key_unique");
  });

  it("lists agent actors with a range seek on the actor index, not a scan", () => {
    const { db, store } = setUp();

    const plan = mainPlan(queryPlans(db, () => store.operations.listAgentActors(new Date(0))));

    expect(plan).toMatch(
      /SEARCH operations USING (COVERING )?INDEX operations_user_actor_idx \(user_id=\? AND actor>\? AND actor<\?\)/,
    );
  });

  it("lists a project's items in order from its index, without sorting them", () => {
    const { db, store } = setUp();
    withLibraryStats(db);
    const filters = [{ kind: "project" as const, negated: false, projectIds: ["p"] }];

    const plan = sortPlan(
      queryPlans(db, () =>
        store.items.list({ filters, sort: "newest", groupBy: "none", limit: 50 }),
      ),
    );

    expect(plan).toContain("items_project_created_idx");
    expect(plan).not.toContain("TEMP B-TREE");
  });

  it.each(["none", "type"] as const)(
    "sorts only ids and then reads the page's rows by id, grouped by %s",
    (groupBy) => {
      const { db, store } = setUp();

      const plan = mainPlan(
        queryPlans(db, () => store.items.list({ filters: [], sort: "newest", groupBy, limit: 50 })),
      );

      expect(plan).toMatch(
        /CO-ROUTINE sorted[\s\S]*SCAN sorted\nSEARCH items USING INDEX sqlite_autoindex_items_1 \(id=\?\)/,
      );
    },
  );

  it("sorts by title from an index on lower(title)", () => {
    const { db, store } = setUp();

    const plan = sortPlan(
      queryPlans(db, () =>
        store.items.list({ filters: [], sort: "title", groupBy: "none", limit: 50 }),
      ),
    );

    expect(plan).toContain("items_user_title_idx");
    expect(plan).not.toContain("TEMP B-TREE");
  });

  it("finds a file item by its hash through the assets index", () => {
    const { db, store } = setUp();

    const plan = mainPlan(queryPlans(db, () => store.items.findFileBySha256("abc")));

    expect(plan).toContain("assets_user_sha256_idx");
    expect(plan).not.toMatch(/SCAN assets\b/);
  });

  it("lists finished jobs newest first from an index, without sorting them", () => {
    const { db, store } = setUp();

    const plan = mainPlan(
      queryPlans(db, () =>
        store.jobs.list({ types: ["fetch_item"], group: "done", limit: 50, now: new Date(0) }),
      ),
    );

    expect(plan).toContain("jobs_user_finished_order_idx");
    expect(plan).not.toContain("TEMP B-TREE FOR ORDER BY");
  });

  it("lists one feed's entries in order from its index, without sorting them", () => {
    const { db, store } = setUp();

    const plan = mainPlan(
      queryPlans(db, () => store.feedEntries.list({ feedId: "f", view: "all", limit: 50 })),
    );

    expect(plan).toContain("feed_entries_feed_published_idx");
    expect(plan).not.toContain("TEMP B-TREE");
  });

  it("reads a tag's links from one covering index", () => {
    const { db, store } = setUp();

    const plan = mainPlan(queryPlans(db, () => store.tags.listLinks("t")));

    expect(plan).toContain("COVERING INDEX item_tags_tag_item_idx");
  });

  it("still counts one batch through the partial batch index", () => {
    const { db, store } = setUp();

    const plan = mainPlan(queryPlans(db, () => store.jobs.countBatch("b")));

    expect(plan).toContain("jobs_batch_idx");
  });

  it("counts active and failed jobs with a seek on their statuses, not a scan of every job", () => {
    const { db, store } = setUp();
    withLibraryStats(db);

    const plan = mainPlan(queryPlans(db, () => store.jobs.counts(["fetch_item"])));

    expect(plan).toContain("SEARCH jobs USING INDEX jobs_claim_idx (status=?)");
  });

  it("pages the trash along the deletions index instead of grouping every deletion", () => {
    const { db, store } = setUp();
    withLibraryStats(db);

    const plan = mainPlan(queryPlans(db, () => store.trash.listDeletions({ limit: 30 })));

    expect(plan).toContain("deletions_created_idx");
    expect(plan).not.toContain("TEMP B-TREE");
  });

  it("continues a page with a range seek on the created index", () => {
    const { db, store } = setUp();

    const plan = sortPlan(
      queryPlans(db, () =>
        store.items.list({
          filters: [],
          sort: "newest",
          groupBy: "none",
          limit: 50,
          after: [5, "i5"],
        }),
      ),
    );

    expect(plan).toContain("items_user_created_idx (user_id=? AND (created_at,id)<(?,?))");
    expect(plan).not.toContain("TEMP B-TREE");
  });

  it("reads a page's word counts by primary key, not by scanning the content", () => {
    const { db, store } = setUp();
    db.$client
      .prepare(
        `INSERT INTO items (user_id, id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
         VALUES ('user-owner@example.com', 'i1', 'https://a.com/1', 'https://a.com/1', 'Item', 'article', 'inbox', 'user', 0, 0)`,
      )
      .run();

    const lookup = queryPlans(db, () =>
      store.items.list({ filters: [], sort: "newest", groupBy: "none", limit: 50 }),
    ).find((statement) => statement.sql.includes('from "item_content"'));

    expect(lookup?.plan.join("\n")).toContain("SEARCH item_content USING INDEX");
    expect(lookup?.plan.join("\n")).not.toContain("SCAN");
  });

  it("replaces an item's content chunks through the item index, not the note index", () => {
    const { db, store } = setUp();
    // The statistics of the 100k-item bench library, where NULL note ids look selective.
    db.$client.exec(`ANALYZE;
      DELETE FROM sqlite_stat1 WHERE tbl = 'chunks';
      INSERT INTO sqlite_stat1 VALUES ('chunks', 'chunks_note_idx', '498543 3'), ('chunks', 'chunks_item_idx', '498543 12 1');
      ANALYZE sqlite_schema;`);

    const plan = mainPlan(queryPlans(db, () => store.chunks.replaceForItem("i1", [])));

    expect(plan).toContain("chunks_item_idx");
  });

  it.each([
    [
      "the ranked search",
      (store: Store) =>
        store.search.searchItemIds({
          text: { terms: ["word"], phrases: [] },
          filters: [],
          groupBy: "none",
          offset: 0,
          limit: 50,
        }),
    ],
    [
      "a text filter",
      (store: Store) => store.items.count({ filters: [], text: { terms: ["word"], phrases: [] } }),
    ],
  ])("reads the item of each matching chunk from the narrow chunks index in %s", (_, work) => {
    const { db, store } = setUp();

    const plan = queryPlans(db, () => work(store))
      .flatMap((statement) => statement.plan)
      .join("\n");

    expect(plan).toContain("SEARCH c USING COVERING INDEX chunks_id_item_idx");
  });

  it("replaces a note's chunks through the note index", () => {
    const { db, store } = setUp();

    const plan = mainPlan(
      queryPlans(db, () => store.chunks.replaceForNote({ id: "n1", itemId: "i1" }, [])),
    );

    expect(plan).toContain("chunks_note_idx");
  });

  it("groups by status from its rank index, without sorting every item", () => {
    const { db, store } = setUp();

    const plan = sortPlan(
      queryPlans(db, () =>
        store.items.list({ filters: [], sort: "newest", groupBy: "status", limit: 50 }),
      ),
    );

    expect(plan).toContain("items_user_status_rank_created_idx");
    expect(plan).not.toContain("TEMP B-TREE");
  });

  it("reads related items from their matches, never the whole library", () => {
    const { db, store } = setUp();
    withLibraryStats(db);
    const terms = ["alpha", "beta"].map((term) => ({ term, weight: 1 }));

    const plans = queryPlans(db, () => {
      store.search.relatedItemIds({ itemId: "i1", terms, minTerms: 2, limit: 5 });
    });

    expect(plans).toHaveLength(2);
    for (const { plan } of plans) {
      const lines = plan.join("\n");
      expect(lines).toContain("SEARCH items USING INDEX sqlite_autoindex_items_1 (id=?)");
      expect(lines).not.toMatch(/SEARCH items USING (COVERING )?INDEX items_user_/);
      expect(lines).not.toMatch(/SCAN (items|item_tags|chunks)\b/);
    }
  });
});
