import { ForbiddenError } from "../errors.js";
import type { Actor } from "./models/actor.js";

export function assertUser(actor: Actor): void {
  if (actor.kind !== "user") {
    throw new ForbiddenError("session_required", "Only the signed-in user can do this");
  }
}
