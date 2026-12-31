import type { ItemSummary } from "@hako/schemas";

export type ItemMetaSource = Pick<
  ItemSummary,
  "url" | "siteName" | "type" | "wordCount" | "durationSeconds"
>;
