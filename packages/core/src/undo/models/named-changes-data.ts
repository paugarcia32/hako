import { z } from "zod";
import { fieldChangeSchema } from "../field-change-schema.js";

export const NamedChangesData = z.object({
  name: fieldChangeSchema(z.string()).optional(),
  description: fieldChangeSchema(z.string()).optional(),
});
export type NamedChangesData = z.infer<typeof NamedChangesData>;
