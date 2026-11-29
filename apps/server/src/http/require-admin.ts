import { ForbiddenError, UnauthorizedError } from "@hako/core/errors";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../models/app-env.js";

// Admins act through their own session: an API key never administers the instance.
export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  const { actor, caller } = c.var;
  if (!actor || !caller) throw new UnauthorizedError("unauthenticated", "Sign in first");
  if (actor.kind !== "user" || caller.role !== "admin") {
    throw new ForbiddenError("admin_only", "Only an admin can do this");
  }
  await next();
});
