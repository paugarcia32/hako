import { NotFoundError } from "@hako/core/errors";
import {
  type EntryUpdateResponse,
  FeedEntryIds,
  FeedEntryListQuery,
  MarkAllEntriesRead,
  MarkEntriesRead,
  type SavedEntry,
  SaveEntriesRequest,
  type SaveEntriesResponse,
  SaveEntryRequest,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toFeedEntryList, toSavedEntry } from "../presenters/feed.js";

function updated(count: number): EntryUpdateResponse {
  return { updated: count };
}

export const feedEntries = new Hono<AppEnv>()
  .get("/", requireLevel("read"), (c) => {
    const query = parseQuery(c, FeedEntryListQuery);
    const list = c.var.container.services.feedEntries.list({
      view: query.view,
      ...(query.feedId && { feedId: query.feedId }),
      ...(query.cursor && { cursor: query.cursor }),
      ...(query.limit && { limit: query.limit }),
    });
    return c.json(toFeedEntryList(list));
  })
  .post("/read", requireLevel("reorganize"), async (c) => {
    const { ids, read } = await parseJson(c, MarkEntriesRead);
    return c.json(
      updated(c.var.container.services.feedEntries.markRead(currentActor(c), ids, read)),
    );
  })
  .post("/read-all", requireLevel("reorganize"), async (c) => {
    const { feedId, before } = await parseJson(c, MarkAllEntriesRead);
    const count = c.var.container.services.feedEntries.markAllRead(
      currentActor(c),
      new Date(before),
      feedId,
    );
    return c.json(updated(count));
  })
  .post("/dismiss", requireLevel("reorganize"), async (c) => {
    const { ids } = await parseJson(c, FeedEntryIds);
    return c.json(updated(c.var.container.services.feedEntries.dismiss(currentActor(c), ids)));
  })
  .post("/undismiss", requireLevel("reorganize"), async (c) => {
    const { ids } = await parseJson(c, FeedEntryIds);
    return c.json(updated(c.var.container.services.feedEntries.undismiss(currentActor(c), ids)));
  })
  .post("/save", requireLevel("add"), async (c) => {
    const { ids, projectId } = await parseJson(c, SaveEntriesRequest);
    const saved = c.var.container.services.feedEntries.save(currentActor(c), ids, projectId);
    const body: SaveEntriesResponse = { saved: saved.map(toSavedEntry) };
    return c.json(body);
  })
  .post("/:id/save", requireLevel("add"), async (c) => {
    const input = await parseJson(c, SaveEntryRequest.optional());
    const id = c.req.param("id");
    const [saved] = c.var.container.services.feedEntries.save(
      currentActor(c),
      [id],
      input?.projectId,
    );
    if (!saved) throw new NotFoundError("feed_entry_not_found", "Feed entry not found", { id });
    const body: SavedEntry = toSavedEntry(saved);
    return c.json(body);
  });
