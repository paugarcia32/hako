import type { DayGroup, DayGroupKey } from "../models/day-group.js";

const labels: Record<DayGroupKey, string> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "Earlier this week",
  earlier: "Earlier",
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date: Date): Date {
  const start = startOfDay(date);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function dayKey(date: Date, now: Date, withWeek: boolean): DayGroupKey {
  const today = startOfDay(now);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const day = startOfDay(date);
  if (day.getTime() === today.getTime()) return "today";
  if (day.getTime() === yesterday.getTime()) return "yesterday";
  if (withWeek && day >= startOfWeek(now) && day < yesterday) return "week";
  return "earlier";
}

// The list comes newest first, so each day group is one run of the list.
export function groupByDay<T>(
  list: T[],
  dateOf: (entry: T) => string,
  now = new Date(),
  { withWeek = false }: { withWeek?: boolean } = {},
): DayGroup<T>[] {
  const groups: DayGroup<T>[] = [];
  for (const entry of list) {
    const key = dayKey(new Date(dateOf(entry)), now, withWeek);
    const last = groups.at(-1);
    if (last?.key === key) last.items.push(entry);
    else groups.push({ key, label: labels[key], items: [entry] });
  }
  return groups;
}
