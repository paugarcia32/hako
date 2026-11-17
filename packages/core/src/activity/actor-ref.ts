import type { Actor } from "../auth/models/actor.js";

export function actorRef(actor: Actor): string {
  return actor.kind === "user" ? "user" : `apiKey:${actor.id}`;
}
