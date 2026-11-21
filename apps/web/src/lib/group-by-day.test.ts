import { describe, expect, it } from "vitest";
import { groupByDay } from "./group-by-day.js";

const now = new Date(2026, 10, 19, 15, 0);

function at(day: number, hour = 9, month = 10): { id: string; at: string } {
  return { id: `${month}-${day}-${hour}`, at: new Date(2026, month, day, hour).toISOString() };
}

function summary(groups: ReturnType<typeof groupByDay<{ id: string; at: string }>>) {
  return groups.map((g) => [g.label, g.items.map((i) => i.id)]);
}

describe("groupByDay", () => {
  it("splits newest-first entries into Today, Yesterday and Earlier", () => {
    const groups = groupByDay([at(19), at(18, 23), at(12), at(1, 8, 9)], (i) => i.at, now);

    expect(summary(groups)).toEqual([
      ["Today", ["10-19-9"]],
      ["Yesterday", ["10-18-23"]],
      ["Earlier", ["10-12-9", "9-1-8"]],
    ]);
  });

  it("puts days of the current week before yesterday in Earlier this week", () => {
    const groups = groupByDay(
      [at(19), at(18), at(17), at(16), at(16, 0), at(15, 23)],
      (i) => i.at,
      now,
      { withWeek: true },
    );

    expect(summary(groups)).toEqual([
      ["Today", ["10-19-9"]],
      ["Yesterday", ["10-18-9"]],
      ["Earlier this week", ["10-17-9", "10-16-9", "10-16-0"]],
      ["Earlier", ["10-15-23"]],
    ]);
  });

  it("keeps yesterday out of the week bucket on a Monday", () => {
    const monday = new Date(2026, 10, 16, 10, 0);
    const groups = groupByDay([at(16, 8), at(15), at(14)], (i) => i.at, monday, {
      withWeek: true,
    });

    expect(summary(groups)).toEqual([
      ["Today", ["10-16-8"]],
      ["Yesterday", ["10-15-9"]],
      ["Earlier", ["10-14-9"]],
    ]);
  });

  it("skips the week bucket unless asked", () => {
    const groups = groupByDay([at(17)], (i) => i.at, now);

    expect(summary(groups)).toEqual([["Earlier", ["10-17-9"]]]);
  });
});
