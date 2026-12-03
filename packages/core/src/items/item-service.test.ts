import { describe, expect, it } from "vitest";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors.js";
import { createProjectService } from "../projects/project-service.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createItemService } from "./item-service.js";

function setUp() {
  const runtime = createTestRuntime();
  return {
    ...runtime,
    items: createItemService(runtime),
    projects: createProjectService(runtime),
  };
}

describe("itemService.create", () => {
  it("saves a link in the inbox with the URL as title", () => {
    const { items } = setUp();

    const { item, created } = items.create(user, { url: "https://example.com/post?utm_source=x" });

    expect(created).toBe(true);
    expect(item).toMatchObject({
      url: "https://example.com/post?utm_source=x",
      urlNormalized: "https://example.com/post",
      title: "example.com/post?utm_source=x",
      type: "link",
      status: "inbox",
      tags: [],
      createdBy: "user",
      fetchStatus: "pending",
      titleSource: "default",
    });
    expect(item.project).toBeUndefined();
  });

  it("enqueues one fetch for a new item and none when the URL was already saved", () => {
    const { items, enqueued } = setUp();
    const { item } = items.create(user, { url: "https://example.com/a" });
    items.create(user, { url: "https://example.com/a" });

    expect(enqueued).toEqual([
      {
        type: "fetch_item",
        payload: { itemId: item.id },
        dedupeKey: `fetch_item:${item.id}`,
        target: { kind: "item", id: item.id },
      },
    ]);
  });

  it("returns the existing item when the URL was already saved", () => {
    const { items } = setUp();
    const first = items.create(user, { url: "https://example.com/a?utm_source=x" });

    const second = items.create(user, { url: "https://EXAMPLE.com/a#top" });

    expect(second.created).toBe(false);
    expect(second.item.id).toBe(first.item.id);
    expect(items.list({}).items).toHaveLength(1);
  });

  it("assigns an existing project", () => {
    const { items, projects } = setUp();
    const project = projects.create(user, { name: "Research" });

    const { item } = items.create(user, { url: "https://example.com", projectId: project.id });

    expect(item.project).toMatchObject({ id: project.id, name: "Research" });
  });

  it("throws NotFoundError for an unknown project and saves nothing", () => {
    const { items } = setUp();

    expect(() => items.create(user, { url: "https://example.com", projectId: "nope" })).toThrow(
      NotFoundError,
    );
    expect(items.list({}).items).toEqual([]);
  });

  it("trims and dedupes tags case-insensitively, reusing the existing spelling", () => {
    const { items, store } = setUp();
    items.create(user, { url: "https://example.com/1", tags: ["rust"] });

    const { item } = items.create(user, {
      url: "https://example.com/2",
      tags: [" Rust ", "TypeScript", "typescript"],
    });

    expect(item.tags).toEqual(["rust", "TypeScript"]);
    expect(store.tags.listWithStats().map((t) => [t.name, t.itemCount])).toEqual([
      ["rust", 2],
      ["TypeScript", 1],
    ]);
  });

  it("lets an add key create items with new tags but not a read key", () => {
    const { items } = setUp();

    const { item } = items.create(keyActor("add"), { url: "https://a.com", tags: ["new"] });

    expect(item).toMatchObject({ tags: ["new"], createdBy: "apiKey:key-add" });
    expect(() => items.create(keyActor("read"), { url: "https://b.com" })).toThrow(ForbiddenError);
  });

  it("rejects non-http URLs", () => {
    const { items } = setUp();

    expect(() => items.create(user, { url: "ftp://example.com" })).toThrow(ValidationError);
  });
});

