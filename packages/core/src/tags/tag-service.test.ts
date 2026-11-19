import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { createSmartViewService } from "../smart-views/smart-view-service.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createTagService } from "./tag-service.js";

const agent = keyActor("reorganize", true);

function setUp() {
  const runtime = createTestRuntime();
  const tags = createTagService(runtime);
  const tagId = (name: string) => {
    const tag = runtime.store.tags.findByNames([name])[0];
    if (!tag) throw new Error(`No tag ${name}`);
    return tag.id;
  };
  const status = (name: string) => runtime.store.tags.findByNames([name])[0]?.status;
  const accepted = () =>
    runtime.store.activity
      .list()
      .filter((r) => r.action === "tag.accepted")
      .map((r) => r.data.reason);
  return {
    ...runtime,
    items: createItemService(runtime),
    views: createSmartViewService(runtime),
    trash: createTrashService(runtime),
    tags,
    tagId,
    status,
    accepted,
  };
}

describe("tag names", () => {
  it("trims and collapses inner spaces, refuses empty and over-long names", () => {
    const { tags } = setUp();

    expect(tags.create(user, { name: "  Machine   Learning " }).name).toBe("Machine Learning");
    expect(() => tags.create(user, { name: "   " })).toThrow(ValidationError);
    expect(() => tags.create(user, { name: "x".repeat(65) })).toThrow(ValidationError);
  });

  it("reuses the existing spelling when an item is tagged in another case", () => {
    const { items, tags } = setUp();
    tags.create(user, { name: "Rust" });

    const { item } = items.create(user, { url: "https://a.com", tags: ["rust"] });

    expect(item.tags).toEqual(["Rust"]);
    expect(tags.list().map((t) => t.name)).toEqual(["Rust"]);
  });

  it("allows a case-only rename, and items and views follow", () => {
    const { items, views, tags, tagId } = setUp();
    const { item } = items.create(user, { url: "https://a.com", tags: ["TypeScript"] });
    const view = views.create(user, { name: "TS", query: "tag:typescript" });

    expect(tags.update(user, tagId("TypeScript"), { name: "typescript" }).name).toBe("typescript");
    expect(items.get(item.id).tags).toEqual(["typescript"]);
    expect(views.get(view.id).query).toBe("tag:typescript");
  });

  it("refuses renaming to another tag's name with tag_exists and that tag", () => {
    const { items, tags, tagId } = setUp();
    items.create(user, { url: "https://a.com", tags: ["rust", "rust-lang"] });

    const rename = () => tags.update(user, tagId("rust-lang"), { name: "Rust" });

    expect(rename).toThrow(ConflictError);
    expect(rename).toThrow(
      expect.objectContaining({
        code: "tag_exists",
        details: { existingTag: { id: tagId("rust"), name: "rust" } },
      }),
    );
  });

  it("refuses creating a tag that exists in another case", () => {
    const { tags } = setUp();
    tags.create(user, { name: "docker" });

    expect(() => tags.create(user, { name: "Docker" })).toThrow(
      expect.objectContaining({ code: "tag_exists" }),
    );
  });

  it("finds items with tag: in any case", () => {
    const { items } = setUp();
    const { item } = items.create(user, { url: "https://a.com", tags: ["Rust"] });

    expect(items.list({ q: "tag:RUST" }).items.map((i) => i.id)).toEqual([item.id]);
  });
});

