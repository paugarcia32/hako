import {
  CreateItemInput,
  ItemListQuery,
  type ItemListResponse,
  UpdateItemInput,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toItemDetail, toItemSummary, toListedItem } from "../presenters/item-summary.js";
import { toItemChanges, toItemListFilter } from "./item-filters.js";

export const items = new Hono<AppEnv>()
  .post("/", requireLevel("add"), async (c) => {
    const input = await parseJson(c, CreateItemInput);
    const { item, created } = c.var.container.services.items.create(currentActor(c), input);
    if (created) c.var.log.info({ itemId: item.id, url: item.url }, "item saved");
    return c.json(toItemSummary(item), created ? 201 : 200);
  })
  .get("/", requireLevel("read"), (c) => {
    const filter = toItemListFilter(parseQuery(c, ItemListQuery));
    const page = c.var.container.services.items.list(filter);
    const body: ItemListResponse = { items: page.items.map((item) => toListedItem(item, page)) };
    if (page.groups) body.groups = page.groups;
    if (page.nextCursor) body.nextCursor = page.nextCursor;
    return c.json(body);
  })
  .get("/:id", requireLevel("read"), (c) => {
    const found = c.var.container.services.items.getWithContent(c.req.param("id"));
    return c.json(toItemDetail(found));
  })
  .patch("/:id", requireLevel("reorganize"), async (c) => {
    const changes = toItemChanges(await parseJson(c, UpdateItemInput));
    const item = c.var.container.services.items.update(currentActor(c), c.req.param("id"), changes);
    return c.json(toItemSummary(item));
  })
  .post("/:id/refetch", requireLevel("reorganize"), (c) => {
    const item = c.var.container.services.items.refetch(currentActor(c), c.req.param("id"));
    c.var.log.info({ itemId: item.id, url: item.url }, "item refetch requested");
    return c.json(toItemSummary(item), 202);
  })
  .delete("/:id", requireLevel("reorganize"), (c) => {
    const id = c.req.param("id");
    c.var.container.services.items.delete(currentActor(c), id);
    c.var.log.info({ itemId: id }, "item deleted");
    return c.body(null, 204);
  });
