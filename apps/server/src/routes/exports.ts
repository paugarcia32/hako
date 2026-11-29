import { Readable } from "node:stream";
import { type ExportListResponse, ExportRequest } from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { parseJson } from "../http/parse-json.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toExportSummary } from "../presenters/export.js";

export const exports = new Hono<AppEnv>()
  .post("/", requireLevel("read"), async (c) => {
    const { format, scope } = await parseJson(c, ExportRequest);
    const view = currentServices(c).exports.create(currentActor(c), { format, scope });
    c.var.log.info({ exportId: view.record.id, format, scope: scope.kind }, "export requested");
    return c.json(toExportSummary(view), 202);
  })
  .get("/", requireLevel("read"), (c) => {
    const body: ExportListResponse = {
      exports: currentServices(c).exports.list().map(toExportSummary),
    };
    return c.json(body);
  })
  .get("/:id", requireLevel("read"), (c) => {
    return c.json(toExportSummary(currentServices(c).exports.get(c.req.param("id"))));
  })
  .post("/:id/cancel", requireLevel("read"), async (c) => {
    const view = await currentServices(c).exports.cancel(currentActor(c), c.req.param("id"));
    c.var.log.info({ exportId: view.record.id }, "export cancelled");
    return c.json(toExportSummary(view));
  })
  .get("/:id/file", requireLevel("read"), async (c) => {
    const file = await currentServices(c).exports.download(c.req.param("id"));
    c.header("Content-Type", file.contentType);
    c.header("Content-Length", String(file.bytes));
    c.header("Content-Disposition", `attachment; filename="${file.filename}"`);
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Cache-Control", "private, no-store");
    return c.body(Readable.toWeb(file.stream) as ReadableStream);
  });
