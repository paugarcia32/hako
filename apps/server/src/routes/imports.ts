import { ValidationError } from "@hako/core/errors";
import type { ImportOptionsRecord } from "@hako/db";
import {
  ImportEntryQuery,
  type ImportListResponse,
  ImportOptions,
  type ImportTrashResult,
  type RetryFailedResponse,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireDelete } from "../http/require-delete.js";
import { requireLevel } from "../http/require-level.js";
import { uploadLimit } from "../http/upload-limit.js";
import type { AppEnv } from "../models/app-env.js";
import { toImportDetail, toImportEntryPage, toImportSummary } from "../presenters/import.js";

function toOptionsRecord(options: ImportOptions): ImportOptionsRecord {
  const record: ImportOptionsRecord = {
    duplicates: options.duplicates,
    folders: options.folders,
    defaultStatus: options.defaultStatus,
    fetch: options.fetch,
  };
  if (options.projectId) record.projectId = options.projectId;
  if (options.extraTag) record.extraTag = options.extraTag;
  return record;
}

export const imports = new Hono<AppEnv>()
  .post("/", requireLevel("add"), uploadLimit, async (c) => {
    const form = await c.req.parseBody().catch(() => undefined);
    const file = form?.file;
    if (!(file instanceof File)) {
      throw new ValidationError("invalid_input", "Send the bookmarks file in a `file` field", {});
    }
    const view = await currentServices(c).imports.upload(currentActor(c), {
      bytes: new Uint8Array(await file.arrayBuffer()),
      filename: file.name,
    });
    c.var.log.info(
      { importId: view.record.id, format: view.record.format, bytes: view.record.bytes },
      "import uploaded",
    );
    return c.json(toImportSummary(view), 202);
  })
  .get("/", requireLevel("read"), (c) => {
    const body: ImportListResponse = {
      imports: currentServices(c).imports.list().map(toImportSummary),
    };
    return c.json(body);
  })
  .get("/:id", requireLevel("read"), (c) => {
    return c.json(toImportDetail(currentServices(c).imports.get(c.req.param("id"))));
  })
  .get("/:id/entries", requireLevel("read"), (c) => {
    const { outcome, cursor, limit } = parseQuery(c, ImportEntryQuery);
    const page = currentServices(c).imports.entries(c.req.param("id"), {
      ...(outcome && { outcome }),
      ...(cursor && { cursor }),
      ...(limit && { limit }),
    });
    return c.json(toImportEntryPage(page));
  })
  .post("/:id/start", requireLevel("add"), async (c) => {
    const options = toOptionsRecord(await parseJson(c, ImportOptions));
    const view = currentServices(c).imports.start(currentActor(c), c.req.param("id"), options);
    c.var.log.info({ importId: view.record.id, ...options }, "import started");
    return c.json(toImportSummary(view));
  })
  .post("/:id/cancel", requireLevel("add"), async (c) => {
    const view = await currentServices(c).imports.cancel(currentActor(c), c.req.param("id"));
    c.var.log.info({ importId: view.record.id }, "import cancelled");
    return c.json(toImportSummary(view));
  })
  .post("/:id/retry-failed", requireLevel("reorganize"), (c) => {
    const body: RetryFailedResponse = currentServices(c).jobs.retryFailed(currentActor(c), {
      batchId: c.req.param("id"),
    });
    c.var.log.info(
      { importId: c.req.param("id"), retried: body.retried },
      "import fetches retried",
    );
    return c.json(body);
  })
  .post("/:id/trash-items", requireDelete(), (c) => {
    const body: ImportTrashResult = currentServices(c).imports.trashItems(
      currentActor(c),
      c.req.param("id"),
    );
    c.var.log.info(
      { importId: c.req.param("id"), trashed: body.trashed },
      "imported items trashed",
    );
    return c.json(body);
  });
