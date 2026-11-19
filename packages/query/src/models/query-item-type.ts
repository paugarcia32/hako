import { z } from "zod";

export const QueryItemType = z.enum(["link", "article", "video"]);
export type QueryItemType = z.infer<typeof QueryItemType>;
