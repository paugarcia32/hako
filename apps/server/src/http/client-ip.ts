import type { Context } from "hono";
import type { AppEnv } from "../models/app-env.js";

export function clientIp(c: Context<AppEnv>): string | undefined {
  return c.env?.incoming?.socket.remoteAddress;
}
