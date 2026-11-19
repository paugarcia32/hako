import { z } from "zod";
import { ItemGroup } from "./item-group.js";

export const ItemGroupCount = ItemGroup.extend({ count: z.number().int() });
export type ItemGroupCount = z.infer<typeof ItemGroupCount>;
