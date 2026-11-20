import { storeItemImageJob } from "./image-jobs.js";
import type { ImageDeps } from "./models/image-deps.js";

export const imagesBackfilledKey = "images.backfilledAt";

// Once: items saved before Hako stored images get their fetched image downloaded. Marked done
// right away, so images that can't be stored aren't retried at every start.
export function enqueueImageBackfill({
  store,
  enqueue,
  now,
}: Pick<ImageDeps, "store" | "enqueue" | "now">): number {
  if (store.settings.get(imagesBackfilledKey) !== undefined) return 0;
  let enqueued = 0;
  for (const { id, imageUrl } of store.items.listImagesToStore()) {
    if (enqueue(storeItemImageJob(id, [imageUrl]))) enqueued++;
  }
  store.settings.set(imagesBackfilledKey, now().toISOString(), now());
  return enqueued;
}
