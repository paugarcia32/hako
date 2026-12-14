import { formatShortDate } from "@hako/ui/format";

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const day = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// "Today", "Yesterday", "Mon" within the last week, then "Oct 3".
export function dayLabel(iso: string | undefined, now: Date = new Date()): string {
  if (!iso) return "–";
  const date = new Date(iso);
  const days = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / day);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return weekday.format(date);
  return formatShortDate(iso, now);
}
