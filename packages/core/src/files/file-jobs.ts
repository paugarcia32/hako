import { processFileJobType } from "@hako/db";
import type { JobRequest } from "@hako/jobs";

export { processFileJobType };
export const ocrFileJobType = "ocr_file";

export function processFileJob(itemId: string): JobRequest {
  return {
    type: processFileJobType,
    payload: { itemId },
    dedupeKey: `${processFileJobType}:${itemId}`,
    target: { kind: "item", id: itemId },
  };
}

export function ocrFileJob(itemId: string): JobRequest {
  return {
    type: ocrFileJobType,
    payload: { itemId },
    dedupeKey: `${ocrFileJobType}:${itemId}`,
    target: { kind: "item", id: itemId },
  };
}
