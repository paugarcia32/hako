import { createHash } from "node:crypto";
import type { AssetRecord, AssetSource, Repositories } from "@hako/db";
import { type FileKind, mimeOfKind } from "@hako/schemas";
import { processFileJob } from "./file-jobs.js";
import type { FileDeps } from "./models/file-deps.js";

export function sha256Of(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

// Points an existing item row at its original (and, for images, the stored image) and queues it
// for processing. The item must exist first: the asset's row references it.
export function attachFile(
  repos: Repositories,
  deps: Pick<FileDeps, "enqueue">,
  file: {
    itemId: string;
    assetId: string;
    kind: FileKind;
    bytes: number;
    sha256: string;
    source: AssetSource;
    originUrl?: string;
    image?: AssetRecord;
  },
  now: Date,
): void {
  repos.assets.insert({
    id: file.assetId,
    itemId: file.itemId,
    kind: "file",
    source: file.source,
    ...(file.originUrl && { originUrl: file.originUrl }),
    mime: mimeOfKind[file.kind],
    width: 0,
    height: 0,
    bytes: file.bytes,
    sha256: file.sha256,
    createdAt: now,
    fileKind: file.kind,
  });
  repos.items.setFile(file.itemId, file.assetId, now);
  if (file.image) {
    repos.assets.insert(file.image);
    repos.items.setImage(file.itemId, file.image.id, now);
  }
  deps.enqueue(processFileJob(file.itemId), repos.jobs);
}
