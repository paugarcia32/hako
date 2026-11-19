import { assertCanDelete } from "@hako/core/auth";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../models/app-env.js";
import { currentActor } from "./current-actor.js";

export function requireDelete() {
  return createMiddleware<AppEnv>(async (c, next) => {
    assertCanDelete(currentActor(c));
    await next();
  });
}
