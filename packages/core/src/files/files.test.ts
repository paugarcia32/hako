import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chunkerVersion, createOcrEngine, ServedFileError } from "@hako/extractors";
import {
  buildPdf,
  type FixturePage,
  pngWithText,
  scannedPageImage,
} from "@hako/extractors/testing";
import { afterAll, describe, expect, it, onTestFinished } from "vitest";
import { createAssetStore } from "../images/create-asset-store.js";
import { createSweepAssetsHandler } from "../images/sweep-assets-handler.js";
import { enqueuePendingFetches } from "../ingestion/enqueue-pending-fetches.js";
import { createFetchItemHandler } from "../ingestion/fetch-item-handler.js";
import { createItemService } from "../items/item-service.js";
import { createNoteService } from "../notes/note-service.js";
import { trackOperations } from "../operations/operation-tracking.js";
import { enqueueStaleIndexes } from "../search/enqueue-stale-indexes.js";
import { createIndexItemHandler } from "../search/index-item-handler.js";
import { createTestRuntime, pageItemFetcher, testJobContext, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createUndoService } from "../undo/undo-service.js";
import { ocrFileJobType, processFileJobType } from "./file-jobs.js";
import { maxPdfPages } from "./file-limits.js";
import { createOcrFileHandler } from "./ocr-file-handler.js";
import { createProcessFileHandler } from "./process-file-handler.js";
import { createFileService } from "./save-file.js";

const { ctx } = testJobContext();
const text = (value: string) => new TextEncoder().encode(value);

const ocr = createOcrEngine({ langs: ["eng"] });
afterAll(() => ocr.close());

function setUp(options: { maxFileBytes?: number } = {}) {
  const runtime = createTestRuntime();
  const dataDir = mkdtempSync(join(tmpdir(), "hako-files-"));
  onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));
  const deps = {
    ...runtime,
    assets: createAssetStore(dataDir),
    maxFileBytes: options.maxFileBytes ?? 50 * 1024 * 1024,
  };
  const files = createFileService(deps);
  const items = createItemService(runtime);
  const undo = createUndoService(runtime);
  const trash = createTrashService(runtime);
  const processFile = createProcessFileHandler(deps);
  const ocrFile = createOcrFileHandler({ ...deps, ocr, maxOcrPages: 5 });
  return {
    ...runtime,
    deps,
    files,
    items,
    undo,
    trash,
    store: runtime.store,
    save: (bytes: Uint8Array, filename: string) => files.save(user, { bytes, filename }),
    process: (itemId: string) => processFile.run({ itemId }, ctx),
    runOcr: (itemId: string) => ocrFile.run({ itemId }, ctx),
  };
}

describe("saving a file", () => {
  it("makes a file item with no URL, keeps the original and queues processing", async () => {
    const { save, store, enqueued } = setUp();
    const { item, created } = await save(buildPdf([{ text: "Hello" }]), "Quarterly report.pdf");

    expect(created).toBe(true);
    expect(item).toMatchObject({ type: "file", title: "Quarterly report", fetchStatus: "pending" });
    expect(item.url).toBeUndefined();
    expect(item.file).toMatchObject({ kind: "pdf", mimeType: "application/pdf" });
    expect(store.items.findById(item.id)?.url).toBeUndefined();
    expect(enqueued.map((job) => job.type)).toContain(processFileJobType);
  });

  it("refuses a type Hako cannot read", async () => {
    const { save } = setUp();
    await expect(save(text("<html>hi</html>"), "page.html")).rejects.toMatchObject({
      code: "file_unsupported",
    });
  });

  it("refuses a file over the configured size, with the limit in the details", async () => {
    const { save } = setUp({ maxFileBytes: 100 });
    const error = await save(text(`# Notes\n${"x".repeat(200)}`), "notes.md").catch((e) => e);
    expect(error).toMatchObject({ code: "file_too_large" });
    expect(error.publicDetails()).toMatchObject({ maxBytes: 100 });
  });

  it("returns the item it already has for the same content", async () => {
    const { save, items } = setUp();
    const bytes = text("# Same\n\nbody");
    const first = await save(bytes, "a.md");
    const second = await save(bytes, "renamed.md");

    expect(second.created).toBe(false);
    expect(second.item.id).toBe(first.item.id);
    expect(items.list({ limit: 10 }).items).toHaveLength(1);
  });

  it("restores a trashed file with the same content instead of making a new one", async () => {
    const { save, trash, store } = setUp();
    const first = await save(text("# Kept\n\nbody"), "kept.md");
    trash.trash(user, [first.item.id]);

    const again = await save(text("# Kept\n\nbody"), "kept.md");
    expect(again).toMatchObject({ created: false, restoredFromTrash: true });
    expect(again.item.id).toBe(first.item.id);
    expect(store.items.findById(first.item.id)).toBeDefined();
  });

  it("is undone: the item goes", async () => {
    const { save, undo, store } = setUp();
    const { result, operations } = trackOperations(() => save(text("# Once\n\nbody"), "once.md"));
    const { item } = await result;

    undo.undo(user, operations.at(-1)?.id ?? "");
    expect(store.items.findById(item.id)).toBeUndefined();
  });
});

