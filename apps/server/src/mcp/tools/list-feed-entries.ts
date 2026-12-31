import type { FeedEntryRecord } from "@hako/db";
import { ListFeedEntriesToolInput } from "@hako/schemas";
import { toFeedEntryListFilter } from "../../routes/feed-filters.js";
import { defineTool } from "../define-tool.js";
import { fieldLines, savedContent } from "../saved-content.js";

export const listFeedEntries = defineTool({
  name: "list_feed_entries",
  level: "read",
  title: "List feed entries",
  description:
    "What the feeds the user follows have published, newest first: the unread entries, or all or the dismissed ones with `view`. Each has a short summary only: to read the whole text, save it with save_feed_entry if you have it. Listing entries does not mark them as read.",
  input: ListFeedEntriesToolInput,
  annotations: { readOnlyHint: true, openWorldHint: false },
  run({ services }, input) {
    const { entries, nextCursor } = services.feedEntries.list(toFeedEntryListFilter(input));
    if (entries.length === 0) return "No entries found.";
    const more = nextCursor
      ? `There are more entries: call list_feed_entries again with the same arguments and cursor "${nextCursor}".`
      : "No more entries.";
    return `${savedContent(entries.map(describeEntry).join("\n\n"))}\n${more}`;
  },
});

function describeEntry(entry: FeedEntryRecord): string {
  const { feed, item } = entry;
  return fieldLines([
    ["title", entry.title],
    ["id", entry.id],
    ["url", entry.url],
    ["feed", `${feed.title} (${feed.id})`],
    ["author", entry.author],
    ["published", entry.publishedAt.toISOString()],
    ["saved as item", item && !item.trashed ? item.id : undefined],
    ["summary", entry.summaryMd],
  ]);
}
