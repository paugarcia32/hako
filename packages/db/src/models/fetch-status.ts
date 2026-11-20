// `skipped`: the user chose to keep the item as a link; it is not fetched again by itself.
// `limited`: the fetch worked but the site only gave a generic page; `fetch_error` says why.
export const fetchStatuses = ["pending", "ok", "failed", "skipped", "limited"] as const;
export type FetchStatus = (typeof fetchStatuses)[number];
