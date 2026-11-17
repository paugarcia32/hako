import type { Actor } from "@hako/core/auth";
import { UnauthorizedError } from "@hako/core/errors";
import type { Context } from "hono";
import type { AppEnv } from "../models/app-env.js";

export function currentActor(c: Context<AppEnv>): Actor {
  const { actor } = c.var;
  if (!actor) throw new UnauthorizedError("unauthenticated", "Sign in or send an API key");
  return actor;
}
