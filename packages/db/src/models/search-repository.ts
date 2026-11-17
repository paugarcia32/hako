import type { ItemSearchQuery } from "./item-search-query.js";
import type { SearchSnippet } from "./search-snippet.js";
import type { SearchText } from "./search-text.js";

export type SearchRepository = {
  searchItemIds(query: ItemSearchQuery): string[];
  snippets(itemIds: string[], text: SearchText): Map<string, SearchSnippet[]>;
};
