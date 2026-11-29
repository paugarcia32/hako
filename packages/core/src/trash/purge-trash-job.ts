import type { JobRequest } from "@hako/jobs";

export const purgeTrashJobType = "purge_trash";
export const purgeTrashIntervalMs = 24 * 60 * 60 * 1000;

// One per library, since each user keeps their own retention.
export function purgeTrashJob(userId: string, runAt?: Date): JobRequest {
  return {
    type: purgeTrashJobType,
    payload: {},
    dedupeKey: `${purgeTrashJobType}:${userId}`,
    ...(runAt && { runAt }),
  };
}