describe("itemService.update", () => {
  it("changes the title", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });

    expect(items.update(user, item.id, { title: "Example" }).title).toBe("Example");
  });

  it("sets readAt the first time the item is read and keeps it afterwards", () => {
    const { items, advance, now } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });
    advance();
    const firstRead = now();

    expect(items.update(user, item.id, { status: "read" })).toMatchObject({
      status: "read",
      readAt: firstRead,
    });
    advance();
    items.update(user, item.id, { status: "inbox" });
    advance();
    const reread = items.update(user, item.id, { status: "read" });

    expect(reread.readAt).toEqual(firstRead);
  });

  it("sets archivedAt (and readAt) when archived and clears archivedAt when unarchived", () => {
    const { items, advance, now } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });
    advance();

    const archived = items.update(user, item.id, { status: "archived" });
    expect(archived).toMatchObject({ readAt: now(), archivedAt: now() });

    advance();
    const unarchived = items.update(user, item.id, { status: "read" });
    expect(unarchived.archivedAt).toBeUndefined();
    expect(unarchived.readAt).toEqual(archived.readAt);
  });

  it("clears the project with an explicit clear and leaves it when omitted", () => {
    const { items, projects } = setUp();
    const project = projects.create(user, { name: "Work" });
    const { item } = items.create(user, { url: "https://example.com", projectId: project.id });

    expect(items.update(user, item.id, { title: "T" }).project?.id).toBe(project.id);
    expect(items.update(user, item.id, { project: { kind: "clear" } }).project).toBeUndefined();
  });

  it("throws NotFoundError when assigning an unknown project", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });

    expect(() => items.update(user, item.id, { project: { kind: "set", id: "nope" } })).toThrow(
      NotFoundError,
    );
  });

  it("replaces the tags with exactly the given list", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com", tags: ["a", "b"] });

    expect(items.update(user, item.id, { tags: ["B", "c"] }).tags).toEqual(["b", "c"]);
    expect(items.update(user, item.id, { tags: [] }).tags).toEqual([]);
  });

  it("needs the reorganize level", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });

    expect(() => items.update(keyActor("add"), item.id, { title: "x" })).toThrow(ForbiddenError);
    expect(items.update(keyActor("reorganize"), item.id, { title: "x" }).title).toBe("x");
  });

  it("throws NotFoundError for an unknown item", () => {
    const { items } = setUp();

    expect(() => items.update(user, "missing", { title: "x" })).toThrow(NotFoundError);
  });
});

describe("itemService.refetch", () => {
  it("sets the item back to pending, clears the error and enqueues a fetch", () => {
    const { items, store, enqueued } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });
    store.items.setFetchStatus(item.id, "failed", "fetch_timeout");
    enqueued.length = 0;

    const refetched = items.refetch(user, item.id);

    expect(refetched.fetchStatus).toBe("pending");
    expect(refetched.fetchError).toBeUndefined();
    expect(enqueued.map((j) => j.payload)).toEqual([{ itemId: item.id }]);
    expect(store.activity.list().at(-1)).toMatchObject({
      action: "item.refetch_requested",
      targetId: item.id,
      data: { url: "https://example.com" },
    });
  });

  it("needs the reorganize level and an existing item", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });
    expect(() => items.refetch(keyActor("add"), item.id)).toThrow(ForbiddenError);
    expect(() => items.refetch(user, "missing")).toThrow(NotFoundError);
  });
});

describe("itemService.refetchMany", () => {
  it("fetches live items again in one operation and ignores the rest", () => {
    const { items, store, enqueued } = setUp();
    const a = items.create(user, { url: "https://a.example/x" }).item;
    const b = items.create(user, { url: "https://b.example/y" }).item;
    store.items.setFetchStatus(a.id, "limited", "generic_page");
    enqueued.length = 0;

    const result = items.refetchMany(user, [a.id, b.id, a.id, "missing"]);

    expect(result).toEqual({ refetched: [a.id, b.id], ignored: ["missing"] });
    expect(items.get(a.id)).toMatchObject({ fetchStatus: "pending" });
    expect(items.get(a.id).fetchError).toBeUndefined();
    expect(enqueued.map((j) => j.payload)).toEqual([{ itemId: a.id }, { itemId: b.id }]);
    const rows = store.activity.list().filter((r) => r.action === "item.refetch_requested");
    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((r) => r.operationId)).size).toBe(1);
  });

  it("needs the reorganize level", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });

    expect(() => items.refetchMany(keyActor("add"), [item.id])).toThrow(ForbiddenError);
  });
});

