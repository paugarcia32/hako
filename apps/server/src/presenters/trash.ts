import type { TrashEntry as TrashEntryModel, TrashedItemWithContent } from "@hako/core/trash";
import type { TrashedItemRecord } from "@hako/db";
import type { TrashEntry, TrashedItem, TrashedItemDetail } from "@hako/schemas";
import { toItemSummary } from "./item-summary.js";
import { toProjectRef } from "./project-ref.js";

export function toTrashedItem(item: TrashedItemRecord): TrashedItem {
  return {
    ...toItemSummary(item),
    state: "trashed",
    deletionId: item.deletionId,
    deletedAt: item.deletedAt.toISOString(),
  };
}

export function toTrashedItemDetail({ item, content }: TrashedItemWithContent): TrashedItemDetail {
  const detail: TrashedItemDetail = toTrashedItem(item);
  if (content) {
    detail.contentMd = content.contentMd;
    detail.wordCount = content.wordCount;
  }
  return detail;
}

export function toTrashEntry(entry: TrashEntryModel): TrashEntry {
  const body: TrashEntry = {
    id: entry.id,
    kind: entry.kind,
    actor: entry.actor,
    itemCount: entry.itemCount,
    preview: entry.preview.map(toTrashedItem),
    createdAt: entry.createdAt.toISOString(),
  };
  if (entry.purgeAt) body.purgeAt = entry.purgeAt.toISOString();
  if (entry.project) body.project = toProjectRef(entry.project);
  return body;
}
