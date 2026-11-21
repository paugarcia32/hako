import type { ImportSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { importPollInterval } from "./import-poll.js";

function summary(overrides: Partial<ImportSummary>): ImportSummary {
  return {
    id: "i1",
    filename: "bookmarks.html",
    format: "netscape",
    status: "done",
    createdAt: "2026-11-21T10:00:00.000Z",
    ...overrides,
  };
}

describe("importPollInterval", () => {
  it("polls every second while reading or importing", () => {
    expect(importPollInterval(summary({ status: "reading" }))).toBe(1000);
    expect(importPollInterval(summary({ status: "running" }))).toBe(1000);
  });

  it("polls every two seconds while fetches are active", () => {
    const fetch = { total: 10, active: 4, done: 6, failed: 0 };
    expect(importPollInterval(summary({ fetch }))).toBe(2000);
  });

  it("stops when nothing is running", () => {
    const idle = { total: 10, active: 0, done: 10, failed: 0 };
    expect(importPollInterval(summary({ status: "ready" }))).toBe(false);
    expect(importPollInterval(summary({ fetch: idle }))).toBe(false);
    expect(importPollInterval(undefined)).toBe(false);
  });
});
