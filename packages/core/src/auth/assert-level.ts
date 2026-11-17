import type { AccessLevel } from "@hako/schemas";
import { ForbiddenError } from "../errors.js";
import { hasLevel } from "./has-level.js";
import type { Actor } from "./models/actor.js";

export function assertLevel(actor: Actor, required: AccessLevel): void {
  if (!hasLevel(actor, required)) {
    throw new ForbiddenError("insufficient_level", `This action needs the "${required}" level`, {
      required,
    });
  }
}
