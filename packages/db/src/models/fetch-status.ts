// `skipped`: the user chose to keep the item as a link; it is not fetched again by itself.
export const fetchStatuses = ["pending", "ok", "failed", "skipped"] as const;
export type FetchStatus = (typeof fetchStatuses)[number];
