import { UpdateItemToolInput } from "@hako/schemas";
import { toItemChanges } from "../../routes/item-filters.js";
import { defineTool } from "../define-tool.js";
import { describeItem } from "../describe-item.js";
import { savedContent } from "../saved-content.js";

export const updateItem = defineTool({
  name: "update_item",
  level: "reorganize",
  title: "Edit an item",
  description:
    "Change the title, description, URL, status, project or tags of one item. Only the fields you send change. The user can undo it.",
  input: UpdateItemToolInput,
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false,
  },
  run({ actor, services }, { id, ...changes }) {
    const item = services.items.update(actor, id, toItemChanges(changes));
    return `Updated.\n${savedContent(describeItem(item))}`;
  },
});
