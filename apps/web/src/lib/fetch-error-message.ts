import type { ItemSummary } from "@hako/schemas";
import { jobErrorText, limitedText } from "./job-messages.js";

export function fetchErrorMessage(code: string | undefined): string {
  return code ? jobErrorText({ code }).line : "The page could not be fetched.";
}

// The short reason shown next to an item's fetch state in lists.
export function fetchReason(item: ItemSummary): string | undefined {
  if (item.fetchStatus === "failed") return fetchErrorMessage(item.fetchError);
  if (item.fetchStatus === "limited") return limitedText(item.fetchError, item.url).line;
  return undefined;
}
