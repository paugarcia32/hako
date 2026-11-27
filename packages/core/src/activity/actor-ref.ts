import { apiKeyRefPrefix, feedRefPrefix, systemRef, userRef } from "@hako/db";
import type { Actor } from "../auth/models/actor.js";

export const deletedKeyName = "deleted key";

export function apiKeyRef(id: string): string {
  return `${apiKeyRefPrefix}${id}`;
}

export function apiKeyIdOf(ref: string): string | undefined {
  return ref.startsWith(apiKeyRefPrefix) ? ref.slice(apiKeyRefPrefix.length) : undefined;
}

export function actorRef(actor: Actor): string {
  switch (actor.kind) {
    case "user":
      return userRef;
    case "apiKey":
      return apiKeyRef(actor.id);
    case "system":
      return systemRef;
    case "feed":
      return `${feedRefPrefix}${actor.id}`;
  }
}
