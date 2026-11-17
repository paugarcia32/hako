import { hasLevel } from "@hako/core/auth";
import { ForbiddenError, UnauthorizedError } from "@hako/core/errors";
import type { AccessLevel } from "@hako/schemas";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../models/app-env.js";

export function requireLevel(level: AccessLevel) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const { actor } = c.var;
    if (!actor) throw new UnauthorizedError("unauthenticated", "Sign in or send an API key");
    if (!hasLevel(actor, level)) {
      throw new ForbiddenError("insufficient_level", `This action needs the "${level}" level`, {
        required: level,
      });
    }
    await next();
  });
}
