import type { ItemSearchQuery } from "./item-search-query.js";
import type { RelatedItemsQuery } from "./related-items-query.js";
import type { SearchSnippet } from "./search-snippet.js";
import type { SearchText } from "./search-text.js";

// Documents are what FTS indexes, chunks and items' fields, in every library: the index has no owner.
export type SearchRepository = {
  searchItemIds(query: ItemSearchQuery): string[];
  snippets(itemIds: string[], text: SearchText): Map<string, SearchSnippet[]>;
  documentCount(): number;
  // Counts stop past `upTo`, so a word in every document costs no more than a rare one.
  termDocuments(terms: string[], upTo: number): Map<string, number>;
  // Items matching at least `minTerms` of the terms, by the weight of those they match, then items sharing a tag.
  relatedItemIds(query: RelatedItemsQuery): string[];
};
