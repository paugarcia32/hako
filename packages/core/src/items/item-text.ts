import type { ItemContentRecord, ItemType, Repositories } from "@hako/db";
import { chunkerVersion } from "@hako/extractors";
import { minArticleWords } from "../ingestion/fetch-item-handler.js";
import { itemChunks } from "../search/item-chunks.js";

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function typeForWords(wordCount: number, current: ItemType): ItemType {
  if (current === "video" || current === "post") return current;
  return wordCount >= minArticleWords ? "article" : "link";
}

export function storeItemText(
  repos: Repositories,
  itemId: string,
  content: Pick<ItemContentRecord, "contentMd" | "wordCount" | "extractedAt">,
): void {
  repos.itemContent.upsert({ itemId, ...content, indexVersion: chunkerVersion });
  repos.chunks.replaceForItem(
    itemId,
    itemChunks(content.contentMd, repos.itemTranscripts.find(itemId)),
  );
}

export function dropItemText(repos: Repositories, itemId: string): void {
  repos.itemContent.delete(itemId);
  repos.chunks.replaceForItem(itemId, itemChunks(undefined, repos.itemTranscripts.find(itemId)));
}
