import { editableFields, itemStatuses, titleSources } from "@hako/db";
import { z } from "zod";
import { fieldChangeSchema } from "../field-change-schema.js";

export const ItemUpdatedData = z.object({
  title: fieldChangeSchema(z.string()).optional(),
  titleSource: fieldChangeSchema(z.enum(titleSources)).optional(),
  description: fieldChangeSchema(z.string()).optional(),
  url: fieldChangeSchema(z.string()).optional(),
  editedFields: fieldChangeSchema(z.array(z.enum(editableFields))).optional(),
  status: fieldChangeSchema(z.enum(itemStatuses)).optional(),
  projectId: fieldChangeSchema(z.string()).optional(),
  tags: z
    .object({
      added: z.array(z.string()),
      removed: z.array(z.string()),
      created: z.array(z.string()).optional(),
    })
    .optional(),
});
export type ItemUpdatedData = z.infer<typeof ItemUpdatedData>;
