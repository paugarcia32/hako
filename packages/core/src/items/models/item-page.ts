import type { ItemRecord, SearchSnippet } from "@hako/db";

export type ItemPage = {
  items: ItemRecord[];
  snippets?: Map<string, SearchSnippet[]>;
  nextCursor?: string;
};
