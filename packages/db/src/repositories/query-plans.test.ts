import { describe, expect, it } from "vitest";
import { createTestDb, queryPlans } from "../testing/index.js";
import { createStore } from "./create-store.js";

function setUp() {
  const { db } = createTestDb();
  return { db, store: createStore(db) };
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
      expect(plan).toContain("items_url_normalized_unique");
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
      /SEARCH operations USING (COVERING )?INDEX operations_actor_idx \(actor>\? AND actor<\?\)/,
    );
  });
});
