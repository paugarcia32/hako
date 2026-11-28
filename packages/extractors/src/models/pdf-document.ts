import type { PdfText } from "./pdf-text.js";

// Opening parses the whole file: read several pages from one, then `destroy` it.
export type PdfDocument = {
  pages: number;
  title(): Promise<string | undefined>;
  pageText(page: number): Promise<string>;
  readText(): Promise<PdfText>;
  renderPage(page: number, options: { dpi: number; timeoutMs: number }): Promise<Uint8Array>;
  destroy(): Promise<void>;
};
