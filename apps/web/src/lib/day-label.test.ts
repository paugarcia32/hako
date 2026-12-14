import { formatShortDate } from "@hako/ui/format";
import { describe, expect, it } from "vitest";
import { dayLabel } from "./day-label.js";

const now = new Date(2026, 10, 18, 15, 0);
const at = (month: number, dayOfMonth: number, year = 2026) =>
  new Date(year, month, dayOfMonth, 9, 0).toISOString();

describe("dayLabel", () => {
  it("labels today and yesterday", () => {
    expect(dayLabel(at(10, 18), now)).toBe("Today");
    expect(dayLabel(at(10, 17), now)).toBe("Yesterday");
  });

  it("shows the weekday within the last week", () => {
    expect(dayLabel(at(10, 15), now)).toBe("Sun");
  });

  it("shows the date when older", () => {
    expect(dayLabel(at(10, 9), now)).toBe(formatShortDate(at(10, 9), now));
  });

  it("shows a dash without a date", () => {
    expect(dayLabel(undefined, now)).toBe("–");
  });
});
