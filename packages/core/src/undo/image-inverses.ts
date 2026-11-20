import { quote } from "../operations/quote.js";
import type { Inverse } from "./models/inverse.js";
import { ItemImageChangedData } from "./models/item-image-changed-data.js";
import { parseData, undoConflict } from "./undo-conflict.js";

export const undoItemImageChanged: Inverse = ({ op, row }) => {
  const data = parseData(row, ItemImageChangedData);
  const { repos } = op;
  const item = repos.items.findById(row.targetId);
  if (!item) throw undoConflict(row, "the item was deleted since");
  if (item.image?.id !== data.to) {
    throw undoConflict(row, `the image of ${quote(item.title)} changed since`, item.title);
  }
  if (data.from && !repos.assets.find(data.from)) {
    throw undoConflict(row, "the previous image is no longer stored", item.title);
  }
  repos.items.setImage(item.id, data.from, op.runtime.now());
  if (!data.wasEdited) {
    repos.items.setEditedFields(
      item.id,
      item.editedFields.filter((field) => field !== "image"),
    );
  }
};