describe("itemService.organizeMany", () => {
  it("moves items and adds tags in one operation, keeping their tags and ignoring the rest", () => {
    const { items, projects, store } = setUp();
    const project = projects.create(user, { name: "Work" });
    const a = items.create(user, { url: "https://a.example/x", tags: ["old"] }).item;
    const b = items.create(user, { url: "https://b.example/y" }).item;

    const result = items.organizeMany(user, [a.id, b.id, a.id, "missing"], {
      project: { kind: "set", id: project.id },
      addTags: ["new"],
    });

    expect(result).toEqual({ updated: [a.id, b.id], ignored: ["missing"] });
    expect(items.get(a.id)).toMatchObject({ project: { id: project.id }, tags: ["new", "old"] });
    expect(items.get(b.id)).toMatchObject({ project: { id: project.id }, tags: ["new"] });
    const rows = store.activity.list().filter((r) => r.action === "item.updated");
    expect(new Set(rows.slice(-2).map((r) => r.operationId)).size).toBe(1);
  });

  it("leaves out items that already had the change and takes items out of their project", () => {
    const { items, projects } = setUp();
    const project = projects.create(user, { name: "Work" });
    const a = items.create(user, { url: "https://a.example/x", projectId: project.id }).item;
    const b = items.create(user, { url: "https://b.example/y" }).item;

    const result = items.organizeMany(user, [a.id, b.id], { project: { kind: "clear" } });

    expect(result).toEqual({ updated: [a.id], ignored: [] });
    expect(items.get(a.id).project).toBeUndefined();
  });

  it("throws NotFoundError for an unknown project and changes nothing", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });

    expect(() =>
      items.organizeMany(user, [item.id], { project: { kind: "set", id: "nope" }, addTags: ["t"] }),
    ).toThrow(NotFoundError);
    expect(items.get(item.id).tags).toEqual([]);
  });

  it("needs the reorganize level", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });

    expect(() => items.organizeMany(keyActor("add"), [item.id], { addTags: ["t"] })).toThrow(
      ForbiddenError,
    );
  });
});

describe("itemService.update title source", () => {
  it("marks an edited title as set by the user", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });
    expect(items.update(user, item.id, { title: "Mine" }).titleSource).toBe("user");
  });
});

describe("itemService.list", () => {
  function seed() {
    const ctx = setUp();
    const work = ctx.projects.create(user, { name: "Work" });
    const a = ctx.items.create(user, { url: "https://a.com", projectId: work.id, tags: ["x"] });
    ctx.advance();
    const b = ctx.items.create(user, { url: "https://b.com", tags: ["y"] });
    ctx.advance();
    const c = ctx.items.create(user, { url: "https://c.com", projectId: work.id });
    ctx.items.update(user, c.item.id, { status: "archived" });
    return { ...ctx, work, ids: { a: a.item.id, b: b.item.id, c: c.item.id } };
  }

  it("returns the newest first", () => {
    const { items, ids } = seed();

    expect(items.list({}).items.map((i) => i.id)).toEqual([ids.c, ids.b, ids.a]);
  });

  it("filters by status, project, no project and tag", () => {
    const { items, ids, work } = seed();
    const idsOf = (filter: Parameters<typeof items.list>[0]) =>
      items.list(filter).items.map((i) => i.id);

    expect(idsOf({ status: "inbox" })).toEqual([ids.b, ids.a]);
    expect(idsOf({ project: { kind: "id", id: work.id } })).toEqual([ids.c, ids.a]);
    expect(idsOf({ project: { kind: "none" } })).toEqual([ids.b]);
    expect(idsOf({ tag: "X" })).toEqual([ids.a]);
    expect(idsOf({ tag: "unknown" })).toEqual([]);
  });

  it("pages with a cursor, including items saved in the same millisecond", () => {
    const { items } = setUp();
    for (const n of [1, 2, 3, 4, 5]) items.create(user, { url: `https://example.com/${n}` });

    const first = items.list({ limit: 2 });
    const second = items.list({ limit: 2, cursor: first.nextCursor });
    const third = items.list({ limit: 2, cursor: second.nextCursor });

    const titles = [...first.items, ...second.items, ...third.items].map((i) => i.title);
    expect(titles).toEqual([5, 4, 3, 2, 1].map((n) => `example.com/${n}`));
    expect(third.nextCursor).toBeUndefined();
  });

  it("rejects an invalid cursor", () => {
    const { items } = setUp();

    expect(() => items.list({ cursor: "garbage" })).toThrow(ValidationError);
  });
});

