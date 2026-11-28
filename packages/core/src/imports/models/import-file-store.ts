import type { StoredEntry } from "../../common/models/stored-entry.js";

// The uploaded file, kept until the import ends.
export type ImportFileStore = {
  write(importId: string, bytes: Uint8Array): Promise<void>;
  read(importId: string): Promise<Uint8Array | undefined>;
  remove(importId: string): Promise<void>;
  list(): Promise<StoredEntry[]>;
};
