import { CreateItemInput } from "@hako/schemas";
import { defineTool } from "../define-tool.js";
import { describeItem } from "../describe-item.js";
import { savedContent } from "../saved-content.js";

export const saveLink = defineTool({
  name: "save_link",
  level: "add",
  title: "Save a link",
  description:
    "Save a URL in the user's library. Hako fetches its title and text in the background, so read_item may take a while to have them. A URL that was already saved is not duplicated.",
  input: CreateItemInput,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  run({ actor, services }, input) {
    const { item, created, restoredFromTrash } = services.items.create(actor, input);
    const outcome = restoredFromTrash
      ? "It was in the trash and is back in the library."
      : created
        ? "Saved."
        : "It was already saved.";
    return `${outcome}\n${savedContent(describeItem(item))}`;
  },
});
