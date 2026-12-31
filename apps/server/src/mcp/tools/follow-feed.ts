import { CreateFeed } from "@hako/schemas";
import { toSubscribeInput } from "../../routes/feed-filters.js";
import { defineTool } from "../define-tool.js";
import { describeFeed } from "../describe-feed.js";
import { oneLine, savedContent } from "../saved-content.js";

export const followFeed = defineTool({
  name: "follow_feed",
  level: "add",
  title: "Follow a feed",
  description: `Follow a site, blog or YouTube channel by the address of its page or of its feed. If the page has several feeds, you get the list to choose from and nothing is followed yet.
\`destination\` says where new entries go: "feeds" (default) only lists them, "inbox" saves every one to the library, "project" saves them to \`projectId\`. Keep the default unless the user asks for another.`,
  input: CreateFeed,
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async run({ actor, services }, input) {
    const found = await services.feeds.discover(actor, input.url);
    const [only] = found;
    if (!only || found.length > 1) {
      const options = found.map(({ url, feed, existingFeedId }) => {
        const followed = existingFeedId ? " (already followed)" : "";
        return `- ${oneLine(feed.title)}${followed}: ${url}`;
      });
      return `This page has several feeds. Call follow_feed again with the url of one:\n${savedContent(options.join("\n"))}`;
    }
    if (only.existingFeedId) {
      const feed = services.feeds.get(only.existingFeedId);
      return `Already followed, nothing changed.\n${savedContent(describeFeed(feed))}`;
    }
    const feed = await services.feeds.subscribe(
      actor,
      toSubscribeInput({ ...input, url: only.url }),
    );
    return `Followed.\n${savedContent(describeFeed(feed))}`;
  },
});
