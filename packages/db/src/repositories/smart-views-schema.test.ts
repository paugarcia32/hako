import { describe, expect, it } from "vitest";
import { createTestDb } from "../testing/index.js";
import { createSmartViewsRepository } from "./smart-views-repository.js";

const at = new Date("2026-01-01T00:00:00.000Z");

function view(id: string, name: string, position: number) {
  return {
    id,
    name,
    query: "tag:a",
    icon: "filter",
    color: "neutral",
    layout: "list",
    sort: "newest",
    groupBy: "none",
    position,
    createdAt: at,
    updatedAt: at,
  } as const;
}

describe("smart_views table", () => {
  it("rejects names that differ only in case", () => {
    const repo = createSmartViewsRepository(createTestDb().db);
    repo.insert(view("v1", "Reading", 0));
    expect(() => repo.insert(view("v2", "READING", 1))).toThrow(/UNIQUE/);
  });

  it("lists by position and puts new views last", () => {
    const repo = createSmartViewsRepository(createTestDb().db);
    expect(repo.nextPosition()).toBe(0);
    repo.insert(view("v1", "B", 1));
    repo.insert(view("v2", "A", 0));
    expect(repo.list().map((v) => v.id)).toEqual(["v2", "v1"]);
    expect(repo.nextPosition()).toBe(2);
    repo.setPositions(["v1", "v2"], at);
    expect(repo.list().map((v) => v.id)).toEqual(["v1", "v2"]);
  });
});
