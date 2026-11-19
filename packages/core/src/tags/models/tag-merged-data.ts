import { z } from "zod";
import { fieldChangeSchema } from "../../undo/field-change-schema.js";
import { DeletedTagData } from "./deleted-tag-data.js";

export const TagMergedData = z.object({
  sources: z.array(DeletedTagData.extend({ id: z.string() })),
  gainedItemIds: z.array(z.string()),
  description: fieldChangeSchema(z.string()).optional(),
});
export type TagMergedData = z.infer<typeof TagMergedData>;
