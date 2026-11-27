import type { AssetRecord } from "@hako/db";
import { maxImageBytes, processImage } from "@hako/extractors";
import type { ImageDeps } from "./models/image-deps.js";
import type { ImageOrigin } from "./models/image-origin.js";

// Checks and resizes the image and writes its files. The caller inserts the row: files without
// a row (a failed transaction) are swept later.
export async function writeImageAsset(
  deps: Pick<ImageDeps, "assets" | "newId" | "now">,
  bytes: Uint8Array,
  origin: ImageOrigin,
  maxBytes = maxImageBytes,
): Promise<AssetRecord> {
  const processed = await processImage(bytes, { maxBytes });
  const id = deps.newId();
  await deps.assets.write(id, processed.files);
  const asset: AssetRecord = {
    id,
    itemId: origin.itemId,
    kind: "image",
    source: origin.source,
    mimeType: "image/webp",
    width: processed.width,
    height: processed.height,
    bytes: Object.values(processed.files).reduce((sum, file) => sum + file.byteLength, 0),
    sha256: processed.sha256,
    createdAt: deps.now(),
  };
  if (origin.originUrl) asset.originUrl = origin.originUrl;
  return asset;
}
