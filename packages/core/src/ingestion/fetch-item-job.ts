import { fetchItemJobType } from "@hako/db";
import type { JobRequest } from "@hako/jobs";

export { fetchItemJobType };

export function fetchItemJob(itemId: string): JobRequest {
  return {
    type: fetchItemJobType,
    payload: { itemId },
    dedupeKey: `${fetchItemJobType}:${itemId}`,
    target: { kind: "item", id: itemId },
  };
}
