export const fetchStatuses = ["pending", "ok", "failed"] as const;
export type FetchStatus = (typeof fetchStatuses)[number];
