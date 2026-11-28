export const fetchStatuses = ["pending", "ok", "failed", "skipped", "limited"] as const;
export type FetchStatus = (typeof fetchStatuses)[number];
