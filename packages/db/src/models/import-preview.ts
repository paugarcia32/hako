import type { ImportFolderCount } from "./import-folder-count.js";

// Worked out once when the file is read, so the preview never scans the entries again.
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
