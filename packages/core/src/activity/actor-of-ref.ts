import type { Repositories } from "@hako/db";
import type { Actor } from "../auth/models/actor.js";
import { apiKeyIdOf, deletedKeyName, feedRefPrefix } from "./actor-ref.js";

// Rebuilds the actor that started background work, so what the work creates is theirs.
// Permissions were checked when the work started: an API key comes back with `add` only.
export function actorOfRef(repos: Repositories, ref: string): Actor {
  const keyId = apiKeyIdOf(ref);
  if (keyId) {
    const [key] = repos.apiKeys.findByIds([keyId]);
    return {
      kind: "apiKey",
      id: keyId,
      name: key?.name || deletedKeyName,
      level: "add",
      canDelete: false,
    };
  }
  if (ref.startsWith(feedRefPrefix)) return { kind: "feed", id: ref.slice(feedRefPrefix.length) };
  return ref === "system" ? { kind: "system" } : { kind: "user" };
}
