import type { AssetRecord } from "@hako/db";
import { AppError } from "@hako/errors";
import { hostOf } from "@hako/extractors";
import type { JobHandler } from "@hako/jobs";
import { StoreItemImagePayload } from "@hako/schemas";
import { writeImageAsset } from "./image-asset.js";
import type { ImageDeps } from "./models/image-deps.js";

// Internal and quiet: an image that can't be stored never fails the item, it just has none.
export function createStoreItemImageHandler(deps: ImageDeps): JobHandler<StoreItemImagePayload> {
  const { store } = deps;

  return {
    payload: StoreItemImagePayload,
    visibility: "internal",

    async run({ itemId, candidates }, { log }) {
      for (const url of candidates) {
        const item = store.items.findById(itemId);
        if (!item || item.editedFields.includes("image")) return;
        if (item.image?.originUrl === url) return;
        let asset: AssetRecord;
        try {
          const image = await deps.fetchImage(url);
          asset = await writeImageAsset(deps, image.bytes, {
            itemId,
            source: "fetched",
            originUrl: url,
          });
        } catch (err) {
          if (!(err instanceof AppError)) throw err;
          log.debug({ itemId, host: hostOf(url), code: err.code }, "image candidate skipped");
          continue;
        }
        const stored = store.transaction((repos) => {
          const current = repos.items.findById(itemId);
          if (!current || current.editedFields.includes("image")) return false;
          repos.assets.insert(asset);
          repos.items.setImage(itemId, asset.id, deps.now());
          return true;
        });
        if (stored) log.debug({ itemId, assetId: asset.id }, "item image stored");
        return;
      }
      log.debug({ itemId, tried: candidates.length }, "no usable image for the item");
    },
  };
}
