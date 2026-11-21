import type { ExportFormat, ExportScopeRecord, ItemRecord, Store } from "@hako/db";
import {
  buildCsvHeader,
  buildCsvRows,
  buildNetscape,
  createZipWriter,
  type ExportEntry,
} from "@hako/extractors";
import type { JobContext } from "@hako/jobs";
import { exportItems } from "./export-items.js";
import { archiveFilePath } from "./export-names.js";
import type { ExportFileWriter } from "./models/export-file-writer.js";
import type { ExportRuntime } from "./models/export-runtime.js";
import type { HakoArchiveItem, HakoArchiveManifest } from "./models/hako-archive.js";

export type ExportCounts = { items: number; files: number };

const encoder = new TextEncoder();

// HTML and CSV only hold links: a file item goes in with the URL it was saved from, if any.
function toEntry(store: Store, item: ItemRecord): ExportEntry | undefined {
  const url = item.url ?? item.file?.originUrl;
  if (!url) return undefined;
  const entry: ExportEntry = {
    url,
    title: item.title,
    tags: item.tags,
    folders: item.project ? [item.project.name] : [],
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    status: item.status,
  };
  const note = store.notes.findUserNote(item.id)?.bodyMd;
  if (note) entry.note = note;
  return entry;
}

function toArchiveItem(store: Store, item: ItemRecord): HakoArchiveItem {
  const archived: HakoArchiveItem = {
    id: item.id,
    type: item.type,
    title: item.title,
    status: item.status,
    tags: item.tags,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    notes: store.notes.listForItem(item.id).map((note) => ({
      author: note.authorKind,
      ...(note.authorName && { authorName: note.authorName }),
      bodyMd: note.bodyMd,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
    })),
  };
  if (item.url) archived.url = item.url;
  if (item.description) archived.description = item.description;
  if (item.siteName) archived.siteName = item.siteName;
  if (item.author) archived.author = item.author;
  if (item.publishedAt) archived.publishedAt = item.publishedAt.toISOString();
  if (item.project) archived.project = item.project.name;
  if (item.readAt) archived.readAt = item.readAt.toISOString();
  if (item.archivedAt) archived.archivedAt = item.archivedAt.toISOString();
  const content = store.itemContent.find(item.id)?.contentMd;
  if (content) archived.content = content;
  const transcript = store.itemTranscripts.find(item.id);
  if (transcript) {
    const { language, auto, segments, chapters } = transcript;
    archived.transcript = { language, auto, segments, chapters };
  }
  if (item.file) {
    archived.file = {
      path: archiveFilePath(item.id, item.title, item.file.kind),
      kind: item.file.kind,
      mime: item.file.mime,
      bytes: item.file.bytes,
      ...(item.file.pages !== undefined && { pages: item.file.pages }),
      ...(item.file.originUrl && { originUrl: item.file.originUrl }),
    };
  }
  return archived;
}

async function writeHtml(
  deps: ExportRuntime,
  scope: ExportScopeRecord,
  out: ExportFileWriter,
  ctx: JobContext,
) {
  const entries: ExportEntry[] = [];
  for await (const page of exportItems(deps.items, scope)) {
    ctx.signal.throwIfAborted();
    for (const item of page) {
      const entry = toEntry(deps.store, item);
      if (entry) entries.push(entry);
    }
    ctx.progress({ step: "export.items", done: entries.length });
  }
  await out.write(buildNetscape(entries));
  return { items: entries.length, files: 0 };
}

async function writeCsv(
  deps: ExportRuntime,
  scope: ExportScopeRecord,
  out: ExportFileWriter,
  ctx: JobContext,
) {
  let items = 0;
  await out.write(buildCsvHeader());
  for await (const page of exportItems(deps.items, scope)) {
    ctx.signal.throwIfAborted();
    const entries = page.flatMap((item) => toEntry(deps.store, item) ?? []);
    await out.write(buildCsvRows(entries));
    items += entries.length;
    ctx.progress({ step: "export.items", done: items });
  }
  return { items, files: 0 };
}

async function writeArchive(
  deps: ExportRuntime,
  scope: ExportScopeRecord,
  out: ExportFileWriter,
  ctx: JobContext,
) {
  const zip = createZipWriter(out.writable);
  const projectNames = new Set<string>();
  const files: NonNullable<HakoArchiveItem["file"]>[] = [];
  const fileAssets = new Map<string, string>();
  let items = 0;

  const lines = zip.openFile("items.jsonl", { compress: true });
  for await (const page of exportItems(deps.items, scope)) {
    ctx.signal.throwIfAborted();
    for (const item of page) {
      const archived = toArchiveItem(deps.store, item);
      if (archived.project) projectNames.add(archived.project);
      if (archived.file && item.file) {
        files.push(archived.file);
        fileAssets.set(archived.file.path, item.file.id);
      }
      await lines.write(encoder.encode(`${JSON.stringify(archived)}\n`));
      items += 1;
    }
    ctx.progress({ step: "export.items", done: items });
  }
  await lines.close();

  let copied = 0;
  for (const file of files) {
    ctx.signal.throwIfAborted();
    const assetId = fileAssets.get(file.path);
    const bytes = assetId ? await deps.assets.readFile(assetId) : undefined;
    // A file asset swept since the item was listed leaves the item without its file.
    if (bytes) {
      await zip.addFile(file.path, bytes, { compress: file.kind === "md" || file.kind === "txt" });
      copied += 1;
    }
    ctx.progress({ step: "export.files", done: copied, total: files.length });
  }

  const manifest: HakoArchiveManifest = {
    format: "hako-export",
    version: 1,
    exportedAt: deps.now().toISOString(),
    scope,
    counts: { items, files: copied },
    projects: deps.store.projects
      .list()
      .filter((project) => projectNames.has(project.name))
      .map((project) => ({
        name: project.name,
        ...(project.description && { description: project.description }),
        color: project.color,
        icon: project.icon,
      })),
  };
  await zip.addFile("hako-export.json", encoder.encode(JSON.stringify(manifest, null, 2)), {
    compress: true,
  });
  await zip.finish();
  return { items, files: copied };
}

export function writeExport(
  deps: ExportRuntime,
  format: ExportFormat,
  scope: ExportScopeRecord,
  out: ExportFileWriter,
  ctx: JobContext,
): Promise<ExportCounts> {
  switch (format) {
    case "html":
      return writeHtml(deps, scope, out, ctx);
    case "csv":
      return writeCsv(deps, scope, out, ctx);
    case "hako":
      return writeArchive(deps, scope, out, ctx);
  }
}
