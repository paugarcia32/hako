import type { ItemGroupBy, ItemSort } from "@hako/db";
import { describe, expect, it } from "vitest";
import { ValidationError } from "../errors.js";
import { createProjectService } from "../projects/project-service.js";
import { createTestRuntime, user } from "../testing/index.js";
import { createItemService } from "./item-service.js";
import type { ItemListFilter } from "./models/item-list-filter.js";

function setUp() {
  const runtime = createTestRuntime();
  const items = createItemService(runtime);
  const projects = createProjectService(runtime);
  const zeta = projects.create(user, { name: "zeta" });
  const alpha = projects.create(user, { name: "Alpha" });
  const save = (
    title: string,
    options: { status?: "read" | "archived"; projectId?: string; sameMs?: boolean } = {},
  ) => {
    const { item } = items.create(user, {
      url: `https://example.com/${encodeURIComponent(title)}`,
      ...(options.projectId && { projectId: options.projectId }),
    });
    items.update(user, item.id, { title, ...(options.status && { status: options.status }) });
    if (!options.sameMs) runtime.advance();
    return item.id;
  };
  save("banana sqlite", { projectId: zeta.id });
  save("Apple sqlite", { status: "read", sameMs: true });
  save("cherry", { projectId: alpha.id, status: "archived", sameMs: true });
  save("date sqlite", { projectId: alpha.id });
  save("elderberry", { status: "read" });
  save("fig sqlite", { projectId: zeta.id, status: "archived" });
  save("grape", { sameMs: true });

  function allPages(filter: ItemListFilter, limit: number) {
    const titles: string[] = [];
    const groups: string[] = [];
    let cursor: string | undefined;
    do {
      const page = items.list({ ...filter, limit, ...(cursor && { cursor }) });
      titles.push(...page.items.map((i) => i.title));
      groups.push(...page.items.map((i) => page.itemGroups?.get(i.id)?.label ?? "-"));
      cursor = page.nextCursor;
    } while (cursor);
    return { titles, groups };
  }

  return { ...runtime, items, allPages };
}

const byNewest = [
  "grape",
  "fig sqlite",
  "elderberry",
  "date sqlite",
  "cherry",
  "Apple sqlite",
  "banana sqlite",
];

describe("itemService.list sort", () => {
  it.each<[ItemSort, string[]]>([
    ["newest", byNewest],
    ["oldest", [...byNewest].reverse()],
    [
      "title",
      [
        "Apple sqlite",
        "banana sqlite",
        "cherry",
        "date sqlite",
        "elderberry",
        "fig sqlite",
        "grape",
      ],
    ],
  ])("pages through %s with a cursor", (sort, expected) => {
    const { allPages } = setUp();
    expect(allPages({ sort }, 2).titles).toEqual(expected);
    expect(allPages({ sort }, 100).titles).toEqual(expected);
  });

  it("sorts free text by date when asked and by relevance by default", () => {
    const { allPages } = setUp();
    expect(allPages({ q: "sqlite", sort: "newest" }, 1).titles).toEqual([
      "fig sqlite",
      "date sqlite",
      "Apple sqlite",
      "banana sqlite",
    ]);
    expect(allPages({ q: "sqlite" }, 1).titles.sort()).toEqual(
      ["Apple sqlite", "banana sqlite", "date sqlite", "fig sqlite"].sort(),
    );
  });

  it("rejects relevance without free text", () => {
    const { items } = setUp();
    expect(() => items.list({ q: "status:inbox", sort: "relevance" })).toThrow(ValidationError);
    expect(() => items.list({ sort: "relevance" })).toThrow(
      expect.objectContaining({ code: "invalid_sort" }),
    );
  });

  it("rejects a cursor from another sort or grouping", () => {
    const { items } = setUp();
    const cursor = items.list({ sort: "title", limit: 2 }).nextCursor ?? "";
    expect(() => items.list({ sort: "newest", cursor })).toThrow(
      expect.objectContaining({ code: "invalid_cursor" }),
    );
    expect(() => items.list({ sort: "title", groupBy: "status", cursor })).toThrow(ValidationError);
  });
});

describe("itemService.list grouping", () => {
  it.each<[ItemGroupBy, string[], string[]]>([
    [
      "status",
      ["Inbox", "Inbox", "Inbox", "Read", "Read", "Archived", "Archived"],
      [
        "grape",
        "date sqlite",
        "banana sqlite",
        "elderberry",
        "Apple sqlite",
        "fig sqlite",
        "cherry",
      ],
    ],
    [
      "project",
      ["Alpha", "Alpha", "zeta", "zeta", "No project", "No project", "No project"],
      [
        "date sqlite",
        "cherry",
        "fig sqlite",
        "banana sqlite",
        "grape",
        "elderberry",
        "Apple sqlite",
      ],
    ],
    ["type", ["Link", "Link", "Link", "Link", "Link", "Link", "Link"], byNewest],
  ])("orders by %s first and pages across group boundaries", (groupBy, groups, titles) => {
    const { allPages } = setUp();
    for (const limit of [1, 2, 3, 100]) {
      expect(allPages({ groupBy }, limit)).toEqual({ titles, groups });
    }
  });

  it("returns group totals on the first page only, matching the items", () => {
    const { items, allPages } = setUp();
    const first = items.list({ groupBy: "project", sort: "title", limit: 2 });
    const { groups } = allPages({ groupBy: "project", sort: "title" }, 2);

    expect(first.groups?.map(({ key, label, count }) => [label, count, key.length > 0])).toEqual([
      ["Alpha", 2, true],
      ["zeta", 2, true],
      ["No project", 3, true],
    ]);
    for (const group of first.groups ?? []) {
      expect(groups.filter((g) => g === group.label)).toHaveLength(group.count);
    }
    const next = items.list({ groupBy: "project", sort: "title", cursor: first.nextCursor ?? "" });
    expect(next.groups).toBe(undefined);
  });

  it("counts groups with the filters and free text", () => {
    const { items } = setUp();
    const page = items.list({ q: "sqlite -status:archived", groupBy: "status" });
    expect(page.groups?.map((g) => [g.key, g.count])).toEqual([
      ["inbox", 2],
      ["read", 1],
    ]);
    expect(page.items.map((i) => page.itemGroups?.get(i.id)?.key)).toEqual([
      "inbox",
      "inbox",
      "read",
    ]);
  });

  it("groups relevance results and keeps the offset cursor", () => {
    const { allPages } = setUp();
    expect(allPages({ q: "sqlite", groupBy: "status" }, 1).groups).toEqual([
      "Inbox",
      "Inbox",
      "Read",
      "Archived",
    ]);
  });
});
