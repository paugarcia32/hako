import { notFound } from "@hako/core/errors";
import { ImageSize } from "@hako/schemas";
import { Hono } from "hono";
import { currentServices } from "../http/current-services.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";

// An asset never changes: a new image gets a new id, so its files can be cached forever.
export const assets = new Hono<AppEnv>().get("/:assetId/:size", requireLevel("read"), async (c) => {
  const assetId = c.req.param("assetId");
  const size = ImageSize.safeParse(c.req.param("size"));
  if (!size.success) throw notFound("image", assetId);
  const file = await currentServices(c).images.read(assetId, size.data);
  return c.body(file, 200, {
    "Content-Type": "image/webp",
    "Cache-Control": "private, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
});
