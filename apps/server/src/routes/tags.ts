import { type TagListResponse, UpdateTagInput } from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toTagSummary } from "../presenters/tag-summary.js";

export const tags = new Hono<AppEnv>()
  .get("/", requireLevel("read"), (c) => {
    const body: TagListResponse = { tags: c.var.container.services.tags.list().map(toTagSummary) };
    return c.json(body);
  })
  .patch("/:id", requireLevel("reorganize"), async (c) => {
    const input = await parseJson(c, UpdateTagInput);
    const tag = c.var.container.services.tags.update(currentActor(c), c.req.param("id"), input);
    return c.json(toTagSummary(tag));
  })
  .delete("/:id", requireLevel("reorganize"), (c) => {
    c.var.container.services.tags.delete(currentActor(c), c.req.param("id"));
    return c.body(null, 204);
  });
