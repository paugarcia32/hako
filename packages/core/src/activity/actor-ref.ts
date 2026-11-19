import type { Actor } from "../auth/models/actor.js";

export const apiKeyRefPrefix = "apiKey:";

export function apiKeyRef(id: string): string {
  return `${apiKeyRefPrefix}${id}`;
}

export function actorRef(actor: Actor): string {
  return actor.kind === "user" ? "user" : apiKeyRef(actor.id);
}
