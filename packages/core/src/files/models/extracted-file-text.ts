import type { FileTextPage } from "@hako/db";

export type ExtractedFileText = {
  pages: FileTextPage[];
  pageCount?: number;
  blankPages: number;
  title?: string;
};
