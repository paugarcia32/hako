import type { ProjectSummary } from "@hako/schemas";
import { formatItemCount } from "@hako/ui/format";
import { plural } from "./tag-labels.js";

// "4 projects · 85 items".
export function projectsSummary(projects: ProjectSummary[]): string {
  const items = projects.reduce(
    (sum, { counts }) => sum + counts.inbox + counts.read + counts.archived,
    0,
  );
  return `${plural(projects.length, "project")} · ${formatItemCount(items)}`;
}

export function trashNote(retentionDays: number | null | undefined): string {
  if (retentionDays === undefined) return "Deleted projects stay in the Trash.";
  if (retentionDays === null) return "Deleted projects stay in the Trash until you empty it.";
  return `Deleted projects stay in the Trash for ${retentionDays} days.`;
}
