import { z } from "zod";

export const itemSorts = ["newest", "oldest", "title", "relevance"] as const;
export const ItemSort = z.enum(itemSorts);
export type ItemSort = z.infer<typeof ItemSort>;
