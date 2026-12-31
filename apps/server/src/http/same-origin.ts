import { ForbiddenError } from "@hako/core/errors";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../models/app-env.js";

// Only browsers send Origin: another site's page must not drive this endpoint.
export const sameOrigin = createMiddleware<AppEnv>(async (c, next) => {
  const origin = c.req.header("Origin");
  if (origin && origin !== new URL(c.var.container.config.baseUrl).origin) {
    throw new ForbiddenError("origin_not_allowed", "Requests from other sites are not allowed");
  }
  await next();
});
