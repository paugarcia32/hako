import type { Actor } from "../auth/models/actor.js";

export const apiKeyRefPrefix = "apiKey:";
export const userRef = "user";
export const feedRefPrefix = "feed:";

export function apiKeyRef(id: string): string {
  return `${apiKeyRefPrefix}${id}`;
}

export function actorRef(actor: Actor): string {
  switch (actor.kind) {
    case "user":
      return userRef;
    case "apiKey":
      return apiKeyRef(actor.id);
    case "system":
      return "system";
    case "feed":
      return `${feedRefPrefix}${actor.id}`;
  }
}
