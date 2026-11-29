import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "../open-db.js";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";
import { insertTestUser } from "../testing/insert-test-user.js";
import { migrationsUpTo } from "../testing/migrations-up-to.js";

const start = Date.parse("2026-01-01T10:00:00.000Z");
const minute = 60_000;
const gap = 30 * minute;
const agent = "apiKey:k1";

function setUp() {
  const { db } = createTestDb();
  const store = createTestStore(db);
  const addOperation = (id: string, minutes: number, actor = agent) =>
    store.operations.insert(
      {
        id,
        actor,
        actorName: "Claude",
        label: `Did ${id}`,
        createdAt: new Date(start + minutes * minute),
      },
      gap,
    );
  return { store, addOperation };
}

describe("agent sessions", () => {
  it("starts a session when the previous operation is more than the gap older", () => {
    const { store, addOperation } = setUp();
    addOperation("a", 0);
    addOperation("b", 29);
    addOperation("c", 60);
    addOperation("d", 91);

    const page = store.operations.listAgentPage({ actor: agent, limit: 50 });

    expect(page.operations.map((op) => [op.id, op.session.id])).toEqual([
      ["d", "d"],
      ["c", "c"],
      ["b", "a"],
      ["a", "a"],
    ]);
    expect(page.operations[2]?.session).toMatchObject({ size: 2, position: 2 });
  });

  it("regroups every operation when the gap changes", () => {
    const { store, addOperation } = setUp();
    addOperation("a", 0);
    addOperation("b", 29);
    addOperation("c", 60);

    store.operations.recomputeSessions(60 * minute);
    const page = store.operations.listAgentPage({ actor: agent, limit: 50 });

    expect(new Set(page.operations.map((op) => op.session.id))).toEqual(new Set(["a"]));
  });

  it("keeps each actor's sessions apart", () => {
    const { store, addOperation } = setUp();
    addOperation("a", 0);
    addOperation("x", 5, "apiKey:k2");
    addOperation("b", 10);

    const page = store.operations.listAgentPage({ actor: agent, limit: 50 });

    expect(page.operations.map((op) => op.id)).toEqual(["b", "a"]);
    expect(page.operations[0]?.session).toMatchObject({ id: "a", size: 2 });
  });

  it("gives a session split across pages the same id, range and size on both", () => {
    const { store, addOperation } = setUp();
    for (const [i, id] of ["a", "b", "c"].entries()) addOperation(id, i);

    const first = store.operations.listAgentPage({ actor: agent, limit: 2 });
    const second = store.operations.listAgentPage({
      actor: agent,
      limit: 2,
      ...(first.next && { after: first.next }),
    });

    expect(first.operations.map((op) => op.id)).toEqual(["c", "b"]);
    expect(second.operations.map((op) => op.id)).toEqual(["a"]);
    expect(second.next).toBeUndefined();
    const sessions = [...first.operations, ...second.operations].map((op) => op.session);
    for (const session of sessions) {
      expect(session).toMatchObject({
        id: "a",
        size: 3,
        startedAt: new Date(start),
        endedAt: new Date(start + 2 * minute),
      });
    }
  });

  it("pages operations written in the same millisecond without repeats or gaps", () => {
    const { store, addOperation } = setUp();
    for (const id of ["a", "b", "c", "d", "e"]) addOperation(id, 0);

    const seen: string[] = [];
    let after: { at: Date; id: string } | undefined;
    do {
      const page = store.operations.listAgentPage({
        actor: agent,
        limit: 2,
        ...(after && { after }),
      });
      seen.push(...page.operations.map((op) => op.id));
      after = page.next;
    } while (after);

    expect(seen).toEqual(["e", "d", "c", "b", "a"]);
  });

  it("finds one operation with its session, a session's operations and the neighbours", () => {
    const { store, addOperation } = setUp();
    addOperation("a", 0);
    addOperation("b", 5);
    addOperation("c", 60);

    expect(store.operations.findAgentOperation("b")?.session).toMatchObject({
      id: "a",
      position: 2,
      size: 2,
    });
    expect(store.operations.listSession(agent, "a").map((op) => op.id)).toEqual(["b", "a"]);
    const b = store.operations.findById("b");
    expect(b && store.operations.findNeighbours(b)).toEqual({ olderId: "a", newerId: "c" });
  });

  it("does not find the user's operations as an agent's", () => {
    const { store, addOperation } = setUp();
    addOperation("u", 0, "user");

    expect(store.operations.findAgentOperation("u")).toBeUndefined();
  });

  it("lists agent actors with their latest name and recent count", () => {
    const { store, addOperation } = setUp();
    addOperation("a", 0);
    addOperation("b", 120);
    addOperation("u", 130, "user");
    addOperation("f", 130, "feed:f1");

    const actors = store.operations.listAgentActors(new Date(start + 60 * minute));

    expect(actors).toEqual([
      {
        actor: agent,
        actorName: "Claude",
        lastActivityAt: new Date(start + 120 * minute),
        recentCount: 1,
      },
    ]);
  });
});

describe("activityLog.hasLaterActivity", () => {
  it("sees later rows of other operations that still stand", () => {
    const { store, addOperation } = setUp();
    addOperation("create", 0);
    addOperation("tag", 5, "user");
    addOperation("undone", 6, "user");
    const target = { targetKind: "item", targetId: "i1" } as const;
    const row = (id: string, operationId: string, minutes: number) =>
      store.activity.insert({
        id,
        action: "item.updated",
        ...target,
        data: {},
        operationId,
        createdAt: new Date(start + minutes * minute),
      });
    row("r1", "create", 0);
    const create = store.operations.findById("create");
    if (!create) throw new Error("missing operation");

    expect(store.activity.hasLaterActivity(target, create)).toBe(false);

    row("r2", "undone", 6);
    store.operations.markUndone("undone", new Date(start + 7 * minute));
    expect(store.activity.hasLaterActivity(target, create)).toBe(false);

    row("r3", "tag", 5);
    expect(store.activity.hasLaterActivity(target, create)).toBe(true);
  });
});

describe("agents history migration", () => {
  it("copies the name of keys that still exist into their operations", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-upgrade-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0016_file_text"));
    const sql = db.$client;
    sql
      .prepare(
        `INSERT INTO apikey (id, name, reference_id, key, created_at, updated_at)
         VALUES ('k1', 'Claude', 'u1', 'hash', ?, ?)`,
      )
      .run(start, start);
    const insert = sql.prepare(
      "INSERT INTO operations (id, actor, label, created_at) VALUES (?, ?, 'Did it', ?)",
    );
    insert.run("live", "apiKey:k1", start);
    insert.run("gone", "apiKey:k2", start);
    insert.run("mine", "user", start);

    insertTestUser(db);
    runMigrations(db);

    expect(sql.prepare("SELECT id, actor_name FROM operations ORDER BY id").all()).toEqual([
      { id: "gone", actor_name: null },
      { id: "live", actor_name: "Claude" },
      { id: "mine", actor_name: null },
    ]);
  });
});
