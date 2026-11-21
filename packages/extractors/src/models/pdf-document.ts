import type { PdfText } from "./pdf-text.js";

// An open PDF. Read several pages from one, then `destroy` it: opening parses the whole file.
export type PdfDocument = {
  pages: number;
  title(): Promise<string | undefined>;
  // The text layer of a page (1-based); empty when the page has none.
  pageText(page: number): Promise<string>;
  // Every page's text and the title, in one go.
  readText(): Promise<PdfText>;
  // The page as PNG, for OCR. Fails with `pdf_page_timeout` when drawing takes over `timeoutMs`.
  renderPage(page: number, options: { dpi: number; timeoutMs: number }): Promise<Uint8Array>;
  destroy(): Promise<void>;
};
