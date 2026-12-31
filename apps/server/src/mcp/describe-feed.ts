import { effectiveDestination, feedDisplayTitle, isFailing } from "@hako/core/feeds";
import type { FeedWithUnread } from "@hako/db";
import { oneLine } from "./saved-content.js";

export function describeFeed(feed: FeedWithUnread): string {
  const destination = effectiveDestination(feed);
  const target = destination === "project" ? `project ${feed.project?.name}` : "the inbox";
  const facts = [
    `id ${feed.id}`,
    `${feed.unreadCount} unread`,
    destination !== "feeds" && `new entries are saved to ${target}`,
    isFailing(feed) && "failing to update",
  ].filter(Boolean);
  return oneLine(`${feedDisplayTitle(feed)} (${facts.join(", ")}): ${feed.url}`);
}
