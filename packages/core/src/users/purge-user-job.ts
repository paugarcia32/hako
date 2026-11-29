import type { JobRequest } from "@hako/jobs";

export const purgeUserJobType = "purge_user";

export function purgeUserJob(userId: string): JobRequest {
  return { type: purgeUserJobType, payload: {}, dedupeKey: `${purgeUserJobType}:${userId}` };
}
