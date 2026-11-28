import type { ItemSummary } from "@hako/schemas";

const wordsPerMinute = 230;

export function readingMinutes(wordCount: number | undefined): number | undefined {
  if (!wordCount) return undefined;
  return Math.max(1, Math.round(wordCount / wordsPerMinute));
}

export function formatReadingTime(wordCount: number | undefined): string | undefined {
  const minutes = readingMinutes(wordCount);
  return minutes === undefined ? undefined : `${minutes} min read`;
}

// TODO(reading-time): files keep their text in `file_text`, not `item_content`, so PDFs get none.
export function itemReadingTime(item: Pick<ItemSummary, "type" | "wordCount">): string | undefined {
  return item.type === "video" ? undefined : formatReadingTime(item.wordCount);
}
