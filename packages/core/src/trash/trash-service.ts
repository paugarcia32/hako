import type { Repositories, TrashedItemRecord } from "@hako/db";
import type { TrashSelection } from "@hako/schemas";
import { assertCanDelete } from "../auth/assert-can-delete.js";
import { assertLevel } from "../auth/assert-level.js";
import { assertUser } from "../auth/assert-user.js";
import type { Actor } from "../auth/models/actor.js";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "../common/time-id-cursor.js";
import { NotFoundError, notFound } from "../errors.js";
import { itemsLabel } from "../items/item-labels.js";
import { countLabel, quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { restoreProjectDeletion } from "../projects/project-trash.js";
import { purgeDate, readTrashRetention, retentionCutoff } from "../settings/trash-retention.js";
import type { PurgeReason } from "./models/purge-reason.js";
import type { PurgeTargets } from "./models/purge-targets.js";
import type { TrashService } from "./models/trash-service.js";
import type { TrashServiceDeps } from "./models/trash-service-deps.js";
import { createDeletion, purgeItems, restoreItems, trashItems } from "./trash-actions.js";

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

  function purgeSelection(actor: Actor, targets: PurgeTargets, reason: PurgeReason): number {
    return withOperation(
      deps,
      actor,
      `Deleted ${countLabel(targets.itemIds.length, "item")} forever`,
      (op) => purgeItems(op, targets, reason),
    );
  }

  // Items of the selection, plus the projects of the selected project deletions.
  function purgeTargets(repos: Repositories, selection: TrashSelection): PurgeTargets {
    return {
      itemIds: selectedItems(repos, selection).map((item) => item.id),
      projectIds: repos.trash.projectIdsInDeletions(selection.deletionIds ?? []),
    };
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
      if (!already) throw notFound("item", id);
      return already.deletionId;
    },

    list(actor, cursor) {
      assertUser(actor);
      return store.transaction((repos) => {
        const retention = readTrashRetention(repos);
        const page = repos.trash.listDeletions({
          limit: deletionPageSize,
          ...(cursor && { after: decodeTimeIdCursor(cursor) }),
        });
        const previews = Map.groupBy(
          repos.trash.listPreviews(
            page.deletions.map((d) => d.id),
            previewSize,
          ),
          (item) => item.deletionId,
        );
        const entries = page.deletions.map((deletion) => {
          const preview = previews.get(deletion.id) ?? [];
          const purgeAt = purgeDate(retention, deletion.createdAt);
          return purgeAt ? { ...deletion, preview, purgeAt } : { ...deletion, preview };
        });
        const itemCount = repos.trash.countItems();
        return page.next
          ? { entries, itemCount, nextCursor: encodeTimeIdCursor(page.next) }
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
        ...(cursor && { after: decodeTimeIdCursor(cursor) }),
      });
      return page.next
        ? { items: page.items, nextCursor: encodeTimeIdCursor(page.next) }
        : { items: page.items };
    },

    getItem(actor, id) {
      assertUser(actor);
      const item = store.trash.findItem(id);
      if (!item) throw notFound("item", id, { message: "Item not found in the trash" });
      const content = store.itemContent.find(id);
      return content ? { item, content } : { item };
    },

    restore(actor, selection) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Restored items", (op) => {
        const { repos } = op;
        let restored = 0;
        const projectNames: string[] = [];
        const itemDeletions: string[] = [];
        for (const deletionId of unique(selection.deletionIds ?? [])) {
          const deletion = repos.trash.findDeletion(deletionId);
          const project = deletion?.projectId && repos.trash.findProject(deletion.projectId);
          if (deletion?.projectId && project) {
            projectNames.push(project.name);
            restored += restoreProjectDeletion(op, deps.enqueue, deletionId, deletion.projectId);
          } else {
            itemDeletions.push(deletionId);
          }
        }
        const items = selectedItems(repos, {
          deletionIds: itemDeletions,
          itemIds: selection.itemIds ?? [],
        });
        restoreItems(op, deps.enqueue, items);
        restored += items.length;
        const [onlyProject] = projectNames;
        if (projectNames.length === 0) op.setLabel(itemsLabel("Restored", items));
        else if (projectNames.length === 1 && onlyProject && items.length === 0) {
          op.setLabel(`Restored project ${quote(onlyProject)}`);
        } else op.setLabel(`Restored ${countLabel(projectNames.length, "project")}`);
        return restored;
      });
    },

    purge(actor, selection) {
      assertUser(actor);
      return purgeSelection(actor, purgeTargets(store, selection), "manual");
    },

    empty(actor) {
      assertUser(actor);
      return purgeSelection(
        actor,
        { itemIds: store.trash.allItemIds(), projectIds: store.trash.allProjectIds() },
        "empty",
      );
    },

    purgeExpired() {
      const retention = readTrashRetention(store);
      if (retention === "never") return 0;
      const cutoff = retentionCutoff(retention, deps.now());
      const deletionIds = store.trash.deletionIdsCreatedBefore(cutoff);
      return purgeSelection(systemActor, purgeTargets(store, { deletionIds }), "retention");
    },

    countExpiring(actor, retention) {
      assertUser(actor);
      return store.trash.countItemsInDeletionsCreatedBefore(retentionCutoff(retention, deps.now()));
    },
  };
}
