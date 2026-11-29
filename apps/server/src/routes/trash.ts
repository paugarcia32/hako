import {
  ExpiringTrashQuery,
  type ExpiringTrashResponse,
  PurgeRequest,
  type PurgeResponse,
  RestoreRequest,
  type RestoreResponse,
  type TrashedItemListResponse,
  type TrashListResponse,
  TrashPageQuery,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireLevel } from "../http/require-level.js";
import { requireSession } from "../http/require-session.js";
import type { AppEnv } from "../models/app-env.js";
import { toTrashEntry, toTrashedItem, toTrashedItemDetail } from "../presenters/trash.js";

export const trash = new Hono<AppEnv>()
  .get("/", requireSession, (c) => {
    const { cursor } = parseQuery(c, TrashPageQuery);
    const page = currentServices(c).trash.list(currentActor(c), cursor);
    const body: TrashListResponse = {
      deletions: page.entries.map(toTrashEntry),
      itemCount: page.itemCount,
    };
    if (page.nextCursor) body.nextCursor = page.nextCursor;
    return c.json(body);
  })
  .get("/expiring", requireSession, (c) => {
    const { retentionDays } = parseQuery(c, ExpiringTrashQuery);
    const body: ExpiringTrashResponse = {
      itemCount: currentServices(c).trash.countExpiring(currentActor(c), retentionDays),
    };
    return c.json(body);
  })
  .get("/items/:id", requireSession, (c) => {
    const found = currentServices(c).trash.getItem(currentActor(c), c.req.param("id"));
    return c.json(toTrashedItemDetail(found));
  })
  .get("/:deletionId", requireSession, (c) => {
    const { cursor } = parseQuery(c, TrashPageQuery);
    const page = currentServices(c).trash.listItems(
      currentActor(c),
      c.req.param("deletionId"),
      cursor,
    );
    const body: TrashedItemListResponse = { items: page.items.map(toTrashedItem) };
    if (page.nextCursor) body.nextCursor = page.nextCursor;
    return c.json(body);
  })
  .post("/restore", requireLevel("reorganize"), async (c) => {
    const selection = await parseJson(c, RestoreRequest);
    const body: RestoreResponse = {
      restored: currentServices(c).trash.restore(currentActor(c), selection),
    };
    c.var.log.info({ restored: body.restored }, "items restored from trash");
    return c.json(body);
  })
  .post("/purge", requireSession, async (c) => {
    const selection = await parseJson(c, PurgeRequest);
    const body: PurgeResponse = {
      purged: currentServices(c).trash.purge(currentActor(c), selection),
    };
    c.var.log.info({ purged: body.purged }, "items deleted forever");
    return c.json(body);
  })
  .post("/empty", requireSession, (c) => {
    const body: PurgeResponse = { purged: currentServices(c).trash.empty(currentActor(c)) };
    c.var.log.info({ purged: body.purged }, "trash emptied");
    return c.json(body);
  });
