import type { ItemSummary } from "@hako/schemas";
import { jobErrorText, limitedText } from "./job-messages.js";

export function fetchErrorMessage(code: string | undefined): string {
  return code ? jobErrorText({ code }).line : "The page could not be fetched.";
}

// The short reason shown next to an item's fetch state in lists.
export function fetchReason(item: ItemSummary): string | undefined {
  if (item.fetchStatus === "failed") {
    return item.fetchFailure
      ? jobErrorText(item.fetchFailure).line
      : fetchErrorMessage(item.fetchError);
  }
  if (item.fetchStatus === "limited") return limitedText(item.fetchError, item.url).line;
  return undefined;
}

// "403 Forbidden · the site blocked the fetch" becomes "403 Forbidden".
export function fetchShortReason(item: ItemSummary): string | undefined {
  return fetchReason(item)?.split(" · ")[0];
}
