import type { JobHandler } from "@hako/jobs";
import { SweepAssetsPayload } from "@hako/schemas";
import { undoWindowMs } from "../undo/undo-service.js";
import { sweepAssetsIntervalMs, sweepAssetsJob } from "./image-jobs.js";
import type { ImageDeps } from "./models/image-deps.js";

// Removes images nothing uses any more, once Undo can no longer bring them back, and folders
// left without a row (purged items, crashed writes).
export function createSweepAssetsHandler(deps: ImageDeps): JobHandler<SweepAssetsPayload> {
  const { store, assets } = deps;

  return {
    payload: SweepAssetsPayload,
    visibility: "internal",

    async run(_payload, { log }) {
      const cutoff = new Date(deps.now().getTime() - undoWindowMs);
      let removed = 0;
      for (const asset of store.assets.listReleasedBefore(cutoff)) {
        await assets.remove(asset.id);
        store.assets.delete(asset.id);
        removed++;
      }
      const known = new Set(store.assets.listIds());
      for (const folder of await assets.list()) {
        if (known.has(folder.name) || folder.modifiedAt >= cutoff) continue;
        await assets.remove(folder.name);
        removed++;
      }
      if (removed > 0) log.info({ removed }, "unused images removed");
    },

    next() {
      return sweepAssetsJob(new Date(deps.now().getTime() + sweepAssetsIntervalMs));
    },
  };
}
