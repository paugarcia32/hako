import type { FetchedFile } from "@hako/extractors";
import { sniffFileKind } from "@hako/extractors";
import { isImageKind } from "@hako/schemas";
import { ConflictError } from "../errors.js";
import { writeImageAsset } from "../images/image-asset.js";
import { attachFile, sha256Of } from "./file-asset.js";
import { filenameFromUrl } from "./file-kinds.js";
import type { FileDeps } from "./models/file-deps.js";

// A saved URL that turns out to be a file (a PDF, an image, text): the item becomes that file and
// keeps the URL as its source. Returns false when the bytes are not a kind Hako reads. A file
// already in Hako is not saved twice: the link fails with `file_exists`, naming that item.
export async function convertLinkToFile(
  deps: FileDeps,
  itemId: string,
  savedUrl: string,
  served: FetchedFile,
): Promise<boolean> {
  const kind = sniffFileKind(served.bytes, filenameFromUrl(served.url));
  if (!kind) return false;
  const sha256 = sha256Of(served.bytes);
  assertNewFile(deps.store.items.findFileBySha256(sha256)?.id);

  const fileAssetId = deps.newId();
  const image = isImageKind(kind)
    ? await writeImageAsset(
        deps,
        served.bytes,
        { itemId, source: "fetched", originUrl: savedUrl },
        deps.maxFileBytes,
      )
    : undefined;
  await deps.assets.writeFile(fileAssetId, served.bytes);

  return deps.store.transaction((repos) => {
    if (!repos.items.findById(itemId)) return false;
    assertNewFile(repos.items.findFileBySha256(sha256)?.id);
    repos.items.setFetchStatus(itemId, "pending");
    attachFile(
      repos,
      deps,
      {
        itemId,
        assetId: fileAssetId,
        kind,
        bytes: served.bytes.byteLength,
        sha256,
        source: "fetched",
        originUrl: savedUrl,
        ...(image && { image }),
      },
      deps.now(),
    );
    return true;
  });
}

function assertNewFile(existingId: string | undefined): void {
  if (existingId === undefined) return;
  throw new ConflictError(
    "file_exists",
    "This file is already in Hako",
    { id: existingId },
    { publicFields: ["id"] },
  );
}
