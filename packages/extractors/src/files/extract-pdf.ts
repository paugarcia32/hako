import { AppError, ValidationError } from "@hako/errors";
import { withTimeout } from "../limits/with-timeout.js";
import type { PdfText } from "../models/pdf-text.js";
import { fileUnreadable, pdfTimeout } from "./file-errors.js";
import { openPdf } from "./open-pdf.js";

const defaultTimeoutMs = 60_000;

// Text per page, read from the PDF's text layer. Pages without one come back empty (OCR reads
// them later). pdf.js works in a worker thread; past the deadline (opening and reading together)
// the worker is terminated.
export async function extractPdf(
  bytes: Uint8Array,
  { maxPages, timeoutMs = defaultTimeoutMs }: { maxPages: number; timeoutMs?: number },
): Promise<PdfText> {
  const deadline = Date.now() + timeoutMs;
  const pdf = await openPdf(bytes, { timeoutMs });
  try {
    if (pdf.pages > maxPages) {
      throw new ValidationError(
        "pdf_too_many_pages",
        "The PDF has too many pages",
        { pages: pdf.pages, maxPages },
        { publicFields: ["pages", "maxPages"] },
      );
    }
    return await withTimeout(pdf.readText(), Math.max(deadline - Date.now(), 0), async () => {
      await pdf.destroy();
      return pdfTimeout(timeoutMs);
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw fileUnreadable(err);
  } finally {
    await pdf.destroy();
  }
}
