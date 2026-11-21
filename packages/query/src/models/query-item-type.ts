import { z } from "zod";

export const QueryItemType = z.enum(["link", "article", "video", "file"]);
export type QueryItemType = z.infer<typeof QueryItemType>;
