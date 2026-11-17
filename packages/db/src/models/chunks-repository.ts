import type { ChunkRecord } from "./chunk-record.js";
import type { NewChunk } from "./new-chunk.js";

export type ChunksRepository = {
  listForItem(itemId: string): ChunkRecord[];
  replaceForItem(itemId: string, chunks: NewChunk[]): void;
  deleteForItem(itemId: string): void;
};
