import { ForbiddenError, UnauthorizedError } from "@hako/core/errors";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../models/app-env.js";

export const requireSession = createMiddleware<AppEnv>(async (c, next) => {
  const { actor } = c.var;
  if (!actor) throw new UnauthorizedError("unauthenticated", "Sign in first");
  if (actor.kind !== "user") {
    throw new ForbiddenError("session_required", "Only the signed-in user can do this");
  }
  await next();
});
