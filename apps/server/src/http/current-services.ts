import { UnauthorizedError } from "@hako/core/errors";
import type { Context } from "hono";
import type { AppEnv } from "../models/app-env.js";
import type { LibraryServices } from "../models/library-services.js";

export function currentServices(c: Context<AppEnv>): LibraryServices {
  const { services } = c.var;
  if (!services) throw new UnauthorizedError("unauthenticated", "Sign in or send an API key");
  return services;
}
