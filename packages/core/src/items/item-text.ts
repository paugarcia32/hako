import type { ItemContentRecord, ItemType, Repositories } from "@hako/db";
import { chunkerVersion } from "@hako/extractors";
import { minArticleWords } from "../ingestion/fetch-item-handler.js";
import { toNewChunks } from "../search/to-new-chunks.js";

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function typeForWords(wordCount: number): ItemType {
  return wordCount >= minArticleWords ? "article" : "link";
}

// Stores text as the item's content and indexes it for search, like a fetched article.
export function storeItemText(
  repos: Repositories,
  itemId: string,
  content: Pick<ItemContentRecord, "contentMd" | "wordCount" | "extractedAt">,
): void {
  repos.itemContent.upsert({ itemId, ...content, indexVersion: chunkerVersion });
  repos.chunks.replaceForItem(itemId, toNewChunks(content.contentMd));
}

export function dropItemText(repos: Repositories, itemId: string): void {
  repos.itemContent.delete(itemId);
  repos.chunks.replaceForItem(itemId, []);
}
