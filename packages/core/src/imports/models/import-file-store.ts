import type { StoredEntry } from "../../common/models/stored-entry.js";

// The uploaded file, kept until the import ends.
export type ImportFileStore = {
  write(importId: string, bytes: Uint8Array): Promise<void>;
  read(importId: string): Promise<Uint8Array | undefined>;
  // Also removes a `.tmp` left by a write that never finished.
  remove(importId: string): Promise<void>;
  list(): Promise<StoredEntry[]>;
};
