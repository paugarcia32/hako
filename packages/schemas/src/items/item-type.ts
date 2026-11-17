import { z } from "zod";

export const ItemType = z.enum(["link"]);
export type ItemType = z.infer<typeof ItemType>;
