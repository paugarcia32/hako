import type { ApiKeySummary } from "@hako/schemas";
import { formatShortDate } from "@hako/ui/format";
import type { KeyNote } from "../models/key-note.js";
import { clockTime } from "./agent-labels.js";

export const unusedKeyDays = 90;

const minute = 60_000;
const day = 24 * 60 * minute;

export function keyCountLabel(count: number): string {
  return `${count} ${count === 1 ? "key" : "keys"}`;
}

export function formatKeyCreated(iso: string, now: Date = new Date()): string {
  if (now.getTime() - new Date(iso).getTime() < minute) return "Just now";
  return formatShortDate(iso, now);
}

export function formatKeyLastUsed(iso: string | undefined, now: Date = new Date()): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return `${clockTime(iso)} today`;
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday ${clockTime(iso)}`;
  return formatShortDate(iso, now);
}

export function unusedDays(key: ApiKeySummary, now: Date = new Date()): number | undefined {
  const since = new Date(key.lastUsedAt ?? key.createdAt);
  const days = Math.floor((now.getTime() - since.getTime()) / day);
  return days > unusedKeyDays ? days : undefined;
}

export function keyNotes(
  key: ApiKeySummary,
  recentActions: number,
  now: Date = new Date(),
): KeyNote[] {
  const notes: KeyNote[] = [];
  if (recentActions > 0) {
    const changes = recentActions === 1 ? "1 change" : `${recentActions} changes`;
    notes.push({ text: `${changes} in the last day`, warning: false });
  }
  const unused = unusedDays(key, now);
  if (unused !== undefined) notes.push({ text: `Unused for ${unused} days`, warning: true });
  return notes;
}
