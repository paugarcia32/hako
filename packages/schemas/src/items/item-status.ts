import { z } from "zod";

export const itemStatuses = ["inbox", "read", "archived"] as const;

export const ItemStatus = z.enum(itemStatuses);
export type ItemStatus = z.infer<typeof ItemStatus>;
