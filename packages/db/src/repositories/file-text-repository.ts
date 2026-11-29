import { and, asc, eq, lt, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { FileTextRepository } from "../models/file-text-repository.js";
import type { LibraryScope } from "../models/library-scope.js";
import { assets, fileText, items } from "../schema/items.js";
import { inBatches } from "./in-ids.js";
import { withOwner } from "./library-scope.js";
import { liveItems } from "./live-items.js";

export function createFileTextRepository(db: DbExecutor, scope: LibraryScope): FileTextRepository {
  const live = withOwner(liveItems, scope, items.userId);

  function upsertPages(assetId: string, pages: ReturnType<FileTextRepository["listForAsset"]>) {
    for (const batch of inBatches(pages)) {
      db.insert(fileText)
        .values(batch.map((page) => ({ assetId, ...page })))
        .onConflictDoUpdate({
          target: [fileText.assetId, fileText.page],
          set: { source: sql`excluded.source`, text: sql`excluded.text` },
        })
        .run();
    }
  }

  return {
    listForAsset(assetId) {
      return db
        .select({ page: fileText.page, source: fileText.source, text: fileText.text })
        .from(fileText)
        .where(eq(fileText.assetId, assetId))
        .orderBy(asc(fileText.page))
        .all();
    },

    replaceForAsset(assetId, pages) {
      db.delete(fileText).where(eq(fileText.assetId, assetId)).run();
      upsertPages(assetId, pages);
    },

    upsertPages,

    listItemIdsIndexedBefore(version) {
      return db
        .select({ id: items.id })
        .from(items)
        .innerJoin(assets, eq(items.fileAssetId, assets.id))
        .where(and(live, lt(assets.indexVersion, version)))
        .all()
        .map((row) => row.id);
    },
  };
}
