import { ValidationError } from "@hako/core/errors";
import type { FeedChanges } from "@hako/core/feeds";
import {
  CreateFeed,
  DiscoverFeedRequest,
  type DiscoverFeedResponse,
  type OpmlImportResult,
  UpdateFeed,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { requireDelete } from "../http/require-delete.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toDiscoveredFeed, toFeed, toFeedList } from "../presenters/feed.js";

const maxOpmlBytes = 2 * 1024 * 1024;

function toFeedChanges(input: UpdateFeed): FeedChanges {
  const changes: FeedChanges = {};
  if (input.customTitle === null) changes.clearCustomTitle = true;
  else if (input.customTitle !== undefined) changes.customTitle = input.customTitle;
  if (input.url !== undefined) changes.url = input.url;
  if (input.destination !== undefined) changes.destination = input.destination;
  if (input.projectId !== undefined) changes.projectId = input.projectId;
  return changes;
}

export const feeds = new Hono<AppEnv>()
  .post("/discover", requireLevel("add"), async (c) => {
    const { url } = await parseJson(c, DiscoverFeedRequest);
    const found = await c.var.container.services.feeds.discover(currentActor(c), url);
    const body: DiscoverFeedResponse = { feeds: found.map(toDiscoveredFeed) };
    return c.json(body);
  })
  .get("/opml", requireLevel("read"), (c) => {
    const xml = c.var.container.services.feeds.exportOpml();
    c.header("Content-Type", "text/x-opml; charset=utf-8");
    c.header("Content-Disposition", 'attachment; filename="hako-feeds.opml"');
    return c.body(xml);
  })
  .post("/opml", requireLevel("add"), async (c) => {
    const form = await c.req.parseBody().catch(() => undefined);
    const file = form?.file;
    if (!(file instanceof File)) {
      throw new ValidationError("invalid_input", "Send the OPML file in a `file` field");
    }
    if (file.size > maxOpmlBytes) {
      throw new ValidationError("file_too_large", "The OPML file is too large", {
        maxBytes: maxOpmlBytes,
      });
    }
    const result = c.var.container.services.feeds.importOpml(currentActor(c), await file.text());
    const body: OpmlImportResult = result;
    c.var.log.info(
      { added: result.added, existing: result.existing, invalid: result.invalid.length },
      "OPML imported",
    );
    return c.json(body);
  })
  .post("/refresh", requireLevel("reorganize"), (c) => {
    const count = c.var.container.services.feeds.refreshAll(currentActor(c));
    return c.json({ enqueued: count }, 202);
  })
  .get("/", requireLevel("read"), (c) => c.json(toFeedList(c.var.container.services.feeds.list())))
  .post("/", requireLevel("add"), async (c) => {
    const input = await parseJson(c, CreateFeed);
    const feed = await c.var.container.services.feeds.subscribe(currentActor(c), {
      url: input.url,
      destination: input.destination,
      ...(input.customTitle && { customTitle: input.customTitle }),
      ...(input.projectId && { projectId: input.projectId }),
    });
    c.var.log.info({ feedId: feed.id, url: feed.url }, "feed subscribed");
    return c.json(toFeed(feed), 201);
  })
  .get("/:id", requireLevel("read"), (c) =>
    c.json(toFeed(c.var.container.services.feeds.get(c.req.param("id")))),
  )
  .patch("/:id", requireLevel("reorganize"), async (c) => {
    const changes = toFeedChanges(await parseJson(c, UpdateFeed));
    const feed = await c.var.container.services.feeds.update(
      currentActor(c),
      c.req.param("id"),
      changes,
    );
    return c.json(toFeed(feed));
  })
  .delete("/:id", requireLevel("reorganize"), requireDelete(), (c) => {
    const id = c.req.param("id");
    c.var.container.services.feeds.unsubscribe(currentActor(c), id);
    c.var.log.info({ feedId: id }, "feed unsubscribed");
    return c.body(null, 204);
  })
  .post("/:id/refresh", requireLevel("reorganize"), (c) => {
    c.var.container.services.feeds.refresh(currentActor(c), c.req.param("id"));
    return c.json({ enqueued: 1 }, 202);
  });
