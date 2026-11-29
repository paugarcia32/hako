import type { UndoResponse } from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { requireSession } from "../http/require-session.js";
import type { AppEnv } from "../models/app-env.js";
import { toOperationDetail } from "../presenters/operation-detail.js";

export const operations = new Hono<AppEnv>()
  .get("/:id", requireSession, (c) =>
    c.json(
      toOperationDetail(
        currentServices(c).history.getOperation(currentActor(c), c.req.param("id")),
      ),
    ),
  )
  .post("/:id/undo", requireSession, (c) => {
    const id = c.req.param("id");
    const body: UndoResponse = {
      operationId: currentServices(c).undo.undo(currentActor(c), id),
    };
    c.var.log.info({ operationId: id, undoOperationId: body.operationId }, "operation undone");
    return c.json(body);
  });
