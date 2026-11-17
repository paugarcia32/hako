import { assertLevel } from "@hako/core/auth";
import type { AccessLevel } from "@hako/schemas";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../models/app-env.js";
import { currentActor } from "./current-actor.js";

export function requireLevel(level: AccessLevel) {
  return createMiddleware<AppEnv>(async (c, next) => {
    assertLevel(currentActor(c), level);
    await next();
  });
}
