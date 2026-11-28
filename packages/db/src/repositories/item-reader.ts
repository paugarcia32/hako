import { and, desc, eq, inArray, type SQL, sql } from "drizzle-orm";
import { apiKeyRefPrefix } from "../models/actor-ref-prefix.js";
import { fetchItemJobType, processFileJobType } from "../models/content-job-types.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemContentJob } from "../models/item-content-job.js";
import type { ItemFile } from "../models/item-file.js";
import type { ItemImage } from "../models/item-image.js";
import type { ItemRecord } from "../models/item-record.js";
import type { ItemSelectRow } from "../models/item-select-row.js";
import type { ItemTags } from "../models/item-tags.js";
import { userNoteAuthor } from "../models/note-author.js";
import type { NoteCounts } from "../models/note-counts.js";
import { apikey } from "../schema/auth.js";
import { feeds } from "../schema/feeds.js";
import { assets, itemContent, items, itemTags, notes, projects, tags } from "../schema/items.js";
import { jobs } from "../schema/jobs.js";
import { editedFieldsOf } from "./edited-fields.js";

export const itemWithProject = {
  item: items,
  projectName: projects.name,
  projectColor: projects.color,
  projectIcon: projects.icon,
  sourceFeedTitle: sql<string | null>`coalesce(${feeds.customTitle}, ${feeds.title})`,
};

