import type { SearchSnippet } from "@hako/schemas";
import { formatDuration } from "@hako/ui/format";

// The short marker next to a passage: "¶ 6", "p. 7", "18:42", "Post", "Note".
export function passageRef(snippet: SearchSnippet, itemType: string): string {
  if (snippet.note) return "Note";
  if (snippet.time !== undefined) return formatDuration(Math.floor(snippet.time));
  if (snippet.paragraph !== undefined) return `¶ ${snippet.paragraph}`;
  if (snippet.page !== undefined) return `p. ${snippet.page}`;
  return itemType === "post" ? "Post" : "Text";
}
