import { z } from "zod";

export const QueryItemType = z.enum(["link", "article", "video", "post", "file"]);
export type QueryItemType = z.infer<typeof QueryItemType>;