export function createItemReader(db: DbExecutor) {
  function select(where: SQL | undefined) {
    return db
      .select(itemWithProject)
      .from(items)
      .leftJoin(projects, eq(items.projectId, projects.id))
      .leftJoin(feeds, eq(items.sourceFeedId, feeds.id))
      .where(where);
  }

  function tagsByItem(itemIds: string[]): Map<string, ItemTags> {
    const byItem = new Map<string, ItemTags>();
    if (itemIds.length === 0) return byItem;
    const rows = db
      .select({ itemId: itemTags.itemId, name: tags.name, status: tags.status })
      .from(itemTags)
      .innerJoin(tags, eq(itemTags.tagId, tags.id))
      .where(inArray(itemTags.itemId, itemIds))
      .orderBy(tags.nameKey)
      .all();
    for (const { itemId, name, status } of rows) {
      const entry = byItem.get(itemId) ?? { tags: [], suggestedTags: [] };
      entry.tags.push(name);
      if (status === "suggested") entry.suggestedTags.push(name);
      byItem.set(itemId, entry);
    }
    return byItem;
  }

  function noteCountsByItem(itemIds: string[]): Map<string, NoteCounts> {
    const byItem = new Map<string, NoteCounts>();
    if (itemIds.length === 0) return byItem;
    const rows = db
      .select({
        itemId: notes.itemId,
        mine: sql<number>`sum(${notes.author} = ${userNoteAuthor})`,
        agents: sql<number>`sum(${notes.author} <> ${userNoteAuthor})`,
      })
      .from(notes)
      .where(inArray(notes.itemId, itemIds))
      .groupBy(notes.itemId)
      .all();
    for (const { itemId, mine, agents } of rows) {
      byItem.set(itemId, { mine: mine > 0, agents });
    }
    return byItem;
  }

  function wordCountsByItem(itemIds: string[]): Map<string, number> {
    if (itemIds.length === 0) return new Map();
    const rows = db
      .select({ itemId: itemContent.itemId, wordCount: itemContent.wordCount })
      .from(itemContent)
      .where(inArray(itemContent.itemId, itemIds))
      .all();
    return new Map(rows.map((row) => [row.itemId, row.wordCount]));
  }

  function contentJobsByItem(itemIds: string[]): Map<string, ItemContentJob> {
    const byItem = new Map<string, ItemContentJob>();
    if (itemIds.length === 0) return byItem;
    const rows = db
      .select({
        itemId: jobs.targetId,
        status: jobs.status,
        attempts: jobs.attempts,
        maxAttempts: jobs.maxAttempts,
        errorCode: jobs.errorCode,
        errorDetails: jobs.errorDetails,
      })
      .from(jobs)
      .where(
        and(
          eq(jobs.targetKind, "item"),
          inArray(jobs.targetId, itemIds),
          inArray(jobs.type, [fetchItemJobType, processFileJobType]),
        ),
      )
      .orderBy(desc(jobs.createdAt), desc(jobs.id))
      .all();
    for (const { itemId, errorCode, errorDetails, ...job } of rows) {
      if (itemId === null || byItem.has(itemId)) continue;
      const record: ItemContentJob = job;
      if (errorCode !== null) {
        record.error = { code: errorCode };
        if (errorDetails !== null) record.error.details = errorDetails;
      }
      byItem.set(itemId, record);
    }
    return byItem;
  }

  function filesById(assetIds: string[]): Map<string, ItemFile> {
    const byId = new Map<string, ItemFile>();
    if (assetIds.length === 0) return byId;
    const rows = db
      .select({
        id: assets.id,
        fileKind: assets.fileKind,
        mimeType: assets.mimeType,
        bytes: assets.bytes,
        pageCount: assets.pageCount,
        originUrl: assets.originUrl,
      })
      .from(assets)
      .where(inArray(assets.id, assetIds))
      .all();
    for (const { fileKind, pageCount, originUrl, ...file } of rows) {
      if (fileKind === null) continue;
      const record: ItemFile = { ...file, kind: fileKind };
      if (pageCount !== null) record.pageCount = pageCount;
      if (originUrl !== null) record.originUrl = originUrl;
      byId.set(record.id, record);
    }
    return byId;
  }

  function imagesById(assetIds: string[]): Map<string, ItemImage> {
    const byId = new Map<string, ItemImage>();
    if (assetIds.length === 0) return byId;
    const rows = db
      .select({
        id: assets.id,
        width: assets.width,
        height: assets.height,
        originUrl: assets.originUrl,
      })
      .from(assets)
      .where(inArray(assets.id, assetIds))
      .all();
    for (const { id, width, height, originUrl } of rows) {
      // Never null for an image asset (see `assets_image_size_check`).
      if (width === null || height === null) continue;
      const image: ItemImage = { id, width, height };
      if (originUrl !== null) image.originUrl = originUrl;
      byId.set(id, image);
    }
    return byId;
  }

  function agentNamesByCreator(creators: string[]): Map<string, string> {
    const byRef = new Map<string, string>();
    const keyIds = [
      ...new Set(
        creators.flatMap((s) =>
          s.startsWith(apiKeyRefPrefix) ? s.slice(apiKeyRefPrefix.length) : [],
        ),
      ),
    ];
    if (keyIds.length === 0) return byRef;
    const rows = db
      .select({ id: apikey.id, name: apikey.name })
      .from(apikey)
      .where(inArray(apikey.id, keyIds))
      .all();
    for (const { id, name } of rows) {
      if (name) byRef.set(`${apiKeyRefPrefix}${id}`, name);
    }
    return byRef;
  }

  function toRecords(rows: ItemSelectRow[]): ItemRecord[] {
    const ids = rows.map((r) => r.item.id);
    const images = imagesById(rows.flatMap((r) => r.item.imageAssetId ?? []));
    const files = filesById(rows.flatMap((r) => r.item.fileAssetId ?? []));
    const tagMap = tagsByItem(ids);
    const noteCounts = noteCountsByItem(ids);
    const wordCounts = wordCountsByItem(ids);
    const contentJobs = contentJobsByItem(
      rows.flatMap((r) =>
        r.item.fetchStatus === "pending" || r.item.fetchStatus === "failed" ? r.item.id : [],
      ),
    );
    const agentNames = agentNamesByCreator(rows.map((r) => r.item.createdBy));
    return rows.map(
      ({ item, projectName, projectColor, projectIcon, sourceFeedTitle }): ItemRecord => {
        const record: ItemRecord = {
          id: item.id,
          title: item.title,
          titleSource: item.titleSource,
          editedFields: editedFieldsOf(item.editedFields, item.titleSource),
          type: item.type,
          status: item.status,
          tags: tagMap.get(item.id)?.tags ?? [],
          suggestedTags: tagMap.get(item.id)?.suggestedTags ?? [],
          createdBy: item.createdBy,
          fetchStatus: item.fetchStatus,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
        };
        const agentName = agentNames.get(item.createdBy);
        if (agentName) record.agentName = agentName;
        if (item.url !== null) record.url = item.url;
        if (item.urlNormalized !== null) record.urlNormalized = item.urlNormalized;
        if (item.description) record.description = item.description;
        if (item.siteName) record.siteName = item.siteName;
        if (item.author) record.author = item.author;
        if (item.publishedAt) record.publishedAt = item.publishedAt;
        if (item.faviconUrl) record.faviconUrl = item.faviconUrl;
        if (item.imageUrl) record.imageUrl = item.imageUrl;
        if (item.language) record.language = item.language;
        if (item.durationSeconds !== null) record.durationSeconds = item.durationSeconds;
        if (item.fetchError) record.fetchError = item.fetchError;
        if (item.fetchedVia) record.fetchedVia = item.fetchedVia;
        if (item.fetchTried) record.fetchTried = item.fetchTried;
        if (item.fetchedAt) record.fetchedAt = item.fetchedAt;
        if (item.projectId && projectName !== null) {
          record.project = {
            id: item.projectId,
            name: projectName,
            color: projectColor ?? "neutral",
            icon: projectIcon ?? "dot",
          };
        }
        if (item.sourceFeedId && sourceFeedTitle !== null) {
          record.sourceFeed = { id: item.sourceFeedId, title: sourceFeedTitle };
        }
        const file = item.fileAssetId ? files.get(item.fileAssetId) : undefined;
        if (file) record.file = file;
        const image = item.imageAssetId ? images.get(item.imageAssetId) : undefined;
        if (image) record.image = image;
        const contentJob = contentJobs.get(item.id);
        if (contentJob) record.contentJob = contentJob;
        const wordCount = wordCounts.get(item.id);
        if (wordCount !== undefined) record.wordCount = wordCount;
        const counts = noteCounts.get(item.id);
        if (counts) record.noteCounts = counts;
        if (item.readAt) record.readAt = item.readAt;
        if (item.archivedAt) record.archivedAt = item.archivedAt;
        return record;
      },
    );
  }

  return { select, toRecords };
}
