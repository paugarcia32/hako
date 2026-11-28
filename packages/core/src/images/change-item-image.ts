import type { ItemRecord } from "@hako/db";
import { recordActivity } from "../activity/record-activity.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import type { ItemImageChangedData } from "../undo/models/item-image-changed-data.js";

// Marked edited so a refetch keeps the user's choice.
export function changeItemImage(
  op: OperationScope,
  item: ItemRecord,
  assetId: string | undefined,
): void {
  const { repos, runtime } = op;
  const wasEdited = item.editedFields.includes("image");
  if (item.image?.id === assetId && wasEdited) return;
  repos.items.setImage(item.id, assetId, runtime.now());
  if (!wasEdited) repos.items.setEditedFields(item.id, [...item.editedFields, "image"]);
  const data: ItemImageChangedData = { wasEdited };
  if (item.image) data.from = item.image.id;
  if (assetId) data.to = assetId;
  recordActivity(op, {
    action: assetId ? "item.image_set" : "item.image_removed",
    targetKind: "item",
    targetId: item.id,
    data,
  });
}
