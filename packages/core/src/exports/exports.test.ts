import { mkdtempSync, rmSync } from "node:fs";
import { readdir, readFile, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseImportCsv, parseNetscape } from "@hako/extractors";
import { createJobRunner } from "@hako/jobs";
import { strFromU8, unzipSync } from "fflate";
import { pino } from "pino";
import { describe, expect, it, onTestFinished } from "vitest";
import { downloadName } from "../files/file-kinds.js";
import { createFileService } from "../files/save-file.js";
import { createAssetStore } from "../images/create-asset-store.js";
import { createItemService } from "../items/item-service.js";
import { createNoteService } from "../notes/note-service.js";
import { createProjectService } from "../projects/project-service.js";
import { createTestRuntime, testJobContext, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createCleanupExportsHandler } from "./cleanup-exports-handler.js";
import { createExportFileStore } from "./create-export-file-store.js";
import { createExportService } from "./export-service.js";
import type { HakoArchiveItem } from "./models/hako-archive.js";
import { createRunExportHandler } from "./run-export-handler.js";

function setUp() {
  const runtime = createTestRuntime();
  const dataDir = mkdtempSync(join(tmpdir(), "hako-exports-"));
  onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));
  const runner = createJobRunner({
    stores: runtime.stores,
    log: pino({ level: "silent" }),
    now: runtime.now,
    newId: runtime.newId,
    concurrency: 1,
  });
  const base = { ...runtime, enqueue: runner.enqueueFor(runtime.userId) };
  const items = createItemService(base);
  const assets = createAssetStore(dataDir);
  const deps = { ...base, items, assets, files: createExportFileStore(dataDir) };
  runner.register("run_export", createRunExportHandler(deps));
  const exportsService = createExportService(deps);
  const projects = createProjectService(base);
  const notes = createNoteService(base);
  const trash = createTrashService(base);
  const files = createFileService({ ...base, assets, maxFileBytes: 1024 * 1024 });

  function seed() {
    const work = projects.create(user, { name: "Work" });
    const a = items.create(user, {
      url: "https://example.com/a",
      tags: ["css"],
      projectId: work.id,
    }).item;
    runtime.advance();
    const b = items.create(user, { url: "https://example.com/b" }).item;
    items.update(user, b.id, { status: "archived" });
    notes.setMine(user, b.id, "Read it twice");
    runtime.advance();
    const gone = items.create(user, { url: "https://example.com/gone" }).item;
    trash.trash(user, [gone.id]);
    return { work, a, b };
  }

  async function exportNow(format: "html" | "csv" | "hako", scope = { kind: "library" } as const) {
    const created = exportsService.create(user, { format, scope });
    await runner.runDue();
    const download = await exportsService.download(created.record.id);
    const chunks: Buffer[] = [];
    for await (const chunk of download.stream) chunks.push(Buffer.from(chunk));
    return { id: created.record.id, download, bytes: Buffer.concat(chunks) };
  }

  return {
    ...runtime,
    runner,
    items,
    exports: exportsService,
    files,
    projects,
    trash,
    deps,
    dataDir,
    seed,
    exportNow,
  };
}

