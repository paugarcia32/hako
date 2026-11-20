import { z } from "zod";

// `skipped`: kept as a link only; the item is not fetched again unless asked.
// `limited`: the site only gave a generic page; `fetchError` holds the reason.
export const fetchStatuses = ["pending", "ok", "failed", "skipped", "limited"] as const;
export const FetchStatus = z.enum(fetchStatuses);
export type FetchStatus = z.infer<typeof FetchStatus>;
