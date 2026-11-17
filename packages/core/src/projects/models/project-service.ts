import type { ProjectWithCount } from "@hako/db";
import type { CreateProjectInput, UpdateProjectInput } from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";

export type ProjectService = {
  list(): ProjectWithCount[];
  create(actor: Actor, input: CreateProjectInput): ProjectWithCount;
  update(actor: Actor, id: string, input: UpdateProjectInput): ProjectWithCount;
  delete(actor: Actor, id: string): void;
};
