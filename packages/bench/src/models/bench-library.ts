import type { Db, Store } from "@hako/db";
import type { LibraryProfile } from "./library-profile.js";

export type BenchLibrary = {
  db: Db;
  store: Store;
  profile: LibraryProfile;
  path: string;
  // Set on a copy: closing the library removes it.
  tempDir?: string;
};
