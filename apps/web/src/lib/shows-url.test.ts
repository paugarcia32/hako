import type { ItemSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { showsUrl } from "./shows-url.js";

const url = "https://medium.com/@platform-notes/zero-downtime-postgres-upgrades";
const item = (patch: Partial<ItemSummary>): ItemSummary => ({
  id: "i1",
  url,
  title: "Zero-downtime Postgres upgrades",
  type: "link",
  status: "inbox",
  tags: [],
  suggestedTags: [],
  createdBy: "user",
  fetchStatus: "ok",
  untitled: false,
  createdAt: "2026-11-21T10:00:00.000Z",
  updatedAt: "2026-11-21T10:00:00.000Z",
  ...patch,
});

describe("showsUrl", () => {
  it("shows the URL while the page is being fetched", () => {
    expect(showsUrl(item({ fetchStatus: "pending" }))).toBe(true);
  });

  it.each(["failed", "limited"] as const)(
    "shows it when a %s fetch left it untitled",
    (fetchStatus) => {
      const title = "medium.com/@platform-notes/zero-downtime-postgres-upgrades";
      expect(showsUrl(item({ fetchStatus, title, untitled: true }))).toBe(true);
    },
  );

  it("keeps a real title, even when the fetch failed", () => {
    expect(showsUrl(item({ fetchStatus: "failed" }))).toBe(false);
    expect(showsUrl(item({}))).toBe(false);
  });

  it("never shows one for a file", () => {
    expect(showsUrl(item({ type: "file", url: undefined, fetchStatus: "pending" }))).toBe(false);
  });
});