describe("exporting", () => {
  it("writes the library as Netscape HTML that reads back, without the trash", async () => {
    const { seed, exportNow, exports } = setUp();
    seed();

    const { id, download, bytes } = await exportNow("html");
    const entries = parseNetscape(bytes.toString("utf8"));

    expect(download).toMatchObject({
      contentType: "text/html; charset=utf-8",
      filename: "hako-2026-01-01.html",
    });
    expect(entries.map((e) => [e.url, e.folders, e.tags, e.status ?? "-", e.note ?? "-"])).toEqual([
      ["https://example.com/a", ["Work"], ["css"], "inbox", "-"],
      ["https://example.com/b", [], [], "-", "Read it twice"],
    ]);
    expect(exports.get(id).record).toMatchObject({
      status: "done",
      itemCount: 2,
      bytes: bytes.length,
    });
  });

  it("writes one project as CSV", async () => {
    const { seed, exportNow } = setUp();
    const { work } = seed();

    const { bytes, download } = await exportNow("csv", {
      kind: "project",
      projectId: work.id,
    } as never);
    const { entries } = parseImportCsv(bytes.toString("utf8"));

    expect(download.filename).toBe("hako-2026-01-01-work.csv");
    expect(entries.map((e) => [e.url, e.folders, e.status])).toEqual([
      ["https://example.com/a", ["Work"], "inbox"],
    ]);
  });

  it("writes the items a query finds", async () => {
    const { seed, exportNow } = setUp();
    seed();

    const { bytes } = await exportNow("csv", { kind: "query", query: "status:archived" } as never);

    expect(parseImportCsv(bytes.toString("utf8")).entries.map((e) => e.url)).toEqual([
      "https://example.com/b",
    ]);
  });

  it("puts items, notes, projects and original files in a Hako archive", async () => {
    const { seed, exportNow, files } = setUp();
    seed();
    const original = new TextEncoder().encode("# Notes\n\nPlain text file");
    const saved = await files.save(user, { bytes: original, filename: "notes.md" });

    const { bytes } = await exportNow("hako");
    const zip = unzipSync(new Uint8Array(bytes));
    const lines = strFromU8(zip["items.jsonl"] ?? new Uint8Array())
      .trim()
      .split("\n");
    const archived = lines.map((line) => JSON.parse(line) as HakoArchiveItem);
    const manifest = JSON.parse(strFromU8(zip["hako-export.json"] ?? new Uint8Array()));
    const fileItem = archived.find((item) => item.id === saved.item.id);

    expect(manifest).toMatchObject({
      format: "hako-export",
      version: 1,
      counts: { items: 3, files: 1 },
      projects: [{ name: "Work" }],
    });
    expect(archived.find((item) => item.url === "https://example.com/b")?.notes).toMatchObject([
      { author: "user", bodyMd: "Read it twice" },
    ]);
    const path = `files/${saved.item.id}/${downloadName(saved.item.title, "md")}`;
    expect(fileItem?.file).toMatchObject({ kind: "md", path });
    expect(zip[path]).toEqual(original);
  });
});

describe("export lifecycle", () => {
  it("cancels a queued export and refuses to download it", async () => {
    const { exports, store } = setUp();
    const created = exports.create(user, { format: "html", scope: { kind: "library" } });

    const cancelled = await exports.cancel(user, created.record.id);

    expect(cancelled.record.status).toBe("cancelled");
    expect(store.jobs.latestForTarget("run_export", "export", created.record.id)?.status).toBe(
      "cancelled",
    );
    await expect(exports.download(created.record.id)).rejects.toMatchObject({
      code: "export_not_done",
    });
  });

  it("deletes the file after its retention and says so on download", async () => {
    const { seed, exportNow, exports, advance, deps, dataDir } = setUp();
    seed();
    const { id } = await exportNow("html");
    advance(7 * 24 * 60 * 60 * 1000 + 1);

    await createCleanupExportsHandler(deps).run({}, { log: pino({ level: "silent" }) } as never);

    expect(exports.get(id).record.status).toBe("expired");
    expect(exports.list()).toEqual([]);
    await expect(exports.download(id)).rejects.toMatchObject({ code: "export_expired" });
    await expect(readFile(join(dataDir, "exports", id))).rejects.toThrow();
  });

  it("sweeps files no export owns once they are old enough, and keeps the rest", async () => {
    const { seed, exportNow, deps, dataDir, now } = setUp();
    seed();
    const { id } = await exportNow("html");
    const dir = join(dataDir, "exports");
    const old = new Date(now().getTime() - 2 * 60 * 60 * 1000);
    for (const name of ["crashed.tmp", "unknown", "fresh.tmp"]) {
      await writeFile(join(dir, name), "x");
      if (name !== "fresh.tmp") await utimes(join(dir, name), old, old);
      else await utimes(join(dir, name), now(), now());
    }
    await utimes(join(dir, id), old, old);

    await createCleanupExportsHandler(deps).run({}, testJobContext().ctx);

    expect((await readdir(dir)).sort()).toEqual(["fresh.tmp", id].sort());
  });

  it("records the export in the history", () => {
    const { exports, store } = setUp();

    exports.create(user, { format: "csv", scope: { kind: "library" } });

    expect(store.activity.list().at(-1)?.action).toBe("export.created");
  });
});
