import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createTagService } from "./tag-service.js";

function setUp() {
  const runtime = createTestRuntime();
  return { ...runtime, items: createItemService(runtime), tags: createTagService(runtime) };
}

function tagId(tags: ReturnType<typeof createTagService>, name: string): string {
  const tag = tags.list().find((t) => t.name === name);
  if (!tag) throw new Error(`No tag ${name}`);
  return tag.id;
}

describe("tagService", () => {
  it("lists tags with item counts", () => {
    const { items, tags } = setUp();
    items.create(user, { url: "https://a.com", tags: ["a", "b"] });
    items.create(user, { url: "https://b.com", tags: ["a"] });

    expect(tags.list().map((t) => [t.name, t.itemCount])).toEqual([
      ["a", 2],
      ["b", 1],
    ]);
  });

  it("renames a tag, lowercasing the new name, and items follow", () => {
    const { items, tags } = setUp();
    const { item } = items.create(user, { url: "https://a.com", tags: ["js"] });

    expect(tags.update(user, tagId(tags, "js"), { name: " JavaScript " }).name).toBe("javascript");
    expect(items.get(item.id).tags).toEqual(["javascript"]);
  });

  it("rejects renaming to an existing tag", () => {
    const { items, tags } = setUp();
    items.create(user, { url: "https://a.com", tags: ["a", "b"] });

    expect(() => tags.update(user, tagId(tags, "a"), { name: "B" })).toThrow(
      expect.objectContaining({ code: "tag_exists" }),
    );
    expect(() => tags.update(user, tagId(tags, "a"), { name: "B" })).toThrow(ConflictError);
  });

  it("deletes a tag and removes it from its items", () => {
    const { items, tags } = setUp();
    const { item } = items.create(user, { url: "https://a.com", tags: ["a", "b"] });

    tags.delete(user, tagId(tags, "a"));

    expect(items.get(item.id).tags).toEqual(["b"]);
    expect(tags.list().map((t) => t.name)).toEqual(["b"]);
  });

  it("needs reorganize and an existing tag", () => {
    const { items, tags } = setUp();
    items.create(user, { url: "https://a.com", tags: ["a"] });

    expect(() => tags.delete(keyActor("add"), tagId(tags, "a"))).toThrow(ForbiddenError);
    expect(() => tags.update(user, "missing", { name: "x" })).toThrow(NotFoundError);
  });

  it("logs renames and deletions", () => {
    const { items, tags, store } = setUp();
    items.create(user, { url: "https://a.com", tags: ["a"] });
    const id = tagId(tags, "a");
    tags.update(user, id, { name: "z" });
    tags.delete(user, id);

    const rows = store.activity.list().filter((r) => r.targetType === "tag");
    expect(rows.map(({ action, data }) => ({ action, data }))).toEqual([
      { action: "tag.renamed", data: { name: { from: "a", to: "z" } } },
      {
        action: "tag.deleted",
        data: { name: "z", createdAt: "2026-01-01T00:00:00.000Z", itemIds: [expect.any(String)] },
      },
    ]);
  });
});
