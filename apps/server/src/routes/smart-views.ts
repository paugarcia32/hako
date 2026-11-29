import {
  CreateSmartView,
  ReorderSmartViews,
  type SmartViewCounts,
  type SmartViewListResponse,
  UpdateSmartView,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { parseJson } from "../http/parse-json.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toSmartView } from "../presenters/smart-view.js";

export const smartViews = new Hono<AppEnv>()
  .get("/", requireLevel("read"), (c) => {
    const body: SmartViewListResponse = {
      smartViews: currentServices(c).smartViews.list().map(toSmartView),
    };
    return c.json(body);
  })
  .get("/counts", requireLevel("read"), (c) => {
    const body: SmartViewCounts = currentServices(c).smartViews.counts(c.var.log);
    return c.json(body);
  })
  .put("/order", requireLevel("reorganize"), async (c) => {
    const { ids } = await parseJson(c, ReorderSmartViews);
    const views = currentServices(c).smartViews.reorder(currentActor(c), ids);
    const body: SmartViewListResponse = { smartViews: views.map(toSmartView) };
    return c.json(body);
  })
  .get("/:id", requireLevel("read"), (c) => {
    return c.json(toSmartView(currentServices(c).smartViews.get(c.req.param("id"))));
  })
  .post("/", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, CreateSmartView);
    const view = currentServices(c).smartViews.create(currentActor(c), input);
    return c.json(toSmartView(view), 201);
  })
  .patch("/:id", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, UpdateSmartView);
    const view = currentServices(c).smartViews.update(currentActor(c), c.req.param("id"), input);
    return c.json(toSmartView(view));
  })
  .delete("/:id", requireLevel("reorganize"), (c) => {
    currentServices(c).smartViews.delete(currentActor(c), c.req.param("id"));
    return c.body(null, 204);
  });
