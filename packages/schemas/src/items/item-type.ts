import { z } from "zod";

export const ItemType = z.enum(["link", "article", "video", "post", "file"]);
export type ItemType = z.infer<typeof ItemType>;
