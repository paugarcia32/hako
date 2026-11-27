import type { AssetRecord, ItemRow, TrashedItemRecord } from "@hako/db";
import { assertMaxBytes, sniffFileKind } from "@hako/extractors";
import { isImageKind } from "@hako/schemas";
import { actorRef } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { notFound, ValidationError } from "../errors.js";
import { writeImageAsset } from "../images/image-asset.js";
import type { SavedItem } from "../items/models/saved-item.js";
import { requireLiveItem, requireProjectId, reviseItem } from "../items/revise-item.js";
import { attachNote } from "../notes/note-actions.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { acceptTags } from "../tags/accept-tags.js";
import { resolveTagIds, resolveTagNames } from "../tags/resolve-tags.js";
import { restoreItems } from "../trash/trash-actions.js";
import { attachFile, sha256Of } from "./file-asset.js";
import { downloadName, titleFromFileName } from "./file-kinds.js";
import type { FileContent } from "./models/file-content.js";
import type { FileDeps } from "./models/file-deps.js";
import type { SaveFileInput } from "./models/file-input.js";
import type { FileService } from "./models/file-service.js";

// The one way an upload becomes an item. The same file (by content) is one item: an existing one
// is returned, a trashed one is restored. Otherwise the original is kept and the item is queued
// for processing (text, pages, OCR).
export function createFileService(deps: FileDeps): FileService {
  const { store, assets } = deps;

  return {
    async save(actor, input) {
      assertLevel(actor, "add");
      assertMaxBytes(input.bytes.byteLength, deps.maxFileBytes);
      const kind = sniffFileKind(input.bytes, input.filename);
      if (!kind) {
        throw new ValidationError("file_unsupported", "This type of file is not supported", {
          filename: input.filename,
        });
      }
      const sha256 = sha256Of(input.bytes);

      // Checked here to skip writing the files, and again in the transaction: two uploads of the
      // same file at once must still make one item.
      const existing = store.items.findFileBySha256(sha256);
      if (existing) return { item: existing, created: false };
      const wasTrashed = store.trash.findFileBySha256(sha256) !== undefined;

      const itemId = deps.newId();
      const fileAssetId = deps.newId();
      let image: AssetRecord | undefined;
      if (!wasTrashed) {
        // Written before the transaction: if it then saves nothing, the sweep removes the files.
        if (isImageKind(kind)) {
          image = await writeImageAsset(
            deps,
            input.bytes,
            { itemId, source: "user" },
            deps.maxFileBytes,
          );
        }
        await assets.writeFile(fileAssetId, input.bytes);
      }

      return withOperation(
        deps,
        actor,
        `Added ${quote(titleFromFileName(input.filename))}`,
        (op): SavedItem => {
          const { repos, runtime } = op;
          const live = repos.items.findFileBySha256(sha256);
          if (live) return { item: live, created: false };
          const trashed = repos.trash.findFileBySha256(sha256);
          if (trashed) return restoreTrashed(op, deps, input, trashed);
          // Purged since the check above: the original was never written, so nothing is saved.
          if (wasTrashed) throw notFound("file", sha256);

          if (input.projectId) requireProjectId(repos, input.projectId);
          const now = runtime.now();
          const {
            names: tagNames,
            existing: existingTags,
            missing: createdTags,
          } = resolveTagNames(repos, input.tags ?? []);
          const row: ItemRow = {
            id: itemId,
            title: titleFromFileName(input.filename),
            titleSource: "default",
            type: "file",
            status: "inbox",
            createdBy: actorRef(op.actor),
            fetchStatus: "pending",
            createdAt: now,
            updatedAt: now,
          };
          if (input.projectId) row.projectId = input.projectId;

          repos.items.insert(row);
          attachFile(
            repos,
            deps,
            {
              itemId,
              assetId: fileAssetId,
              kind,
              bytes: input.bytes.byteLength,
              sha256,
              source: "user",
              ...(image && { image }),
            },
            now,
          );
          acceptTags(op, existingTags, "assigned");
          repos.items.setTags(itemId, resolveTagIds(op, tagNames), now);

          const data: Record<string, string | number | string[]> = {
            fileKind: kind,
            bytes: input.bytes.byteLength,
          };
          if (input.projectId) data.projectId = input.projectId;
          if (tagNames.length > 0) data.tags = tagNames;
          if (createdTags.length > 0) data.createdTags = createdTags;
          recordActivity(op, {
            action: "item.created",
            targetKind: "item",
            targetId: itemId,
            data,
          });

          if (input.note) attachNote(op, requireLiveItem(repos, itemId), input.note);
          return { item: requireLiveItem(repos, itemId), created: true };
        },
      );
    },

    async read(itemId): Promise<FileContent> {
      const item = store.items.findById(itemId) ?? store.trash.findItem(itemId);
      if (!item?.file) throw notFound("file", itemId);
      const bytes = await assets.readFile(item.file.id);
      if (!bytes) throw notFound("file", itemId);
      // Markdown and text are served as text: a browser must never render them as HTML.
      const text = item.file.kind === "md" || item.file.kind === "txt";
      return {
        bytes,
        contentType: text ? "text/plain; charset=utf-8" : item.file.mimeType,
        filename: downloadName(item.title, item.file.kind),
      };
    },
  };
}

function restoreTrashed(
  op: OperationScope,
  deps: FileDeps,
  input: SaveFileInput,
  trashed: TrashedItemRecord,
): SavedItem {
  if (input.projectId) requireProjectId(op.repos, input.projectId);
  restoreItems(op, deps.enqueue, [trashed], "resaved");
  const { item } = reviseItem(op, requireLiveItem(op.repos, trashed.id), {
    ...(input.projectId && { project: { kind: "set", id: input.projectId } }),
    addTags: input.tags ?? [],
  });
  op.setLabel(`Restored ${quote(item.title)} from trash`);
  return { item, created: false, restoredFromTrash: true };
}
