import type { Feed, FeedEntry, FeedKind } from "@hako/schemas";
import type { IconName } from "@hako/ui";
import type { EntryDayGroup } from "../models/entry-day-group.js";
import { formatRowDate } from "./format.js";

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const timeOfDay = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const monthDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

const formats: Record<FeedKind, string> = {
  rss: "RSS",
  atom: "Atom",
  json: "JSON Feed",
  youtube: "YouTube",
};

const reasons: Record<string, string> = {
  fetch_http_4xx: "The site refused the feed",
  fetch_http_5xx: "The site had an error",
  fetch_timeout: "Timed out",
  fetch_network: "Unreachable",
  fetch_dns: "Host not found",
  fetch_rate_limited: "Rate limited",
  fetch_blocked: "Private address",
  fetch_too_large: "Too large",
  fetch_too_many_redirects: "Too many redirects",
  fetch_unsupported_type: "Not a feed",
  feed_invalid: "Not a valid feed",
  not_a_feed: "Not a feed any more",
};

export function feedIcon(kind: FeedKind): IconName {
  return kind === "youtube" ? "video" : "rss";
}

export function feedFormat(kind: FeedKind): string {
  return formats[kind];
}

export function failureReason(code: string | undefined): string {
  return (code && reasons[code]) ?? "Refresh failed";
}

function sameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}

function dayKey(date: Date, now: Date): EntryDayGroup["key"] {
  if (sameDay(date, now)) return "today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return sameDay(date, yesterday) ? "yesterday" : "earlier";
}

const groupLabels: Record<EntryDayGroup["key"], string> = {
  today: "Today",
  yesterday: "Yesterday",
  earlier: "Earlier",
};

// Entries come newest first, so each day group is one run of the list.
export function groupEntriesByDay(entries: FeedEntry[], now = new Date()): EntryDayGroup[] {
  const groups: EntryDayGroup[] = [];
  for (const entry of entries) {
    const key = dayKey(new Date(entry.publishedAt), now);
    const last = groups.at(-1);
    if (last?.key === key) last.entries.push(entry);
    else groups.push({ key, label: groupLabels[key], entries: [entry] });
  }
  return groups;
}

export function entryTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (sameDay(date, now)) return timeOfDay.format(date);
  return formatRowDate(iso, now);
}

export function timeAgo(iso: string, now = new Date()): string {
  const elapsed = Math.max(0, now.getTime() - new Date(iso).getTime());
  if (elapsed < minute) return "just now";
  if (elapsed < hour) return `${Math.floor(elapsed / minute)} min ago`;
  if (elapsed < day) return `${Math.floor(elapsed / hour)} h ago`;
  const days = Math.floor(elapsed / day);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return `on ${monthDay.format(new Date(iso))}`;
}

export function frequencyLabel(perMonth: number, lastEntryAt?: string, now = new Date()): string {
  const rate =
    perMonth === 0
      ? "Fewer than one post a month"
      : `About ${perMonth} post${perMonth === 1 ? "" : "s"} a month`;
  return lastEntryAt ? `${rate} · last one ${timeAgo(lastEntryAt, now)}` : rate;
}

export function destinationLabel(feed: Pick<Feed, "destination" | "project">): string {
  if (feed.destination === "inbox") return "Inbox";
  if (feed.destination === "project" && feed.project) return feed.project.name;
  return "Feeds";
}

export function savedLabel(entry: FeedEntry): string | undefined {
  if (entry.outcome !== "saved" || !entry.item) return undefined;
  if (entry.item.state === "trashed") return "Saved, now in trash";
  return `Saved to ${entry.item.project?.name ?? "Inbox"}`;
}

export function sinceLabel(feed: Feed): string | undefined {
  return feed.lastSuccessAt ? `since ${monthDay.format(new Date(feed.lastSuccessAt))}` : undefined;
}
