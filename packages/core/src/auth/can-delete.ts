import { hasLevel } from "./has-level.js";
import type { Actor } from "./models/actor.js";

export function canDelete(actor: Actor): boolean {
  if (actor.kind !== "apiKey") return true;
  return actor.canDelete && hasLevel(actor, "reorganize");
}
