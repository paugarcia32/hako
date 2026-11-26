import type { ProjectSummary } from "@hako/schemas";
import { formatItemCount, formatShortDate } from "./format.js";
import { plural } from "./tag-labels.js";

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const day = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// "4 projects · 85 items".
export function projectsSummary(projects: ProjectSummary[]): string {
  const items = projects.reduce(
    (sum, { counts }) => sum + counts.inbox + counts.read + counts.archived,
    0,
  );
  return `${plural(projects.length, "project")} · ${formatItemCount(items)}`;
}

// "Today", "Yesterday", "Mon" within the last week, then "Oct 3".
export function lastAddedLabel(iso: string | undefined, now: Date = new Date()): string {
  if (!iso) return "–";
  const date = new Date(iso);
  const days = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / day);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return weekday.format(date);
  return formatShortDate(iso, now);
}

export function trashNote(retentionDays: number | null | undefined): string {
  if (retentionDays === undefined) return "Deleted projects stay in the Trash.";
  if (retentionDays === null) return "Deleted projects stay in the Trash until you empty it.";
  return `Deleted projects stay in the Trash for ${retentionDays} days.`;
}
