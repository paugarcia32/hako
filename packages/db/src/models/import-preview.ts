import type { ImportFolderCount } from "./import-folder-count.js";

export type ImportPreview = {
  counts: {
    total: number;
    new: number;
    existing: number;
    trashed: number;
    invalid: number;
    duplicateInFile: number;
  };
  dropped: { favorites: number; highlights: number; private: number };
  folders: ImportFolderCount[];
  topTags: { name: string; count: number }[];
};
