import type { FileTextPage } from "@hako/db";
import { imageToPng, openPdf } from "@hako/extractors";
import type { JobHandler } from "@hako/jobs";
import { OcrFilePayload } from "@hako/schemas";
import { AppError, ValidationError } from "../errors.js";
import { ocrDpi, ocrPageTimeoutMs } from "./file-limits.js";
import { indexFileText } from "./index-file-text.js";
import type { OcrFileDeps } from "./models/ocr-file-deps.js";

// A page that takes too long to draw or read is skipped, not failed.
const skippedCodes = new Set(["pdf_page_timeout", "ocr_timeout"]);
const isSkipped = (err: unknown) => err instanceof AppError && skippedCodes.has(err.code);

// Reads the text of what has none: the pages of a scanned PDF and images. Pages that already
// have a text layer keep it.
export function createOcrFileHandler(deps: OcrFileDeps): JobHandler<OcrFilePayload> {
  const { store } = deps;

  return {
    payload: OcrFilePayload,
    visibility: "user",

    async run({ itemId }, { log, progress }) {
      const item = store.items.findById(itemId);
      if (!item?.file) return;
      const { file } = item;
      const bytes = await deps.assets.readFile(file.id);
      if (!bytes) throw new ValidationError("file_unreadable", "The file is missing from disk", {});

      const read: FileTextPage[] = [];
      let skipped = 0;

      if (file.kind === "pdf") {
        const withText = new Set(store.fileText.listForAsset(file.id).map((row) => row.page));
        const pdf = await openPdf(bytes);
        try {
          const scanned = Array.from({ length: pdf.pages }, (_, i) => i + 1)
            .filter((page) => !withText.has(page))
            .slice(0, deps.maxOcrPages);
          for (const [index, page] of scanned.entries()) {
            progress({ step: "ocr_page", done: index, total: scanned.length });
            try {
              const png = await pdf.renderPage(page, {
                dpi: ocrDpi,
                timeoutMs: ocrPageTimeoutMs,
              });
              const text = await deps.ocr.recognize(png, { timeoutMs: ocrPageTimeoutMs });
              // A blank page is kept too (empty), so a later run doesn't read it again.
              read.push({ page, source: "ocr", text });
            } catch (err) {
              if (!isSkipped(err)) throw err;
              skipped++;
            }
          }
        } finally {
          await pdf.destroy();
        }
      } else {
        progress({ step: "ocr_page", done: 0, total: 1 });
        const png = await imageToPng(bytes);
        const text = await deps.ocr.recognize(png, { timeoutMs: ocrPageTimeoutMs });
        read.push({ page: 0, source: "ocr", text });
      }

      const chunks = store.transaction((repos) => {
        const current = repos.items.findById(itemId);
        if (!current) return 0;
        repos.fileText.upsertPages(file.id, read);
        return indexFileText(repos, current);
      });
      log.info({ itemId, kind: file.kind, read: read.length, skipped, chunks }, "file read by OCR");
    },
  };
}
