import type { ApiKeySummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { clockTime } from "./agent-labels.js";
import {
  formatKeyCreated,
  formatKeyLastUsed,
  keyCountLabel,
  keyNotes,
  unusedDays,
} from "./api-key-labels.js";

const now = new Date(2026, 10, 18, 15, 0);
const at = (...parts: [number, number, number, number, number]) => new Date(...parts).toISOString();
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60_000).toISOString();

const key: ApiKeySummary = {
  id: "k1",
  name: "bot",
  level: "add",
  canDelete: false,
  createdAt: daysAgo(200),
};

describe("keyCountLabel", () => {
  it.each([
    [0, "0 keys"],
    [1, "1 key"],
    [3, "3 keys"],
  ])("labels %i", (count, expected) => {
    expect(keyCountLabel(count)).toBe(expected);
  });
});

describe("formatKeyCreated", () => {
  it("says just now under a minute", () => {
    expect(formatKeyCreated(new Date(now.getTime() - 20_000).toISOString(), now)).toBe("Just now");
  });

  it("uses a short date after that", () => {
    expect(formatKeyCreated(at(2026, 8, 2, 10, 0), now)).not.toBe("Just now");
    expect(formatKeyCreated(at(2026, 8, 2, 10, 0), now)).not.toMatch(/2026/);
  });
});

describe("formatKeyLastUsed", () => {
  it("says never without a date", () => {
    expect(formatKeyLastUsed(undefined, now)).toBe("Never");
  });

  it("shows the time today and yesterday", () => {
    const today = at(2026, 10, 18, 11, 53);
    const yesterday = at(2026, 10, 17, 22, 14);
    expect(formatKeyLastUsed(today, now)).toBe(`${clockTime(today)} today`);
    expect(formatKeyLastUsed(yesterday, now)).toBe(`Yesterday ${clockTime(yesterday)}`);
  });

  it("shows a short date before that", () => {
    const text = formatKeyLastUsed(at(2026, 7, 3, 9, 0), now);
    expect(text).not.toMatch(/today|Yesterday|Never|2026/);
  });
});

describe("unusedDays", () => {
  it("is undefined up to 90 days", () => {
    expect(unusedDays({ ...key, lastUsedAt: daysAgo(90) }, now)).toBeUndefined();
  });

  it("counts from the last use", () => {
    expect(unusedDays({ ...key, lastUsedAt: daysAgo(107) }, now)).toBe(107);
  });

  it("counts from creation when never used", () => {
    expect(unusedDays(key, now)).toBe(200);
    expect(unusedDays({ ...key, createdAt: daysAgo(3) }, now)).toBeUndefined();
  });
});

describe("keyNotes", () => {
  it("is empty for a fresh key with no activity", () => {
    expect(keyNotes({ ...key, createdAt: daysAgo(1) }, 0, now)).toEqual([]);
  });

  it("reports changes in the last day", () => {
    const fresh = { ...key, createdAt: daysAgo(1) };
    expect(keyNotes(fresh, 1, now)).toEqual([{ text: "1 change in the last day", warning: false }]);
    expect(keyNotes(fresh, 25, now)).toEqual([
      { text: "25 changes in the last day", warning: false },
    ]);
  });

  it("warns about long unused keys", () => {
    expect(keyNotes({ ...key, lastUsedAt: daysAgo(107) }, 0, now)).toEqual([
      { text: "Unused for 107 days", warning: true },
    ]);
  });
});
