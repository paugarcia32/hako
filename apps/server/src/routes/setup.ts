import type { SetupStatusResponse } from "@hako/schemas";
import { Hono } from "hono";
import type { AppEnv } from "../models/app-env.js";

export const setup = new Hono<AppEnv>().get("/status", (c) => {
  const body: SetupStatusResponse = { needsSetup: c.var.container.services.setup.needsSetup() };
  return c.json(body);
});
