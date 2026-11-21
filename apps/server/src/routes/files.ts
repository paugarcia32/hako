import { ValidationError } from "@hako/core/errors";
import { NoteBody, TagName } from "@hako/schemas";
import { Hono } from "hono";
import { z } from "zod";
import { currentActor } from "../http/current-actor.js";
import { requireLevel } from "../http/require-level.js";
import { uploadLimit } from "../http/upload-limit.js";
import type { AppEnv } from "../models/app-env.js";
import { toItemDetail } from "../presenters/item-summary.js";

const UploadFields = z.object({
  projectId: z.string().min(1).optional(),
  tags: z.array(TagName).max(50).default([]),
  note: NoteBody.min(1).optional(),
});

// A file (`file` field) plus optional `projectId`, `tags` (repeated) and `note`.
export const files = new Hono<AppEnv>().post("/", requireLevel("add"), uploadLimit, async (c) => {
  const form = await c.req.parseBody({ all: true }).catch(() => undefined);
  const file = form?.file;
  const upload = Array.isArray(file) ? file[0] : file;
  if (!(upload instanceof File)) {
    throw new ValidationError("invalid_input", "Send the file in a `file` field", {});
  }
  const fields = UploadFields.safeParse({
    projectId: text(form?.projectId),
    tags: [form?.tags].flat().flatMap((value) => (typeof value === "string" ? [value] : [])),
    note: text(form?.note),
  });
  if (!fields.success) {
    throw new ValidationError("invalid_input", "Invalid input", fields.error.issues);
  }
  const bytes = new Uint8Array(await upload.arrayBuffer());
  const { item, created } = await c.var.container.services.files.save(currentActor(c), {
    bytes,
    filename: upload.name,
    ...fields.data,
  });
  c.var.log.info({ itemId: item.id, created, kind: item.file?.kind }, "file saved");
  const items = c.var.container.services.items;
  return c.json(toItemDetail(items.getWithContent(item.id)), created ? 201 : 200);
});

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}
