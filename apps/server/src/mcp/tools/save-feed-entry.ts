import { notFound } from "@hako/core/errors";
import { SaveFeedEntryToolInput } from "@hako/schemas";
import { defineTool } from "../define-tool.js";

const outcomes = {
  created: "Saved.",
  existing: "Its link was already in the library, and that item did not change.",
  restored: "It was in the trash and is back in the library.",
};

export const saveFeedEntry = defineTool({
  name: "save_feed_entry",
  level: "add",
  title: "Save a feed entry",
  description:
    "Save an entry of a feed in the user's library, in a project if you give one. Hako fetches its text in the background, so read_item may take a while to have it.",
  input: SaveFeedEntryToolInput,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  run({ actor, services }, { id, projectId }) {
    const [saved] = services.feedEntries.save(actor, [id], projectId);
    if (!saved) throw notFound("feed_entry", id);
    return `${outcomes[saved.result]} Its item id is ${saved.entry.item?.id}.`;
  },
});
