import type { ChunkRecord } from "./chunk-record.js";
import type { NewChunk } from "./new-chunk.js";

// `…ForItem` methods only touch the item's content chunks; note chunks go through `…ForNote`.
export type ChunksRepository = {
  listForItem(itemId: string): ChunkRecord[];
  replaceForItem(itemId: string, chunks: NewChunk[]): void;
  deleteForItem(itemId: string): void;
  listForNote(noteId: string): ChunkRecord[];
  replaceForNote(note: { id: string; itemId: string }, chunks: NewChunk[]): void;
};
