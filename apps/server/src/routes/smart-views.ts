import {
  CreateSmartView,
  ReorderSmartViews,
  type SmartViewCounts,
  type SmartViewListResponse,
  UpdateSmartView,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toSmartView } from "../presenters/smart-view.js";

export const smartViews = new Hono<AppEnv>()
  .get("/", requireLevel("read"), (c) => {
    const body: SmartViewListResponse = {
      smartViews: c.var.container.services.smartViews.list().map(toSmartView),
    };
    return c.json(body);
  })
  .get("/counts", requireLevel("read"), (c) => {
    const body: SmartViewCounts = c.var.container.services.smartViews.counts(c.var.log);
    return c.json(body);
  })
  .put("/order", requireLevel("reorganize"), async (c) => {
    const { ids } = await parseJson(c, ReorderSmartViews);
    const views = c.var.container.services.smartViews.reorder(currentActor(c), ids);
    const body: SmartViewListResponse = { smartViews: views.map(toSmartView) };
    return c.json(body);
  })
  .get("/:id", requireLevel("read"), (c) => {
    return c.json(toSmartView(c.var.container.services.smartViews.get(c.req.param("id"))));
  })
  .post("/", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, CreateSmartView);
    const view = c.var.container.services.smartViews.create(currentActor(c), input);
    return c.json(toSmartView(view), 201);
  })
  .patch("/:id", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, UpdateSmartView);
    const view = c.var.container.services.smartViews.update(
      currentActor(c),
      c.req.param("id"),
      input,
    );
    return c.json(toSmartView(view));
  })
  .delete("/:id", requireLevel("reorganize"), (c) => {
    c.var.container.services.smartViews.delete(currentActor(c), c.req.param("id"));
    return c.body(null, 204);
  });
