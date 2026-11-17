import type { HealthResponse } from "@hako/schemas";
import { Hono } from "hono";
import type { AppEnv } from "../models/app-env.js";

export const health = new Hono<AppEnv>().get("/", (c) => {
  const body: HealthResponse = { status: "ok", version: c.var.container.version };
  return c.json(body);
});
