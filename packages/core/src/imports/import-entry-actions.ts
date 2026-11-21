import type {
  ImportEntryRecord,
  ImportEntryResult,
  ImportOptionsRecord,
  ItemRecord,
} from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";
import { storeItemImageJob } from "../images/image-jobs.js";
import { insertLink } from "../items/insert-link.js";
import { requireLiveItem, reviseItem } from "../items/revise-item.js";
import { attachNote } from "../notes/note-actions.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { addProject } from "../projects/project-actions.js";
import { acceptTags } from "../tags/accept-tags.js";
import { normalizeTagNames } from "../tags/normalize-tag-names.js";
import { resolveTagNames } from "../tags/resolve-tags.js";
import { restoreItems } from "../trash/trash-actions.js";
import { importFetchPriority } from "./import-jobs.js";
import { placeEntry } from "./place-entry.js";

export type ProjectIds = Map<string, string>;

function projectFor(op: OperationScope, projects: ProjectIds, name: string): string {
  const key = name.toLowerCase();
  const known = projects.get(key);
  if (known) return known;
  const id = op.repos.projects.findByName(name)?.id ?? addProject(op, { name }).id;
  projects.set(key, id);
  return id;
}

function mergeInto(
  op: OperationScope,
  item: ItemRecord,
  tags: string[],
  projectId: string | undefined,
  note: string | undefined,
): void {
  const { names, existing } = resolveTagNames(op.repos, tags);
  acceptTags(op, existing, "assigned");
  const { item: revised } = reviseItem(op, item, {
    ...(projectId && !item.project && { project: { kind: "set", id: projectId } }),
    addTags: names,
  });
  if (note && op.repos.notes.listForItem(revised.id).length === 0) attachNote(op, revised, note);
}

// What one entry of the file does to the library, by the import's options.
export function applyImportEntry(
  op: OperationScope,
  enqueue: EnqueueJob,
  entry: ImportEntryRecord,
  options: ImportOptionsRecord,
  projects: ProjectIds,
): ImportEntryResult {
  const { repos } = op;
  const urlNormalized = entry.urlNormalized;
  if (!urlNormalized) return { outcome: "invalid", errorCode: "url_invalid" };

  const placement = placeEntry(entry.folders, options);
  const projectId =
    options.projectId ?? (placement.projectName && projectFor(op, projects, placement.projectName));
  const tags = normalizeTagNames([
    ...entry.tags,
    ...placement.folderTags,
    ...(options.extraTag ? [options.extraTag] : []),
  ]);

  const existing = repos.items.findByNormalizedUrl(urlNormalized);
  if (existing) {
    if (options.duplicates === "skip")
      return { outcome: "skipped", itemId: existing.id, errorCode: "exists" };
    mergeInto(op, existing, tags, projectId, entry.note);
    return { outcome: "merged", itemId: existing.id };
  }

  const trashed = repos.trash.findItemByNormalizedUrl(urlNormalized);
  if (trashed) {
    restoreItems(op, enqueue, [trashed], "resaved");
    mergeInto(op, requireLiveItem(repos, trashed.id), tags, projectId, entry.note);
    return { outcome: "restored", itemId: trashed.id };
  }

  const { names, existing: existingTags } = resolveTagNames(repos, tags);
  acceptTags(op, existingTags, "assigned");
  const job = { priority: importFetchPriority, batchId: entry.importId };
  const row = insertLink(op, enqueue, {
    url: entry.url,
    urlNormalized,
    tagNames: names,
    status: entry.status ?? options.defaultStatus,
    fetch: options.fetch ? job : false,
    ...(entry.title && { title: entry.title }),
    ...(entry.description && { description: entry.description }),
    ...(entry.imageUrl && { imageUrl: entry.imageUrl }),
    ...(entry.addedAt && { createdAt: entry.addedAt }),
    ...(projectId && { projectId }),
  });
  if (!options.fetch && entry.imageUrl) {
    enqueue({ ...storeItemImageJob(row.id, [entry.imageUrl]), ...job }, repos.jobs);
  }
  if (entry.note) attachNote(op, requireLiveItem(repos, row.id), entry.note);
  return { outcome: "created", itemId: row.id };
}