describe("suggested tags", () => {
  it("are what an API key creates; the web session creates confirmed ones", () => {
    const { items, tags, status } = setUp();
    items.create(agent, { url: "https://a.com", tags: ["k8s"] });
    tags.create(agent, { name: "docker2" });
    tags.create(user, { name: "docker" });

    expect([status("k8s"), status("docker2"), status("docker")]).toEqual([
      "suggested",
      "suggested",
      "confirmed",
    ]);
    expect(tags.list().find((t) => t.name === "k8s")?.creator).toEqual({
      kind: "apiKey",
      id: "key-reorganize",
      name: "deleted key",
    });
  });

  it.each([
    ["assigned", (c: Ctx) => c.items.create(user, { url: "https://b.com", tags: ["k8s"] })],
    [
      "assigned",
      (c: Ctx) => {
        const item = c.items.create(user, { url: "https://b.com" }).item;
        c.items.update(user, item.id, { tags: ["K8S"] });
      },
    ],
    ["renamed", (c: Ctx) => c.tags.update(user, c.tagId("k8s"), { name: "kube" })],
    ["described", (c: Ctx) => c.tags.update(user, c.tagId("k8s"), { description: "Clusters" })],
    [
      "merge_target",
      (c: Ctx) => {
        c.tags.create(user, { name: "kubernetes" });
        c.tags.merge(user, { sourceIds: [c.tagId("kubernetes")], targetId: c.tagId("k8s") });
      },
    ],
    ["explicit", (c: Ctx) => c.tags.accept(user, [c.tagId("k8s")])],
  ])("become confirmed when the web session's change is %s", (reason, act) => {
    const ctx = setUp();
    ctx.items.create(agent, { url: "https://a.com", tags: ["k8s"] });

    act(ctx);

    expect(ctx.tags.list().every((t) => t.status === "confirmed")).toBe(true);
    expect(ctx.accepted()).toEqual([reason]);
  });

  it("stay suggested whatever an API key does with them", () => {
    const ctx = setUp();
    const { items, tags, tagId, status, accepted } = ctx;
    items.create(agent, { url: "https://a.com", tags: ["k8s"] });
    items.create(agent, { url: "https://b.com", tags: ["k8s"] });
    tags.update(agent, tagId("k8s"), { name: "kube", description: "d" });
    tags.create(agent, { name: "kubernetes" });
    tags.merge(agent, { sourceIds: [tagId("kubernetes")], targetId: tagId("kube") });

    expect(status("kube")).toBe("suggested");
    expect(accepted()).toEqual([]);
    expect(() => tags.accept(agent, [tagId("kube")])).toThrow(ForbiddenError);
  });

  it("accept ignores tags that are already confirmed", () => {
    const { tags, tagId, accepted } = setUp();
    tags.create(user, { name: "rust" });

    expect(tags.accept(user, [tagId("rust")]).map((t) => t.status)).toEqual(["confirmed"]);
    expect(accepted()).toEqual([]);
  });

  it("reject removes the tag from its items and refuses confirmed tags", () => {
    const { items, tags, tagId } = setUp();
    const { item } = items.create(agent, { url: "https://a.com", tags: ["k8s"] });
    tags.create(user, { name: "rust" });

    expect(() => tags.reject(user, [tagId("k8s"), tagId("rust")])).toThrow(
      expect.objectContaining({ code: "tag_not_suggested" }),
    );
    tags.reject(user, [tagId("k8s")]);

    expect(items.get(item.id).tags).toEqual([]);
    expect(tags.list().map((t) => t.name)).toEqual(["rust"]);
  });

  it("shows on items as suggested tags", () => {
    const { items } = setUp();
    items.create(user, { url: "https://a.com", tags: ["rust"] });

    const { item } = items.create(agent, { url: "https://b.com", tags: ["rust", "k8s"] });

    expect(item).toMatchObject({ tags: ["k8s", "rust"], suggestedTags: ["k8s"] });
  });
});

type Ctx = ReturnType<typeof setUp>;

