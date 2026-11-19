import { z } from "zod";
import { fieldChangeSchema } from "../field-change-schema.js";

export const ProjectChangesData = z.object({
  name: fieldChangeSchema(z.string()).optional(),
  description: fieldChangeSchema(z.string()).optional(),
  color: fieldChangeSchema(z.string()).optional(),
  icon: fieldChangeSchema(z.string()).optional(),
});
export type ProjectChangesData = z.infer<typeof ProjectChangesData>;
