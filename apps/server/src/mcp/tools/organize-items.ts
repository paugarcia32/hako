import { OrganizeItemsInput } from "@hako/schemas";
import { toOrganizeChanges } from "../../routes/item-filters.js";
import { defineTool } from "../define-tool.js";

export const organizeItems = defineTool({
  name: "organize_items",
  level: "reorganize",
  title: "Organize several items",
  description:
    "Move items to a project (projectId, or null to take them out of theirs), add tags to them (addTags keeps the ones they have), or both. It is one change that the user can undo at once, so prefer one call to many.",
  input: OrganizeItemsInput,
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  run({ actor, services }, input) {
    const changes = toOrganizeChanges(input);
    const { updated, ignored } = services.items.organizeMany(actor, input.ids, changes);
    const unknown = ignored.length > 0 ? ` These ids are not items: ${ignored.join(", ")}.` : "";
    return `${updated.length} items changed.${unknown}`;
  },
});