describe("tagService.merge", () => {
  function mergeSetUp() {
    const ctx = setUp();
    const { items, tags } = ctx;
    const a = items.create(user, { url: "https://a.com", tags: ["docker", "docker2"] }).item;
    const b = items.create(user, { url: "https://b.com", tags: ["docker2"] }).item;
    const c = items.create(user, { url: "https://c.com", tags: ["Containers"] }).item;
    tags.update(user, ctx.tagId("docker2"), { description: "Second docker" });
    tags.update(user, ctx.tagId("containers"), { description: "Boxes" });
    return { ...ctx, a, b, c };
  }

  it("moves every source's items to the target without duplicate links and deletes the sources", () => {
    const { items, tags, tagId, a, b, c } = mergeSetUp();

    const target = tags.merge(user, {
      sourceIds: [tagId("docker2"), tagId("containers")],
      targetId: tagId("docker"),
    });

    expect(target).toMatchObject({ name: "docker", itemCount: 3, description: "Second docker" });
    expect([a, b, c].map((i) => items.get(i.id).tags)).toEqual([
      ["docker"],
      ["docker"],
      ["docker"],
    ]);
    expect(tags.list().map((t) => t.name)).toEqual(["docker"]);
  });

  it("keeps the target's own description", () => {
    const { tags, tagId } = mergeSetUp();
    tags.update(user, tagId("docker"), { description: "Mine" });

    const target = tags.merge(user, { sourceIds: [tagId("docker2")], targetId: tagId("docker") });

    expect(target.description).toBe("Mine");
  });

  it("rewrites smart views and dedupes their values", () => {
    const { tags, views, tagId } = mergeSetUp();
    const view = views.create(user, { name: "D", query: "tag:docker,docker2 -tag:containers" });

    tags.merge(user, {
      sourceIds: [tagId("docker2"), tagId("containers")],
      targetId: tagId("docker"),
    });

    expect(views.get(view.id).query).toBe("tag:docker -tag:docker");
  });

  it("previews the same numbers the merge gives, counting live items only", () => {
    const { tags, views, trash, tagId, b } = mergeSetUp();
    const view = views.create(user, { name: "D", query: "tag:docker2" });
    trash.trash(user, [b.id]);
    const input = { sourceIds: [tagId("docker2"), tagId("containers")], targetId: tagId("docker") };

    const preview = tags.previewMerge(input);
    const before = tags.list().find((t) => t.name === "docker")?.itemCount ?? 0;
    const after = tags.merge(user, input).itemCount;

    expect(preview).toEqual({
      itemsGaining: 1,
      itemsAlreadyHaving: 1,
      smartViewsUpdated: [{ id: view.id, name: "D" }],
    });
    expect(after - before).toBe(preview.itemsGaining);
  });

  it("refuses the target among the sources and unknown tags", () => {
    const { tags, tagId } = mergeSetUp();

    expect(() =>
      tags.merge(user, { sourceIds: [tagId("docker")], targetId: tagId("docker") }),
    ).toThrow(ValidationError);
    expect(() => tags.merge(user, { sourceIds: ["missing"], targetId: tagId("docker") })).toThrow(
      NotFoundError,
    );
    expect(() => tags.previewMerge({ sourceIds: [tagId("docker")], targetId: "missing" })).toThrow(
      NotFoundError,
    );
  });
});

describe("tagService.delete", () => {
  it("removes the tags from their items and leaves the items", () => {
    const { items, tags, tagId } = setUp();
    const { item } = items.create(user, { url: "https://a.com", tags: ["a", "b", "c"] });

    tags.delete(user, [tagId("a"), tagId("b")]);

    expect(items.get(item.id).tags).toEqual(["c"]);
    expect(tags.list().map((t) => t.name)).toEqual(["c"]);
  });

  it("deletes unused tags in bulk", () => {
    const { items, tags } = setUp();
    items.create(user, { url: "https://a.com", tags: ["used"] });
    tags.create(user, { name: "spare" });
    tags.create(user, { name: "empty" });

    tags.delete(
      user,
      tags.list({ filter: "unused", sort: "name" }).map((t) => t.id),
    );

    expect(tags.list().map((t) => t.name)).toEqual(["used"]);
  });

  it("needs reorganize and Can delete", () => {
    const { tags, tagId } = setUp();
    tags.create(user, { name: "a" });

    expect(() => tags.delete(keyActor("reorganize"), [tagId("a")])).toThrow(
      expect.objectContaining({ code: "delete_not_allowed" }),
    );
    expect(() => tags.delete(keyActor("add", true), [tagId("a")])).toThrow(ForbiddenError);
    expect(() => tags.delete(user, ["missing"])).toThrow(NotFoundError);
  });
});

