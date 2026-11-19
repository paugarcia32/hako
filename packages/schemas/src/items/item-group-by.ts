import { z } from "zod";

export const itemGroupBys = ["none", "project", "status", "type"] as const;
export const ItemGroupBy = z.enum(itemGroupBys);
export type ItemGroupBy = z.infer<typeof ItemGroupBy>;
