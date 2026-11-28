import { type ItemPage, type ItemWithContent, isUntitled } from "@hako/core/items";
import type { ItemRecord } from "@hako/db";
import { type ItemDetail, type ItemSummary, ItemTranscript } from "@hako/schemas";
import { toFetchProgress } from "./fetch-progress.js";
import { toItemFetch } from "./job.js";
import { toProjectRef } from "./project-ref.js";

export function toItemSummary(item: ItemRecord): ItemSummary {
  const summary: ItemSummary = {
    id: item.id,
    title: item.title,
    untitled: isUntitled(item),
    type: item.type,
    status: item.status,
    tags: item.tags,
    suggestedTags: item.suggestedTags,
    createdBy: item.createdBy,
    fetchStatus: item.fetchStatus,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
  if (item.agentName) summary.agentName = item.agentName;
  if (item.url !== undefined) summary.url = item.url;
  if (item.file) summary.file = item.file;
  if (item.project) summary.project = toProjectRef(item.project);
  if (item.sourceFeed) summary.sourceFeed = item.sourceFeed;
  if (item.fetchError) summary.fetchError = item.fetchError;
  if (item.contentJob) {
    if (item.fetchStatus === "pending") {
      const progress = toFetchProgress(item.contentJob);
      if (progress) summary.fetchProgress = progress;
    } else if (item.fetchStatus === "failed" && item.contentJob.error) {
      summary.fetchFailure = item.contentJob.error;
    }
  }
  if (item.fetchedVia) summary.fetchedVia = item.fetchedVia;
  if (item.description) summary.description = item.description;
  if (item.siteName) summary.siteName = item.siteName;
  if (item.faviconUrl) summary.faviconUrl = item.faviconUrl;
  if (item.imageUrl) summary.imageUrl = item.imageUrl;
  if (item.durationSeconds !== undefined) summary.durationSeconds = item.durationSeconds;
  if (item.wordCount !== undefined) summary.wordCount = item.wordCount;
  if (item.image) {
    const { id, width, height } = item.image;
    summary.image = { id, width, height };
  }
  if (item.readAt) summary.readAt = item.readAt.toISOString();
  if (item.archivedAt) summary.archivedAt = item.archivedAt.toISOString();
  if (item.noteCounts) summary.noteCounts = item.noteCounts;
  return summary;
}

export function toItemDetail({ item, content, transcript, fetchJob }: ItemWithContent): ItemDetail {
  const detail: ItemDetail = { ...toItemSummary(item), editedFields: item.editedFields };
  if (content) detail.contentMd = content.contentMd;
  if (item.author) detail.author = item.author;
  if (item.publishedAt) detail.publishedAt = item.publishedAt.toISOString();
  if (transcript) detail.transcript = ItemTranscript.parse(transcript);
  if (fetchJob) detail.fetch = toItemFetch(fetchJob);
  if (item.fetchTried) detail.fetchTried = item.fetchTried;
  return detail;
}

export function toListedItem(item: ItemRecord, page: ItemPage): ItemSummary {
  const summary = toItemSummary(item);
  if (page.snippets) summary.snippets = page.snippets.get(item.id) ?? [];
  const group = page.itemGroups?.get(item.id);
  if (group) summary.group = group;
  return summary;
}