describe("tagService.list", () => {
  function listSetUp() {
    const ctx = setUp();
    const { items, tags, trash, advance } = ctx;
    items.create(user, { url: "https://a.com", tags: ["beta"] });
    advance();
    items.create(user, { url: "https://b.com", tags: ["alpha", "beta"] });
    advance();
    const gone = items.create(user, { url: "https://c.com", tags: ["alpha", "gamma"] }).item;
    advance();
    tags.create(agent, { name: "Delta" });
    trash.trash(user, [gone.id]);
    return ctx;
  }

  const names = (tags: { name: string }[]) => tags.map((t) => t.name);

  it.each([
    ["most_used", ["beta", "alpha", "Delta", "gamma"]],
    ["name", ["alpha", "beta", "Delta", "gamma"]],
    ["recently_used", ["alpha", "beta", "Delta", "gamma"]],
    ["newest", ["Delta", "gamma", "alpha", "beta"]],
  ] as const)("sorts by %s", (sort, expected) => {
    const { tags } = listSetUp();

    expect(names(tags.list({ filter: "all", sort }))).toEqual(expected);
  });

  it("filters unused tags and tags added by agents", () => {
    const { tags } = listSetUp();

    expect(names(tags.list({ filter: "unused", sort: "name" }))).toEqual(["Delta", "gamma"]);
    expect(names(tags.list({ filter: "agents", sort: "name" }))).toEqual(["Delta"]);
  });

  it("counts and dates last use from live items only", () => {
    const { tags } = listSetUp();
    const byName = new Map(tags.list().map((t) => [t.name, t]));

    expect(byName.get("alpha")).toMatchObject({
      itemCount: 1,
      lastUsedAt: new Date("2026-01-01T00:00:01.000Z"),
    });
    expect(byName.get("gamma")?.itemCount).toBe(0);
    expect(byName.get("gamma")?.lastUsedAt).toBeUndefined();
  });
});

describe("duplicates", () => {
  it("lists used and suggested tags that look alike, minus dismissed pairs", () => {
    const { items, tags, tagId } = setUp();
    items.create(user, { url: "https://a.com", tags: ["docker", "kubernetes"] });
    items.create(user, { url: "https://b.com", tags: ["docker"] });
    items.create(agent, { url: "https://c.com", tags: ["docker2"] });
    tags.create(agent, { name: "k8s" });
    tags.create(user, { name: "dockers" });

    expect(tags.duplicates().map((d) => [d.from.name, d.to.name, d.reason])).toEqual([
      ["docker2", "docker", "normalized"],
      ["k8s", "kubernetes", "alias"],
    ]);

    tags.dismissDuplicate(user, [tagId("kubernetes"), tagId("k8s")]);

    expect(tags.duplicates().map((d) => d.from.name)).toEqual(["docker2"]);
  });

  it("dismissing is for the web session only and needs two existing tags", () => {
    const { tags, tagId } = setUp();
    tags.create(user, { name: "a" });
    tags.create(user, { name: "b" });

    expect(() => tags.dismissDuplicate(agent, [tagId("a"), tagId("b")])).toThrow(ForbiddenError);
    expect(() => tags.dismissDuplicate(user, [tagId("a"), tagId("a")])).toThrow(ValidationError);
    expect(() => tags.dismissDuplicate(user, [tagId("a"), "missing"])).toThrow(NotFoundError);
  });

  it("suggests similar existing tags for a name being typed", () => {
    const { items, tags } = setUp();
    items.create(user, { url: "https://a.com", tags: ["docker", "rust"] });

    expect(tags.similar("dockr").map((t) => t.name)).toEqual(["docker"]);
    expect(tags.similar("DOCKER").map((t) => t.name)).toEqual(["docker"]);
    expect(tags.similar("python")).toEqual([]);
  });
});

describe("tag activity", () => {
  it("logs renames and deletions with what undo needs", () => {
    const { items, tags, tagId, store } = setUp();
    const { item } = items.create(user, { url: "https://a.com", tags: ["a"] });
    const id = tagId("a");
    tags.update(user, id, { name: "z" });
    tags.delete(user, [id]);

    const rows = store.activity.list().filter((r) => r.targetType === "tag");
    expect(rows.map(({ action, data }) => ({ action, data }))).toEqual([
      { action: "tag.renamed", data: { name: { from: "a", to: "z" } } },
      {
        action: "tag.deleted",
        data: {
          id,
          name: "z",
          createdBy: "user",
          status: "confirmed",
          createdAt: "2026-01-01T00:00:00.000Z",
          links: [{ itemId: item.id, createdAt: "2026-01-01T00:00:00.000Z" }],
        },
      },
    ]);
  });
});
