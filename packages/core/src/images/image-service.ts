import { assertLevel } from "../auth/assert-level.js";
import { notFound } from "../errors.js";
import { requireLiveItem } from "../items/revise-item.js";
import { quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { changeItemImage } from "./change-item-image.js";
import { writeImageAsset } from "./image-asset.js";
import type { ImageDeps } from "./models/image-deps.js";
import type { ImageService } from "./models/image-service.js";

export function createImageService(deps: ImageDeps): ImageService {
  const { store } = deps;

  return {
    async setImage(actor, itemId, input) {
      assertLevel(actor, "reorganize");
      requireLiveItem(store, itemId);
      const bytes = input.kind === "url" ? (await deps.fetchImage(input.url)).bytes : input.bytes;
      const asset = await writeImageAsset(
        deps,
        bytes,
        {
          itemId,
          source: "user",
          ...(input.kind === "url" && { originUrl: input.url }),
        },
        deps.maxUploadBytes,
      );
      return withOperation(deps, actor, "Changed the image", (op) => {
        const item = requireLiveItem(op.repos, itemId);
        op.repos.assets.insert(asset);
        changeItemImage(op, item, asset.id);
        op.setLabel(`Changed the image of ${quote(item.title)}`);
        return requireLiveItem(op.repos, itemId);
      });
    },

    removeImage(actor, itemId) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Removed the image", (op) => {
        const item = requireLiveItem(op.repos, itemId);
        if (!item.image) return item;
        changeItemImage(op, item, undefined);
        op.setLabel(`Removed the image of ${quote(item.title)}`);
        return requireLiveItem(op.repos, itemId);
      });
    },

    async read(assetId, size) {
      // Files are named by id alone: the row says whose library the image is in.
      if (!store.assets.find(assetId)) throw notFound("image", assetId);
      const file = await deps.assets.read(assetId, size);
      if (!file) throw notFound("image", assetId);
      return file;
    },
  };
}
