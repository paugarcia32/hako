import type { ImportEntryRecord } from "@hako/db";

export type ImportEntryPageView = {
  entries: ImportEntryRecord[];
  nextCursor?: string;
};
