import type { SearchSnippet } from "@hako/db";
import { SearchItemsToolInput } from "@hako/schemas";
import { toItemListFilter } from "../../routes/item-filters.js";
import { defineTool } from "../define-tool.js";
import { describeItem } from "../describe-item.js";
import { oneLine, savedContent } from "../saved-content.js";

export const searchItems = defineTool({
  name: "search_items",
  level: "read",
  title: "Search the library",
  description: `Search the user's saved links, articles, videos and files, or list them when \`q\` has no words.
Filters go in \`q\`: tag:name, project:name, source:site, status:inbox|read|archived, type:link|article|video|post|file, no:project, is:untagged, is:failed, is:limited. A minus excludes: -tag:old.
Each result has its id and the passages that match, with their section, page or time. Use read_item to read more.`,
  input: SearchItemsToolInput,
  annotations: { readOnlyHint: true, openWorldHint: false },
  run({ services }, input) {
    const page = services.items.list(toItemListFilter(input));
    if (page.items.length === 0) return "No items found.";
    const results = page.items.map((item) =>
      [describeItem(item), ...(page.snippets?.get(item.id) ?? []).map(describeSnippet)].join("\n"),
    );
    const more = page.nextCursor
      ? `There are more results: call search_items again with the same arguments and cursor "${page.nextCursor}".`
      : "No more results.";
    return `${savedContent(results.join("\n\n"))}\n${more}`;
  },
});

function describeSnippet({ text, headingPath, page, time, note }: SearchSnippet): string {
  const place = [
    note && "in a note",
    headingPath && `section: ${headingPath}`,
    page && `page ${page}`,
    time !== undefined && `at ${Math.floor(time)}s`,
  ].filter(Boolean);
  return oneLine(`match${place.length > 0 ? ` (${place.join(", ")})` : ""}: ${text}`);
}
