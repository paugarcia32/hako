import { UnauthorizedError } from "@hako/core/errors";
import type { Context } from "hono";
import type { AppEnv } from "../models/app-env.js";
import type { Caller } from "../models/caller.js";

export function currentCaller(c: Context<AppEnv>): Caller {
  const { caller } = c.var;
  if (!caller) throw new UnauthorizedError("unauthenticated", "Sign in or send an API key");
  return caller;
}
