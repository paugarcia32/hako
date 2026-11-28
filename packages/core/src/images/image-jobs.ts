import type { JobRequest } from "@hako/jobs";

export const storeItemImageJobType = "store_item_image";
export const sweepAssetsJobType = "sweep_assets";
export const sweepAssetsIntervalMs = 60 * 60 * 1000;

export function storeItemImageJob(itemId: string, candidates: string[]): JobRequest {
  return {
    type: storeItemImageJobType,
    payload: { itemId, candidates: candidates.slice(0, 10) },
    dedupeKey: `${storeItemImageJobType}:${itemId}`,
    target: { kind: "item", id: itemId },
  };
}

export function sweepAssetsJob(runAt?: Date): JobRequest {
  return {
    type: sweepAssetsJobType,
    payload: {},
    dedupeKey: sweepAssetsJobType,
    ...(runAt && { runAt }),
  };
}
