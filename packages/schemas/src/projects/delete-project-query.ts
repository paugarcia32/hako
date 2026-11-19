import { z } from "zod";
import { ProjectDeleteMode } from "./project-delete-mode.js";

export const DeleteProjectQuery = z.object({ items: ProjectDeleteMode.default("keep") });
export type DeleteProjectQuery = z.infer<typeof DeleteProjectQuery>;
