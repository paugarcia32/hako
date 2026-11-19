import type { Repositories, TrashedItemRecord } from "@hako/db";
import type { TrashSelection } from "@hako/schemas";
import { assertCanDelete } from "../auth/assert-can-delete.js";
import { assertLevel } from "../auth/assert-level.js";
import { assertUser } from "../auth/assert-user.js";
import type { Actor } from "../auth/models/actor.js";
import { NotFoundError } from "../errors.js";
import { itemsLabel } from "../items/item-labels.js";
import { countLabel } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { purgeDate, readTrashRetention, retentionCutoff } from "../settings/trash-retention.js";
import type { PurgeReason } from "./models/purge-reason.js";
import type { TrashService } from "./models/trash-service.js";
import type { TrashServiceDeps } from "./models/trash-service-deps.js";
import { createDeletion, purgeItems, restoreItems, trashItems } from "./trash-actions.js";
import { decodeTrashCursor, encodeTrashCursor } from "./trash-cursor.js";

const deletionPageSize = 30;
const itemPageSize = 50;
const previewSize = 3;
const systemActor: Actor = { kind: "system" };

function unique(ids: string[]): string[] {
  return [...new Set(ids)];
}

function selectedItems(repos: Repositories, selection: TrashSelection): TrashedItemRecord[] {
  const ids = unique([
    ...repos.trash.itemIdsInDeletions(selection.deletionIds ?? []),
    ...(selection.itemIds ?? []),
  ]);
  return repos.trash.findItems(ids);
}

export function createTrashService(deps: TrashServiceDeps): TrashService {
  const { store } = deps;

  function trashLive(actor: Actor, ids: string[]) {
    return withOperation(deps, actor, "Deleted items", (op) => {
      const live = op.repos.items.findByIds(unique(ids));
      if (live.length === 0) return { trashed: [] };
      op.setLabel(itemsLabel("Deleted", live));
      const deletionId = createDeletion(op);
      return {
        deletionId,
        trashed: trashItems(
          op,
          live.map((item) => item.id),
          deletionId,
        ),
      };
    });
  }

  function purgeSelection(actor: Actor, itemIds: string[], reason: PurgeReason): number {
    return withOperation(
      deps,
      actor,
      `Deleted ${countLabel(itemIds.length, "item")} forever`,
      (op) => purgeItems(op, itemIds, reason),
    );
  }

  return {
    trash(actor, ids) {
      assertCanDelete(actor);
      const result = trashLive(actor, ids);
      const trashed = new Set(result.trashed);
      const ignored = unique(ids).filter((id) => !trashed.has(id));
      return result.deletionId
        ? { deletionId: result.deletionId, trashed: result.trashed, ignored }
        : { trashed: [], ignored };
    },

    trashOne(actor, id) {
      assertCanDelete(actor);
      const { deletionId } = trashLive(actor, [id]);
      if (deletionId) return deletionId;
      const already = store.trash.findItem(id);
      if (!already) throw new NotFoundError("item_not_found", "Item not found", { id });
      return already.deletionId;
    },

    list(actor, cursor) {
      assertUser(actor);
      return store.transaction((repos) => {
        const retention = readTrashRetention(repos);
        const page = repos.trash.listDeletions({
          limit: deletionPageSize,
          ...(cursor && { after: decodeTrashCursor(cursor) }),
        });
        const entries = page.deletions.map((deletion) => {
          const preview = repos.trash.listItems(deletion.id, { limit: previewSize }).items;
          const purgeAt = purgeDate(retention, deletion.createdAt);
          return purgeAt ? { ...deletion, preview, purgeAt } : { ...deletion, preview };
        });
        const itemCount = repos.trash.countItems();
        return page.next
          ? { entries, itemCount, nextCursor: encodeTrashCursor(page.next) }
          : { entries, itemCount };
      });
    },

    listItems(actor, deletionId, cursor) {
      assertUser(actor);
      if (!store.trash.findDeletion(deletionId)) {
        throw new NotFoundError("deletion_not_found", "Nothing in the trash with this id", {
          id: deletionId,
        });
      }
      const page = store.trash.listItems(deletionId, {
        limit: itemPageSize,
        ...(cursor && { after: decodeTrashCursor(cursor) }),
      });
      return page.next
        ? { items: page.items, nextCursor: encodeTrashCursor(page.next) }
        : { items: page.items };
    },

    getItem(actor, id) {
      assertUser(actor);
      const item = store.trash.findItem(id);
      if (!item) throw new NotFoundError("item_not_found", "Item not found in the trash", { id });
      const content = store.itemContent.find(id);
      return content ? { item, content } : { item };
    },

    restore(actor, selection) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Restored items", (op) => {
        const items = selectedItems(op.repos, selection);
        op.setLabel(itemsLabel("Restored", items));
        restoreItems(op, deps.enqueue, items);
        return items.length;
      });
    },

    purge(actor, selection) {
      assertUser(actor);
      const ids = selectedItems(store, selection).map((item) => item.id);
      return purgeSelection(actor, ids, "manual");
    },

    empty(actor) {
      assertUser(actor);
      return purgeSelection(actor, store.trash.allItemIds(), "empty");
    },

    purgeExpired() {
      const retention = readTrashRetention(store);
      if (retention === "never") return 0;
      const cutoff = retentionCutoff(retention, deps.now());
      const ids = store.trash.itemIdsInDeletions(store.trash.deletionIdsCreatedBefore(cutoff));
      return purgeSelection(systemActor, ids, "retention");
    },

    countExpiring(actor, retention) {
      assertUser(actor);
      return store.trash.countItemsInDeletionsCreatedBefore(retentionCutoff(retention, deps.now()));
    },
  };
}