describe("processing a file", () => {
  it("reads Markdown into chunks and takes the first heading as the title", async () => {
    const { save, process, store } = setUp();
    const { item } = await save(text("# Plan for Q3\n\n## Hiring\n\nTwo engineers."), "notes.md");
    await process(item.id);

    expect(store.items.findById(item.id)).toMatchObject({
      title: "Plan for Q3",
      titleSource: "extracted",
      fetchStatus: "ok",
    });
    const chunks = store.chunks.listForItem(item.id);
    expect(chunks.map((chunk) => chunk.text).join(" ")).toContain("Two engineers.");
  });

  it("keeps the name of a text file as its title", async () => {
    const { save, process, store } = setUp();
    const { item } = await save(text("plain words"), "log.txt");
    await process(item.id);
    expect(store.items.findById(item.id)).toMatchObject({ title: "log", titleSource: "default" });
  });

  it("reads a PDF page by page and keeps the page of each chunk", async () => {
    const { save, process, store } = setUp();
    const { item } = await save(
      buildPdf([{ text: "Revenue grew" }, { text: "Hiring plan" }], "Annual report"),
      "report.pdf",
    );
    await process(item.id);

    const chunks = store.chunks.listForItem(item.id);
    expect(chunks.find((chunk) => chunk.text.includes("Revenue grew"))?.page).toBe(1);
    expect(chunks.find((chunk) => chunk.text.includes("Hiring plan"))?.page).toBe(2);
    expect(store.items.findById(item.id)).toMatchObject({
      title: "Annual report",
      fetchStatus: "ok",
    });
    expect(store.assets.find(item.file?.id ?? "")?.pageCount).toBe(2);
  });

  it("queues OCR when a PDF page has no text layer", async () => {
    const { save, process, enqueued } = setUp();
    const { item } = await save(buildPdf([{ image: scannedPageImage("SCAN TEST") }]), "scan.pdf");
    await process(item.id);
    expect(enqueued.map((job) => job.type)).toContain(ocrFileJobType);
  });

  it("marks a file it cannot read as failed, with the reason", async () => {
    const runtime = setUp();
    const { store } = runtime;
    const { item } = await runtime.save(text("%PDF-1.4 not really a pdf"), "broken.pdf");
    await expect(runtime.process(item.id)).rejects.toMatchObject({ code: "file_unreadable" });
    const handler = createProcessFileHandler(runtime.deps);
    handler.onFailed?.({ itemId: item.id }, { code: "file_unreadable", message: "" }, store, ctx);
    expect(store.items.findById(item.id)).toMatchObject({
      fetchStatus: "failed",
      fetchError: "file_unreadable",
    });
  });

  it("refuses a PDF over the page limit and stores nothing", async () => {
    const { save, process, store } = setUp();
    const pages: FixturePage[] = Array.from({ length: maxPdfPages + 1 }, () => ({ text: "p" }));
    const { item } = await save(buildPdf(pages), "long.pdf");
    await expect(process(item.id)).rejects.toMatchObject({ code: "pdf_too_many_pages" });
    expect(store.chunks.listForItem(item.id)).toEqual([]);
  }, 60_000);
});

