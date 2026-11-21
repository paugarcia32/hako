import type { FileTextPage } from "@hako/db";

export type ExtractedFileText = {
  // Pages with text only; a PDF page without a text layer is left for OCR.
  pages: FileTextPage[];
  // PDF only: all its pages, with or without text.
  pageCount?: number;
  blankPages: number;
  title?: string;
};
