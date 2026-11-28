import type { ItemTranscriptRecord } from "./item-transcript-record.js";

export type ItemTranscriptRepository = {
  find(itemId: string): ItemTranscriptRecord | undefined;
  replace(transcript: Omit<ItemTranscriptRecord, "createdAt">): void;
  listIdsIndexedBefore(version: number): string[];
  setIndexVersion(itemId: string, version: number): void;
  delete(itemId: string): void;
};