describe("OCR", () => {
  it("reads the scanned page and keeps the text layer of the others", async () => {
    const { save, process, runOcr, store } = setUp();
    const { item } = await save(
      buildPdf([{ text: "Typed page" }, { image: scannedPageImage("SCAN TEST") }]),
      "mixed.pdf",
    );
    await process(item.id);
    await runOcr(item.id);

    const chunks = store.chunks.listForItem(item.id);
    expect(chunks.find((chunk) => chunk.page === 1)?.text).toContain("Typed page");
    const scannedText = chunks
      .filter((chunk) => chunk.page === 2)
      .map((chunk) => chunk.text)
      .join(" ");
    expect(scannedText.replace(/\s+/g, " ").toUpperCase()).toContain("SCAN TEST");
  }, 120_000);

  it("reads an image file: its text becomes chunks without a page", async () => {
    const { save, process, runOcr, store } = setUp();
    const { item } = await save(await pngWithText("IMAGE WORDS"), "sign.png");
    await process(item.id);
    await runOcr(item.id);

    const chunks = store.chunks.listForItem(item.id);
    expect(
      chunks
        .map((chunk) => chunk.text)
        .join(" ")
        .toUpperCase(),
    ).toContain("IMAGE WORDS");
    expect(chunks.every((chunk) => chunk.page === undefined)).toBe(true);
    expect(store.items.findById(item.id)?.image).toBeDefined();
  }, 120_000);

  it("keeps what it read, so running again reads nothing twice", async () => {
    const { save, process, runOcr, store } = setUp();
    const { item } = await save(
      buildPdf([{ text: "Typed page" }, { image: scannedPageImage("SCAN TEST") }]),
      "mixed.pdf",
    );
    await process(item.id);
    await runOcr(item.id);
    const once = store.chunks.listForItem(item.id).map(({ text, page }) => ({ text, page }));

    await runOcr(item.id);

    expect(store.chunks.listForItem(item.id).map(({ text, page }) => ({ text, page }))).toEqual(
      once,
    );
    expect(store.fileText.listForAsset(item.file?.id ?? "").map((row) => row.source)).toEqual([
      "text_layer",
      "ocr",
    ]);
  }, 120_000);
});

describe("reading the original", () => {
  it("serves Markdown and text as plain text, so a browser never renders them", async () => {
    const { save, files } = setUp();
    const { item } = await save(text("# Title\n\n<script>x</script>"), "notes.md");
    const content = await files.read(item.id);
    expect(content.contentType).toBe("text/plain; charset=utf-8");
    expect(content.filename).toBe("notes.md");
  });

  it("serves a PDF with its own type", async () => {
    const { save, files } = setUp();
    const { item } = await save(buildPdf([{ text: "x" }]), "doc.pdf");
    expect((await files.read(item.id)).contentType).toBe("application/pdf");
  });
});

describe("a saved URL that is a file", () => {
  function fetchHandler(runtime: ReturnType<typeof setUp>, served: Uint8Array) {
    return createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: pageItemFetcher(async (url) => {
        throw new ServedFileError({ url, bytes: served });
      }),
      files: runtime.deps,
    });
  }

  it("becomes a file item, keeping the URL as its source", async () => {
    const runtime = setUp();
    const handler = fetchHandler(runtime, buildPdf([{ text: "From the web" }]));
    const { item } = runtime.items.create(user, { url: "https://papers.example/paper.pdf" });

    await handler.run({ itemId: item.id }, ctx);

    const converted = runtime.store.items.findById(item.id);
    expect(converted).toMatchObject({ type: "file", fetchStatus: "pending" });
    expect(converted?.url).toBeUndefined();
    expect(converted?.file).toMatchObject({
      kind: "pdf",
      originUrl: "https://papers.example/paper.pdf",
    });
    expect(runtime.enqueued.map((job) => job.type)).toContain(processFileJobType);
  });

  it("fails as file_exists when the file is already in Hako, and stays a link", async () => {
    const runtime = setUp();
    const pdf = buildPdf([{ text: "Uploaded first" }]);
    const uploaded = await runtime.save(pdf, "paper.pdf");
    const handler = fetchHandler(runtime, pdf);
    const { item } = runtime.items.create(user, { url: "https://papers.example/same.pdf" });

    const error = await handler.run({ itemId: item.id }, ctx).catch((e) => e);
    expect(error).toMatchObject({ code: "file_exists" });
    expect(error.publicDetails()).toEqual({ id: uploaded.item.id });
    expect(runtime.store.items.findById(item.id)).toMatchObject({ type: "link" });
  });
});

