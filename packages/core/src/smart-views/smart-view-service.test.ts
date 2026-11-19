import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { createProjectService } from "../projects/project-service.js";
import { createTagService } from "../tags/tag-service.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createSmartViewService } from "./smart-view-service.js";

const silent = pino({ level: "silent" });

function setUp() {
  const runtime = createTestRuntime();
  return {
    ...runtime,
    views: createSmartViewService(runtime),
    items: createItemService(runtime),
    projects: createProjectService(runtime),
    tags: createTagService(runtime),
  };
}

function insertApiKey(runtime: ReturnType<typeof createTestRuntime>, id: string, name: string) {
  const at = Date.now();
  runtime.db.$client
    .prepare(
      "INSERT INTO apikey (id, name, reference_id, key, created_at, updated_at) VALUES (?, ?, 'u', ?, ?, ?)",
    )
    .run(id, name, `hash-${id}`, at, at);
}

function viewActivity(store: ReturnType<typeof createTestRuntime>["store"]) {
  return store.activity
    .list()
    .filter((r) => r.targetType === "smart_view")
    .map(({ action, data }) => ({ action, data }));
}

describe("smartViewService.create", () => {
  it("stores the normalized query with defaults for the options, last in the order", () => {
    const { views } = setUp();
    views.create(user, { name: "First", query: "tag:a" });
    const view = views.create(user, {
      name: " Rust ",
      query: "  Tag:Rust,go   wal -STATUS:archived",
    });

    expect(view).toMatchObject({
      name: "Rust",
      query: "wal tag:Rust,go -status:archived",
      icon: "filter",
      color: "neutral",
      layout: "list",
      sort: "newest",
      groupBy: "none",
      position: 1,
    });
  });

  it.each(["", "   ", '""'])("rejects the empty query %j", (query) => {
    const { views } = setUp();
    expect(() => views.create(user, { name: "x", query })).toThrow(
      expect.objectContaining({ code: "smart_view_empty_query" }),
    );
  });

  it("accepts a query made only of free text", () => {
    const { views } = setUp();
    expect(views.create(user, { name: "x", query: "tag:" }).query).toBe("tag:");
  });

  it("rejects sorting by relevance without free text", () => {
    const { views } = setUp();
    expect(() => views.create(user, { name: "x", query: "tag:a", sort: "relevance" })).toThrow(
      expect.objectContaining({ code: "smart_view_invalid_sort" }),
    );
    expect(views.create(user, { name: "y", query: "rust", sort: "relevance" }).sort).toBe(
      "relevance",
    );
  });

  it("rejects a duplicate name in any case", () => {
    const { views } = setUp();
    views.create(user, { name: "Reading", query: "status:inbox" });
    expect(() => views.create(user, { name: "reading", query: "tag:a" })).toThrow(ConflictError);
    expect(() => views.create(user, { name: "READING", query: "tag:a" })).toThrow(
      expect.objectContaining({ code: "smart_view_exists" }),
    );
  });
});

describe("smartViewService.update", () => {
  it("normalizes the query and records only the changed fields", () => {
    const { views, store } = setUp();
    const view = views.create(user, { name: "A", query: "tag:a" });

    const updated = views.update(user, view.id, {
      name: "A",
      query: "Tag:B   status:inbox",
      layout: "board",
    });

    expect(updated).toMatchObject({ query: "tag:B status:inbox", layout: "board" });
    expect(viewActivity(store).at(-1)).toEqual({
      action: "smart_view.updated",
      data: {
        query: { from: "tag:a", to: "tag:B status:inbox" },
        layout: { from: "list", to: "board" },
      },
    });
  });

  it("writes nothing when nothing changes", () => {
    const { views, store } = setUp();
    const view = views.create(user, { name: "A", query: "tag:a" });
    views.update(user, view.id, { name: "A", query: "TAG:a" });
    expect(viewActivity(store).map((r) => r.action)).toEqual(["smart_view.created"]);
  });

  it("falls back to newest when the free text of a relevance view is removed", () => {
    const { views } = setUp();
    const view = views.create(user, { name: "A", query: "rust tag:a", sort: "relevance" });
    expect(views.update(user, view.id, { query: "tag:a" }).sort).toBe("newest");
  });

  it("rejects relevance when the query has no free text", () => {
    const { views } = setUp();
    const view = views.create(user, { name: "A", query: "tag:a" });
    expect(() => views.update(user, view.id, { sort: "relevance" })).toThrow(ValidationError);
    expect(() => views.update(user, view.id, { query: "tag:b", sort: "relevance" })).toThrow(
      expect.objectContaining({ code: "smart_view_invalid_sort" }),
    );
  });

  it("allows changing the case of its own name but not taking another name", () => {
    const { views } = setUp();
    const a = views.create(user, { name: "Alpha", query: "tag:a" });
    views.create(user, { name: "Beta", query: "tag:b" });
    expect(views.update(user, a.id, { name: "alpha" }).name).toBe("alpha");
    expect(() => views.update(user, a.id, { name: "BETA" })).toThrow(ConflictError);
  });

  it("throws NotFoundError for an unknown view", () => {
    const { views } = setUp();
    expect(() => views.update(user, "missing", { name: "x" })).toThrow(NotFoundError);
    expect(() => views.get("missing")).toThrow(NotFoundError);
  });
});

