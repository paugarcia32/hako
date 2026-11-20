import type { JobRequest } from "@hako/jobs";

export const indexItemJobType = "index_item";

export function indexItemJob(itemId: string): JobRequest {
  return {
    type: indexItemJobType,
    payload: { itemId },
    dedupeKey: `${indexItemJobType}:${itemId}`,
    target: { kind: "item", id: itemId },
  };
}