describe("file items on the paths links take", () => {
  it("keeps a file's chunks when the item is indexed again", async () => {
    const { save, process, store } = setUp();
    const { item } = await save(text("# Kept\n\nWords to find."), "kept.md");
    await process(item.id);

    await createIndexItemHandler({ store }).run({ itemId: item.id }, ctx);

    const words = store.chunks.listForItem(item.id).map((chunk) => chunk.text);
    expect(words.join(" ")).toContain("Words to find.");
  });

  it("keeps a PDF's chunks and indexes its notes when a stale note brings it to index_item", async () => {
    const runtime = setUp();
    const { save, process, store } = runtime;
    const { item } = await save(
      buildPdf([{ text: "Revenue grew" }, { text: "Hiring plan" }]),
      "report.pdf",
    );
    await process(item.id);
    createNoteService(runtime).setMine(user, item.id, "Read the hiring section");
    const content = () =>
      store.chunks.listForItem(item.id).map(({ text, page }) => ({ text, page }));
    const contentBefore = content();

    await createIndexItemHandler({ store }).run({ itemId: item.id }, ctx);

    expect(content()).toEqual(contentBefore);
    expect(contentBefore.find((chunk) => chunk.text.includes("Hiring plan"))?.page).toBe(2);
    const note = store.notes.listForItem(item.id)[0];
    expect(store.chunks.listForNote(note?.id ?? "").map((chunk) => chunk.text)).toEqual([
      "Read the hiring section",
    ]);
  });

  it("re-chunks a file from its stored text when the chunker changes, without the file", async () => {
    const { save, process, store, enqueue, enqueued, deps } = setUp();
    const { item } = await save(buildPdf([{ text: "Old chunker words" }]), "old.pdf");
    await process(item.id);
    const assetId = item.file?.id ?? "";
    store.assets.setIndexVersion(assetId, chunkerVersion - 1);
    store.chunks.replaceForItem(item.id, [{ text: "chunked the old way" }]);
    await deps.assets.remove(assetId);
    enqueued.length = 0;

    enqueueStaleIndexes({ store, enqueue });
    expect(enqueued.map((job) => job.dedupeKey)).toEqual([`index_item:${item.id}`]);
    await createIndexItemHandler({ store }).run({ itemId: item.id }, ctx);

    expect(store.chunks.listForItem(item.id)).toMatchObject([
      { text: "Old chunker words", page: 1 },
    ]);
    expect(store.assets.find(assetId)?.indexVersion).toBe(chunkerVersion);
  });

  it("refetching a file processes it again, one item or many", async () => {
    const { save, items, enqueued } = setUp();
    const { item } = await save(text("# A\n\nbody"), "a.md");
    enqueued.length = 0;

    items.refetch(user, item.id);
    items.refetchMany(user, [item.id]);

    expect(enqueued.map((job) => job.type)).toEqual([processFileJobType, processFileJobType]);
  });

  it("restoring a pending file from the trash queues its processing", async () => {
    const { save, trash, enqueued } = setUp();
    const { item } = await save(text("# B\n\nbody"), "b.md");
    trash.trash(user, [item.id]);
    enqueued.length = 0;

    trash.restore(user, { itemIds: [item.id] });

    expect(enqueued.map((job) => job.type)).toEqual([processFileJobType]);
  });

  it("queues pending files at startup with their own job", async () => {
    const { save, store, enqueue, enqueued } = setUp();
    await save(text("# C\n\nbody"), "c.md");
    enqueued.length = 0;

    enqueuePendingFetches({ store, enqueue });

    expect(enqueued.map((job) => job.type)).toEqual([processFileJobType]);
  });

  it("refuses a URL for a file, with a readable code", async () => {
    const { save, items } = setUp();
    const { item } = await save(text("# D\n\nbody"), "d.md");
    expect(() => items.update(user, item.id, { url: "https://a.example" })).toThrow(
      expect.objectContaining({ code: "file_has_no_url" }),
    );
  });
});

describe("saving the same file twice at once", () => {
  it("makes one item", async () => {
    const { save, items } = setUp();
    const bytes = text("# Twice\n\nbody");
    const [first, second] = await Promise.all([save(bytes, "a.md"), save(bytes, "b.md")]);

    expect(second.item.id).toBe(first.item.id);
    expect([first.created, second.created].sort()).toEqual([false, true]);
    expect(items.list({ limit: 10 }).items).toHaveLength(1);
  });
});

describe("the download name", () => {
  it("keeps dots in the title and adds the extension once", async () => {
    const { save, files, items } = setUp();
    const { item } = await save(buildPdf([{ text: "x" }]), "Report v1.2.pdf");
    items.update(user, item.id, { title: "Report v1.2" });
    expect((await files.read(item.id)).filename).toBe("Report v1.2.pdf");
  });
});

describe("sweeping unused assets", () => {
  it.each([
    ["a live file", false],
    ["a trashed file", true],
  ])("keeps the original of %s after the undo window", async (_name, isTrashed) => {
    const { deps, files, save, trash, advance } = setUp();
    const { item } = await save(text("# Kept\n\nWords."), "kept.md");
    if (isTrashed) trash.trashOne(user, item.id);
    const sweep = createSweepAssetsHandler({
      ...deps,
      fetchImage: () => Promise.reject(new Error("The sweep fetches nothing")),
    });

    advance(2 * 60 * 60 * 1000);
    await sweep.run({}, ctx);

    const { bytes } = await files.read(item.id);
    expect(new TextDecoder().decode(bytes)).toBe("# Kept\n\nWords.");
  });
});
