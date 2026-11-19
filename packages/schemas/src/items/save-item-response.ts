import { z } from "zod";
import { ItemSummary } from "./item-summary.js";

export const SaveItemResponse = ItemSummary.extend({ restoredFromTrash: z.boolean().optional() });
export type SaveItemResponse = z.infer<typeof SaveItemResponse>;
