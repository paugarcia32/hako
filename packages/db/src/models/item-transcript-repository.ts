import type { ItemTranscriptRecord } from "./item-transcript-record.js";

export type ItemTranscriptRepository = {
  find(itemId: string): ItemTranscriptRecord | undefined;
  // Replaces the item's transcript; `createdAt` is kept when there was one.
  replace(transcript: Omit<ItemTranscriptRecord, "createdAt">): void;
  listIdsIndexedBefore(version: number): string[];
  setIndexVersion(itemId: string, version: number): void;
  delete(itemId: string): void;
};
