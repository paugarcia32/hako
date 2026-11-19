import type { ProjectWithCount } from "@hako/db";
import type { CreateProjectInput, ProjectDeleteMode, UpdateProjectInput } from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";
import type { ProjectDeleteOutcome } from "./project-delete-outcome.js";
import type { ProjectDetails } from "./project-details.js";

export type ProjectService = {
  list(): ProjectWithCount[];
  get(id: string): ProjectDetails;
  create(actor: Actor, input: CreateProjectInput): ProjectWithCount;
  update(actor: Actor, id: string, input: UpdateProjectInput): ProjectWithCount;
  reorder(actor: Actor, ids: string[]): ProjectWithCount[];
  delete(actor: Actor, id: string, mode: ProjectDeleteMode): ProjectDeleteOutcome;
};
