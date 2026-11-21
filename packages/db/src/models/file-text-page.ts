import type { FileTextSource } from "./file-text-source.js";

export type FileTextPage = {
  // 1-based for PDFs; 0 for a file without pages.
  page: number;
  source: FileTextSource;
  text: string;
};
