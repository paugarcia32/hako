import { describe, expect, it } from "vitest";
import { formatRowDate } from "./format.js";

const now = new Date(2026, 10, 18, 15, 0);
const at = (...parts: [number, number, number, number, number]) => new Date(...parts).toISOString();

describe("formatRowDate", () => {
  it.each([
    ["under a minute ago", new Date(now.getTime() - 30_000).toISOString(), "now"],
    ["minutes ago", at(2026, 10, 18, 14, 35), "25m"],
    ["hours ago today", at(2026, 10, 18, 9, 0), "6h"],
    ["yesterday", at(2026, 10, 17, 22, 0), "Yesterday"],
  ])("shows %s as a short label", (_, iso, expected) => {
    expect(formatRowDate(iso, now)).toBe(expected);
  });

  it("shows older dates this year without the year", () => {
    expect(formatRowDate(at(2026, 10, 12, 10, 0), now)).not.toMatch(/2026/);
  });

  it("shows dates from another year with the year", () => {
    expect(formatRowDate(at(2025, 10, 12, 10, 0), now)).toMatch(/2025/);
  });
});
