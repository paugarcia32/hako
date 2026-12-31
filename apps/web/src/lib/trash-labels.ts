import { formatDate } from "@hako/ui/format";

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

export function entryLabel(entry: {
  itemCount: number;
  preview: { title: string }[];
  project?: { name: string };
}): string {
  if (entry.project) {
    return entry.itemCount > 0
      ? `${entry.project.name} · ${entry.itemCount} item${entry.itemCount === 1 ? "" : "s"}`
      : entry.project.name;
  }
  const [first] = entry.preview;
  return entry.itemCount === 1 && first ? first.title : `${entry.itemCount} items`;
}

export function deletedLabel(iso: string, now: Date = new Date()): string {
  const elapsed = now.getTime() - new Date(iso).getTime();
  if (elapsed < minute) return "Deleted just now";
  if (elapsed < hour) return `Deleted ${Math.floor(elapsed / minute)} min ago`;
  if (elapsed < day) return `Deleted ${Math.floor(elapsed / hour)} h ago`;
  return `Deleted ${formatDate(iso)}`;
}

export function purgeLabel(iso: string | undefined, now: Date = new Date()): string | undefined {
  if (!iso) return undefined;
  const days = Math.ceil((new Date(iso).getTime() - now.getTime()) / day);
  if (days <= 0) return "deleted forever at the next cleanup";
  return `deleted forever in ${days} day${days === 1 ? "" : "s"}`;
}

export function retentionLabel(days: number | null): string {
  return days === null ? "Never" : `${days} days`;
}
