import type { JobRequest } from "@hako/jobs";

export const purgeTrashJobType = "purge_trash";
export const purgeTrashIntervalMs = 24 * 60 * 60 * 1000;

export function purgeTrashJob(runAt?: Date): JobRequest {
  return {
    type: purgeTrashJobType,
    payload: {},
    dedupeKey: purgeTrashJobType,
    ...(runAt && { runAt }),
  };
}
