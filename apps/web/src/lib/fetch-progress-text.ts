import type { ItemSummary } from "@hako/schemas";
import type { FetchState } from "@hako/ui";

type FetchProgress = ItemSummary["fetchProgress"];

// "Queued", "Fetching…" or "Retrying (2 of 3)"; a pending item without progress counts as fetching.
export function fetchProgressText(progress: FetchProgress): string {
  if (progress?.state === "queued") return "Queued";
  if (progress?.state === "retrying") {
    return `Retrying (${progress.attempt} of ${progress.maxAttempts})`;
  }
  return "Fetching…";
}

// The indicator state of an item: a pending one shows how far its job is.
export function fetchIndicatorState(item: ItemSummary): FetchState {
  if (item.fetchStatus !== "pending") return item.fetchStatus;
  if (item.fetchProgress?.state === "queued") return "queued";
  if (item.fetchProgress?.state === "retrying") return "retrying";
  return "pending";
}
