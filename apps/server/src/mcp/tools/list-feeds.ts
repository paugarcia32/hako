import { ListFeedsToolInput } from "@hako/schemas";
import { defineTool } from "../define-tool.js";
import { describeFeed } from "../describe-feed.js";
import { savedContent } from "../saved-content.js";

const maxFeeds = 100;

export const listFeeds = defineTool({
  name: "list_feeds",
  level: "read",
  title: "List feeds",
  description:
    "The sites, blogs and channels the user follows, with their ids and how many unread entries each has. Use list_feed_entries to see the entries.",
  input: ListFeedsToolInput,
  annotations: { readOnlyHint: true, openWorldHint: false },
  run({ services }, { offset }) {
    const { feeds } = services.feeds.list();
    const end = offset + maxFeeds;
    const page = feeds.slice(offset, end);
    if (page.length === 0) return "No feeds found.";
    const list = savedContent(page.map((feed) => `- ${describeFeed(feed)}`).join("\n"));
    const more =
      feeds.length > end
        ? `There are ${feeds.length} feeds: call list_feeds again with offset ${end}.`
        : "No more feeds.";
    return `${list}\n${more}`;
  },
});
