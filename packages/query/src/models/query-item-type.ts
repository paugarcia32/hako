import { z } from "zod";

export const QueryItemType = z.enum(["link", "article"]);
export type QueryItemType = z.infer<typeof QueryItemType>;
