import type { JobRequest } from "@hako/jobs";

export const fetchItemJobType = "fetch_item";

export function fetchItemJob(itemId: string): JobRequest {
  return {
    type: fetchItemJobType,
    payload: { itemId },
    dedupeKey: `${fetchItemJobType}:${itemId}`,
    target: { kind: "item", id: itemId },
  };
}
