import type { ImportEntryRecord, Repositories } from "@hako/db";
import { AppError } from "@hako/errors";
import type { ParsedEntry } from "@hako/extractors";
import type { RuntimeDeps } from "../common/models/runtime-deps.js";
import { normalizeUrl } from "../items/normalize-url.js";

function normalized(url: string): string | undefined {
  try {
    return normalizeUrl(url);
  } catch (err) {
    if (err instanceof AppError) return undefined;
    throw err;
  }
}

// One row per entry of the file, with what Hako already has for its URL.
export function toImportEntries(
  repos: Repositories,
  runtime: RuntimeDeps,
  importId: string,
  parsed: ParsedEntry[],
): ImportEntryRecord[] {
  const seen = new Set<string>();
  return parsed.map((entry, position) => {
    const record: ImportEntryRecord = {
      id: runtime.newId(),
      importId,
      position,
      url: entry.url,
      tags: entry.tags,
      folders: entry.folders,
      outcome: "pending",
    };
    if (entry.title) record.title = entry.title;
    if (entry.note) record.note = entry.note;
    if (entry.description) record.description = entry.description;
    if (entry.imageUrl) record.imageUrl = entry.imageUrl;
    if (entry.addedAt) record.addedAt = entry.addedAt;
    if (entry.status) record.status = entry.status;

    const urlNormalized = normalized(entry.url);
    if (!urlNormalized) return { ...record, outcome: "invalid", errorCode: "url_invalid" };
    record.urlNormalized = urlNormalized;
    if (seen.has(urlNormalized)) {
      return { ...record, outcome: "skipped", errorCode: "duplicate_in_file" };
    }
    seen.add(urlNormalized);
    const existing = repos.items.findByNormalizedUrl(urlNormalized);
    if (existing) return { ...record, match: "existing", itemId: existing.id };
    const trashed = repos.trash.findItemByNormalizedUrl(urlNormalized);
    return { ...record, match: trashed ? "trashed" : "new" };
  });
}
