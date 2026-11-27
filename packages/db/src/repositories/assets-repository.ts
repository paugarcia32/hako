import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import type { AssetRecord } from "../models/asset-record.js";
import type { AssetsRepository } from "../models/assets-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import { assets, items } from "../schema/items.js";

function toRecord({
  itemId,
  originUrl,
  releasedAt,
  fileKind,
  pageCount,
  indexVersion,
  width,
  height,
  ...row
}: typeof assets.$inferSelect) {
  const record: AssetRecord = row;
  if (itemId !== null) record.itemId = itemId;
  if (originUrl !== null) record.originUrl = originUrl;
  if (releasedAt !== null) record.releasedAt = releasedAt;
  if (fileKind !== null) record.fileKind = fileKind;
  if (pageCount !== null) record.pageCount = pageCount;
  if (indexVersion !== null) record.indexVersion = indexVersion;
  if (width !== null) record.width = width;
  if (height !== null) record.height = height;
  return record;
}

const unreferenced = sql`NOT EXISTS (SELECT 1 FROM ${items} WHERE ${items.imageAssetId} = ${assets.id})`;

export function createAssetsRepository(db: DbExecutor): AssetsRepository {
  return {
    find(id) {
      const row = db.select().from(assets).where(eq(assets.id, id)).get();
      return row && toRecord(row);
    },

    insert(asset) {
      db.insert(assets)
        .values({
          ...asset,
          itemId: asset.itemId ?? null,
          originUrl: asset.originUrl ?? null,
          releasedAt: asset.releasedAt ?? null,
          fileKind: asset.fileKind ?? null,
          pageCount: asset.pageCount ?? null,
          indexVersion: asset.indexVersion ?? null,
          width: asset.width ?? null,
          height: asset.height ?? null,
        })
        .run();
    },

    listReleasedBefore(cutoff) {
      return db
        .select()
        .from(assets)
        .where(
          and(
            unreferenced,
            or(
              lt(assets.releasedAt, cutoff),
              and(isNull(assets.releasedAt), lt(assets.createdAt, cutoff)),
            ),
          ),
        )
        .all()
        .map(toRecord);
    },

    listIds() {
      return db
        .select({ id: assets.id })
        .from(assets)
        .all()
        .map((row) => row.id);
    },

    setPageCount(id, pageCount) {
      db.update(assets).set({ pageCount }).where(eq(assets.id, id)).run();
    },

    setIndexVersion(id, version) {
      db.update(assets).set({ indexVersion: version }).where(eq(assets.id, id)).run();
    },

    delete(id) {
      db.delete(assets).where(eq(assets.id, id)).run();
    },
  };
}
