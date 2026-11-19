import { ForbiddenError } from "../errors.js";
import { assertLevel } from "./assert-level.js";
import { canDelete } from "./can-delete.js";
import type { Actor } from "./models/actor.js";

export function assertCanDelete(actor: Actor): void {
  assertLevel(actor, "reorganize");
  if (!canDelete(actor)) {
    throw new ForbiddenError("delete_not_allowed", "This API key is not allowed to delete items");
  }
}
