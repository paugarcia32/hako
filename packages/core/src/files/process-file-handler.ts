import type { FileTextPage } from "@hako/db";
import { extractPdf } from "@hako/extractors";
import type { JobHandler } from "@hako/jobs";
import { type FileKind, isImageKind, ProcessFilePayload } from "@hako/schemas";
import { ValidationError } from "../errors.js";
import { ocrFileJob } from "./file-jobs.js";
import { maxPdfPages } from "./file-limits.js";
import { indexFileText } from "./index-file-text.js";
import type { ExtractedFileText } from "./models/extracted-file-text.js";
import type { FileDeps } from "./models/file-deps.js";

// Reads a file item's text: a PDF's text layer per page, Markdown and plain text whole. The text
// is kept (`file_text`) and chunked from there. Pages or images without text are queued for OCR.
export function createProcessFileHandler(deps: FileDeps): JobHandler<ProcessFilePayload> {
  const { store } = deps;

  return {
    payload: ProcessFilePayload,
    visibility: "user",

    hooks: {
      onRetry({ itemId }, repos) {
        repos.items.setFetchStatus(itemId, "pending");
      },
      onCancel({ itemId }, repos) {
        repos.items.setFetchStatus(itemId, "skipped");
      },
      onDismiss({ itemId }, repos) {
        repos.items.setFetchStatus(itemId, "skipped");
      },
    },

    async run({ itemId }, { log, progress }) {
      const item = store.items.findById(itemId);
      if (!item?.file) {
        log.debug({ itemId }, "file item deleted or in the trash, not processed");
        return;
      }
      const { file } = item;
      const bytes = await deps.assets.readFile(file.id);
      if (!bytes) throw new ValidationError("file_unreadable", "The file is missing from disk", {});

      progress({ step: "extracting_text" });
      const extracted = await readFileText(file.kind, bytes);
      const needsOcr = isImageKind(file.kind) || extracted.blankPages > 0;

      const now = deps.now();
      const chunks = store.transaction((repos) => {
        const current = repos.items.findById(itemId);
        if (!current) return 0;
        if (extracted.pageCount !== undefined)
          repos.assets.setPageCount(file.id, extracted.pageCount);
        if (extracted.title && current.titleSource === "default") {
          repos.items.setTitle(itemId, extracted.title, "extracted", now);
        }
        repos.fileText.replaceForAsset(file.id, extracted.pages);
        const count = indexFileText(repos, current);
        repos.items.setFetchStatus(itemId, "ok");
        if (needsOcr) deps.enqueue(ocrFileJob(itemId), repos.jobs);
        return count;
      });
      log.info({ itemId, kind: file.kind, chunks, needsOcr }, "file processed");
    },

    onFailed({ itemId }, failure, repos, { log }) {
      repos.items.setFetchStatus(itemId, "failed", failure.code);
      log.warn({ itemId, code: failure.code }, "file processing failed");
    },
  };
}

async function readFileText(kind: FileKind, bytes: Uint8Array): Promise<ExtractedFileText> {
  if (kind === "pdf") {
    const pdf = await extractPdf(bytes, { maxPages: maxPdfPages });
    const pages: FileTextPage[] = pdf.pages.flatMap((text, index) =>
      text === "" ? [] : [{ page: index + 1, source: "text_layer" as const, text }],
    );
    return {
      pages,
      pageCount: pdf.pages.length,
      blankPages: pdf.pages.length - pages.length,
      ...(pdf.title && { title: pdf.title }),
    };
  }
  if (kind === "md" || kind === "txt") {
    const text = new TextDecoder("utf-8").decode(bytes);
    const title = kind === "md" ? firstHeading(text) : undefined;
    return {
      pages: [{ page: 0, source: "text_layer", text }],
      blankPages: 0,
      ...(title && { title }),
    };
  }
  return { pages: [], blankPages: 0 };
}

function firstHeading(markdown: string): string | undefined {
  const match = /^#\s+(.+)$/m.exec(markdown);
  return match?.[1]?.trim() || undefined;
}
