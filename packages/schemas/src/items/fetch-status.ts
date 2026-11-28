import { z } from "zod";

export const fetchStatuses = ["pending", "ok", "failed", "skipped", "limited"] as const;
export const FetchStatus = z.enum(fetchStatuses);
export type FetchStatus = z.infer<typeof FetchStatus>;
