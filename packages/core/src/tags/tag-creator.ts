import type { TagStatus } from "@hako/db";
import type { Actor } from "../auth/models/actor.js";

export function newTagStatus(actor: Actor): TagStatus {
  return actor.kind === "apiKey" ? "suggested" : "confirmed";
}
