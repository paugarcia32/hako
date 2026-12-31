import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import type { AssetRecord } from "../models/asset-record.js";
import type { AssetsRepository } from "../models/assets-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import { assets, items } from "../schema/items.js";
import { ownedBy, ownerOf, withOwner } from "./library-scope.js";

function toRecord({
  userId: _owner,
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

const unreferenced = sql`NOT EXISTS (SELECT 1 FROM ${items} WHERE ${items.imageAssetId} = ${assets.id})
  AND NOT EXISTS (SELECT 1 FROM ${items} WHERE ${items.fileAssetId} = ${assets.id})`;

export function createAssetsRepository(db: DbExecutor, scope: LibraryScope): AssetsRepository {
  const byId = (id: string) => withOwner(eq(assets.id, id), scope, assets.userId);

  return {
    find(id) {
      const row = db.select().from(assets).where(byId(id)).get();
      return row && toRecord(row);
    },

    insert(asset) {
      db.insert(assets)
        .values({
          ...asset,
          userId: ownerOf(scope),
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
          withOwner(
            and(
              unreferenced,
              or(
                lt(assets.releasedAt, cutoff),
                and(isNull(assets.releasedAt), lt(assets.createdAt, cutoff)),
              ),
            ) ?? unreferenced,
            scope,
            assets.userId,
          ),
        )
        .all()
        .map(toRecord);
    },

    listIds() {
      return db
        .select({ id: assets.id })
        .from(assets)
        .where(ownedBy(scope, assets.userId))
        .all()
        .map((row) => row.id);
    },

    setPageCount(id, pageCount) {
      db.update(assets).set({ pageCount }).where(byId(id)).run();
    },

    setIndexVersion(id, version) {
      db.update(assets).set({ indexVersion: version }).where(byId(id)).run();
    },

    delete(id) {
      db.delete(assets).where(byId(id)).run();
    },
  };
}
