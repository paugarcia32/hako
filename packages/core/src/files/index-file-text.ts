import type { ItemRecord, NewChunk, Repositories } from "@hako/db";
import { chunkerVersion } from "@hako/extractors";
import { toNewChunks } from "../search/to-new-chunks.js";

// A file item's chunks, made from the text stored per page (`file_text`): the text layer and what
// OCR read. Records the chunker version, so a new chunker makes them again without the file.
export function indexFileText(repos: Repositories, item: ItemRecord): number {
  if (!item.file) return 0;
  const chunks: NewChunk[] = repos.fileText
    .listForAsset(item.file.id)
    .flatMap(({ page, text }) =>
      toNewChunks(text).map((chunk) => (page > 0 ? { ...chunk, page } : chunk)),
    );
  repos.chunks.replaceForItem(item.id, chunks);
  repos.assets.setIndexVersion(item.file.id, chunkerVersion);
  return chunks.length;
}