describe("item activity log", () => {
  it("writes one row per mutation with only the changed fields", () => {
    const { items, store } = setUp();
    const { item } = items.create(keyActor("add"), { url: "https://example.com", tags: ["a"] });
    items.update(user, item.id, { title: "New", status: "inbox", tags: ["a"] });
    items.update(user, item.id, { title: "New" });

    expect(
      store.activity
        .list()
        .map(({ actor, action, targetId, data }) => ({ actor, action, targetId, data })),
    ).toEqual([
      {
        actor: "apiKey:key-add",
        action: "item.created",
        targetId: item.id,
        data: { url: "https://example.com", tags: ["a"], createdTags: ["a"] },
      },
      {
        actor: "user",
        action: "item.updated",
        targetId: item.id,
        data: {
          title: { from: "example.com", to: "New" },
          titleSource: { from: "default", to: "user" },
          editedFields: { from: [], to: ["title"] },
        },
      },
    ]);
  });

  it("stores tag changes as added and removed names", () => {
    const { items, store } = setUp();
    const { item } = items.create(user, { url: "https://example.com", tags: ["a", "b"] });

    items.update(user, item.id, { tags: ["b", "c"] });

    expect(store.activity.list().at(-1)?.data).toEqual({
      tags: { added: ["c"], removed: ["a"], created: ["c"] },
    });
  });

  it("runs each mutation as one labelled operation and drops operations that change nothing", () => {
    const { items, store, db } = setUp();
    const { item } = items.create(user, { url: "https://example.com" });

    items.update(user, item.id, { status: "archived" });
    items.update(user, item.id, { status: "archived" });

    const rows = store.activity.list();
    expect(rows).toHaveLength(2);
    expect(store.operations.findById(rows[1]?.operationId ?? "")).toMatchObject({
      actor: "user",
      label: "Archived “example.com”",
    });
    expect(db.$client.prepare("SELECT count(*) AS n FROM operations").get()).toEqual({ n: 2 });
  });

  it("records a cleared project without a `to`", () => {
    const { items, projects, store } = setUp();
    const project = projects.create(user, { name: "P" });
    const { item } = items.create(user, { url: "https://example.com", projectId: project.id });

    items.update(user, item.id, { project: { kind: "clear" } });

    expect(store.activity.list().at(-1)?.data).toEqual({ projectId: { from: project.id } });
  });

  it("rolls back the change when the activity row cannot be written", () => {
    const { items, db } = setUp();
    db.$client.exec("DROP TABLE activity_log");

    expect(() => items.create(user, { url: "https://example.com", tags: ["t"] })).toThrow();
    expect(db.$client.prepare("SELECT count(*) AS n FROM items").get()).toEqual({ n: 0 });
    expect(db.$client.prepare("SELECT count(*) AS n FROM tags").get()).toEqual({ n: 0 });
  });
});
