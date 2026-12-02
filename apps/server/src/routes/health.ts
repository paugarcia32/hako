import type { HealthResponse } from "@hako/schemas";
import { Hono } from "hono";
import type { AppEnv } from "../models/app-env.js";

export const health = new Hono<AppEnv>().get("/", (c) => {
  const { config, version } = c.var.container;
  const body: HealthResponse = {
    status: "ok",
    version,
    maxFileMb: config.maxFileBytes / (1024 * 1024),
  };
  return c.json(body);
});
