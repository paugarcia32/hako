import { ValidationError } from "@hako/core/errors";
import type { ImageInput } from "@hako/core/images";
import { SetItemImageUrlInput } from "@hako/schemas";
import type { Context } from "hono";
import { parseJson } from "./parse-json.js";

// A multipart upload (`file` field) or JSON `{ url }`.
export async function parseImageInput(c: Context): Promise<ImageInput> {
  if (c.req.header("content-type")?.startsWith("multipart/form-data")) {
    const { file } = await c.req.parseBody();
    if (!(file instanceof File)) {
      throw new ValidationError("invalid_input", "Send the image in a `file` field", {});
    }
    return { kind: "file", bytes: new Uint8Array(await file.arrayBuffer()) };
  }
  const { url } = await parseJson(c, SetItemImageUrlInput);
  return { kind: "url", url };
}
