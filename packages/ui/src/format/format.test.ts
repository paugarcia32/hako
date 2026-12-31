import { describe, expect, it } from "vitest";
import {
  formatBytes,
  formatCount,
  formatDuration,
  formatElapsed,
  formatItemCount,
  formatMonthYear,
  formatRowDate,
  formatSavedAt,
  formatShortDate,
} from "./format.js";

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

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [512, "512 B"],
    [1024, "1 KB"],
    [1536, "1.5 KB"],
    [250 * 1024, "250 KB"],
    [1.4 * 1024 * 1024, "1.4 MB"],
    [3 * 1024 ** 3, "3 GB"],
  ])("shows %s bytes as %s", (bytes, expected) => {
    expect(formatBytes(bytes)).toBe(expected);
  });
});

describe("formatCount", () => {
  it.each([
    [0, "0"],
    [999, "999"],
    [1284, "1,284"],
  ])("formats %i as %s", (count, text) => {
    expect(formatCount(count)).toBe(text);
  });
});

describe("formatItemCount", () => {
  it.each([
    [0, "0 items"],
    [1, "1 item"],
    [1284, "1,284 items"],
  ])("formats %i as %s", (count, text) => {
    expect(formatItemCount(count)).toBe(text);
  });
});

describe("formatDuration", () => {
  it.each([
    [0, "0:00"],
    [5, "0:05"],
    [2292, "38:12"],
    [3723, "1:02:03"],
    [36000, "10:00:00"],
  ])("formats %i seconds as %s", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});

describe("formatSavedAt", () => {
  it("names today and yesterday", () => {
    expect(formatSavedAt(at(2026, 10, 18, 11, 36), now)).toMatch(/^today, /);
    expect(formatSavedAt(at(2026, 10, 17, 11, 36), now)).toMatch(/^yesterday, /);
  });

  it("uses the day for older dates", () => {
    expect(formatSavedAt(at(2026, 9, 3, 11, 36), now)).toMatch(/^(?!today|yesterday).*3.*, /i);
  });
});

describe("formatMonthYear", () => {
  it("shows the month and the year", () => {
    expect(formatMonthYear(at(2019, 3, 15, 12, 0))).toContain("2019");
  });
});

describe("formatShortDate", () => {
  it("leaves out the year this year", () => {
    expect(formatShortDate(at(2026, 8, 2, 10, 0), now)).not.toMatch(/2026/);
  });

  it("includes the year for another year", () => {
    expect(formatShortDate(at(2025, 8, 2, 10, 0), now)).toMatch(/2025/);
  });
});

describe("formatElapsed", () => {
  it.each([
    [400, "under 1s"],
    [6_000, "6s"],
    [41 * 60_000, "41 min"],
    [2 * 3_600_000, "2 h"],
    [2 * 3_600_000 + 5 * 60_000, "2 h 5 min"],
  ])("shows %i ms as %s", (ms, expected) => {
    expect(formatElapsed(ms)).toBe(expected);
  });
});
