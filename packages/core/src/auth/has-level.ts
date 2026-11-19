import { type AccessLevel, accessLevels } from "@hako/schemas";
import type { Actor } from "./models/actor.js";

export function hasLevel(actor: Actor, required: AccessLevel): boolean {
  if (actor.kind !== "apiKey") return true;
  return accessLevels.indexOf(actor.level) >= accessLevels.indexOf(required);
}
