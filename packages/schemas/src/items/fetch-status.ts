import { z } from "zod";

// `skipped`: kept as a link only; the item is not fetched again unless asked.
export const fetchStatuses = ["pending", "ok", "failed", "skipped"] as const;
export const FetchStatus = z.enum(fetchStatuses);
export type FetchStatus = z.infer<typeof FetchStatus>;
