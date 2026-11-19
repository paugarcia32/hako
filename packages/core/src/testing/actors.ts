import type { AccessLevel } from "@hako/schemas";
import type { Actor } from "../auth/models/actor.js";

export const user: Actor = { kind: "user" };

export function keyActor(level: AccessLevel, canDelete = false): Actor {
  return { kind: "apiKey", id: `key-${level}`, name: `${level} key`, level, canDelete };
}
