import type { UndoResponse } from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { requireSession } from "../http/require-session.js";
import type { AppEnv } from "../models/app-env.js";

export const operations = new Hono<AppEnv>().post("/:id/undo", requireSession, (c) => {
  const id = c.req.param("id");
  const body: UndoResponse = {
    operationId: c.var.container.services.undo.undo(currentActor(c), id),
  };
  c.var.log.info({ operationId: id, undoOperationId: body.operationId }, "operation undone");
  return c.json(body);
});
