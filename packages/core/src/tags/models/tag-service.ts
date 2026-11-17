import type { TagWithCount } from "@hako/db";
import type { UpdateTagInput } from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";

export type TagService = {
  list(): TagWithCount[];
  update(actor: Actor, id: string, input: UpdateTagInput): TagWithCount;
  delete(actor: Actor, id: string): void;
};
