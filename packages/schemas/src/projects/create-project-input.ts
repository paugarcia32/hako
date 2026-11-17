import { z } from "zod";
import { Description } from "../common/description.js";
import { ProjectName } from "./project-name.js";

export const CreateProjectInput = z.object({
  name: ProjectName,
  description: Description.optional(),
});
export type CreateProjectInput = z.infer<typeof CreateProjectInput>;