describe("smartViewService.reorder", () => {
  it("saves the new order", () => {
    const { views, store } = setUp();
    const a = views.create(user, { name: "A", query: "tag:a" });
    const b = views.create(user, { name: "B", query: "tag:b" });
    const c = views.create(user, { name: "C", query: "tag:c" });

    views.reorder(user, [c.id, a.id, b.id]);

    expect(views.list().map((v) => [v.name, v.position])).toEqual([
      ["C", 0],
      ["A", 1],
      ["B", 2],
    ]);
    expect(viewActivity(store).at(-1)).toEqual({
      action: "smart_view.reordered",
      data: { ids: { from: [a.id, b.id, c.id], to: [c.id, a.id, b.id] } },
    });
  });

  it.each([
    ["a missing id", (ids: string[]) => ids.slice(1)],
    ["an unknown id", (ids: string[]) => [...ids.slice(1), "other"]],
    ["a repeated id", (ids: string[]) => [ids[0] ?? "", ...ids.slice(1, -1), ids[0] ?? ""]],
    ["an extra id", (ids: string[]) => [...ids, "other"]],
  ])("fails with %s and keeps the order", (_label, change) => {
    const { views } = setUp();
    const ids = ["A", "B", "C"].map((name) => views.create(user, { name, query: "tag:a" }).id);
    expect(() => views.reorder(user, change(ids))).toThrow(
      expect.objectContaining({ code: "smart_view_invalid_order" }),
    );
    expect(views.list().map((v) => v.id)).toEqual(ids);
  });
});

describe("smartViewService activity and permissions", () => {
  it("writes one row per mutation", () => {
    const { views, store } = setUp();
    const view = views.create(user, { name: "A", query: "tag:a" });
    views.update(user, view.id, { color: "teal" });
    views.delete(user, view.id);

    expect(viewActivity(store)).toEqual([
      { action: "smart_view.created", data: { name: "A", query: "tag:a" } },
      { action: "smart_view.updated", data: { color: { from: "neutral", to: "teal" } } },
      {
        action: "smart_view.deleted",
        data: {
          name: "A",
          query: "tag:a",
          icon: "filter",
          color: "teal",
          layout: "list",
          sort: "newest",
          groupBy: "none",
          position: 0,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      },
    ]);
    expect(views.list()).toEqual([]);
  });

  it("needs reorganize to write", () => {
    const { views } = setUp();
    const view = views.create(user, { name: "A", query: "tag:a" });
    for (const level of ["read", "add"] as const) {
      const actor = keyActor(level);
      expect(() => views.create(actor, { name: "B", query: "tag:b" })).toThrow(ForbiddenError);
      expect(() => views.update(actor, view.id, { name: "B" })).toThrow(ForbiddenError);
      expect(() => views.delete(actor, view.id)).toThrow(ForbiddenError);
      expect(() => views.reorder(actor, [view.id])).toThrow(ForbiddenError);
    }
    expect(views.create(keyActor("reorganize"), { name: "B", query: "tag:b" }).name).toBe("B");
  });
});

describe("smartViewService broken refs", () => {
  it("lists tags, projects and API keys that do not exist", () => {
    const runtime = setUp();
    const { views, items, projects } = runtime;
    items.create(user, { url: "https://a.com", tags: ["rust"] });
    projects.create(user, { name: "Hako" });
    insertApiKey(runtime, "k1", "CLI");

    const view = views.create(user, {
      name: "A",
      query: "tag:rust,go project:hako,infra source:user,agent,cli,ghost",
    });

    expect(view.brokenRefs).toEqual([
      { key: "tag", value: "go" },
      { key: "project", value: "infra" },
      { key: "source", value: "ghost" },
    ]);
  });
});

describe("smartViewService.seedDefaults", () => {
  it("creates the default views once", () => {
    const { views } = setUp();
    views.seedDefaults(user);
    const first = views.list();
    expect(first.map((v) => [v.name, v.query, v.icon])).toEqual([
      ["Unread articles", "type:article status:inbox", "filter"],
      ["Videos to watch", "type:video status:inbox", "video"],
      ["Untagged", "is:untagged -status:archived", "filter"],
      ["Added by agents", "source:agent", "agent"],
      ["Failed to fetch", "is:failed", "warning"],
    ]);

    views.delete(user, first[0]?.id ?? "");
    views.seedDefaults(user);
    expect(views.list()).toHaveLength(4);
  });
});

describe("smartViewService.counts", () => {
  function library() {
    const runtime = setUp();
    const { items, projects } = runtime;
    const hako = projects.create(user, { name: "Hako" });
    const a = items.create(user, { url: "https://a.com", tags: ["rust"], projectId: hako.id });
    const b = items.create(user, { url: "https://b.com", tags: ["go"] }).item;
    items.create(user, { url: "https://c.com", tags: ["rust", "go"] });
    items.create(keyActor("add"), { url: "https://d.com" });
    items.create(user, { url: "https://e.com" });
    items.update(user, a.item.id, { title: "Write ahead logging in SQLite" });
    items.update(user, b.id, { title: "SQLite internals", status: "archived" });
    return runtime;
  }

  it.each([
    "tag:rust",
    "tag:rust,go",
    "-tag:rust,go",
    "tag:rust tag:go",
    "project:hako",
    "-project:hako",
    "no:project status:inbox",
    "sqlite",
    "sqlite -status:archived",
    '"write ahead"',
    "source:agent",
    "source:user",
    "-source:agent",
    "is:untagged",
    "tag:ghost",
    "-tag:ghost",
    "project:ghost",
    "source:ghost",
    "type:video",
  ])("matches the length of the full list for %s", (query) => {
    const { views, items } = library();
    const view = views.create(user, { name: "V", query });
    const listed = items.list({ q: query, limit: 100 }).items.length;
    expect(views.counts(silent)[view.id]).toBe(listed);
  });

  it("gives zero for unknown names and counts every view", () => {
    const { views } = library();
    const ghost = views.create(user, { name: "Ghost", query: "tag:ghost" });
    const all = views.create(user, { name: "Not archived", query: "-status:archived" });
    expect(views.counts(silent)).toEqual({ [ghost.id]: 0, [all.id]: 4 });
  });
});
