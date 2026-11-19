import type { MeResponse } from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import type { AppEnv } from "../models/app-env.js";

export const me = new Hono<AppEnv>().get("/", (c) => {
  const actor = currentActor(c);
  const body: MeResponse =
    actor.kind === "apiKey"
      ? { kind: "apiKey", name: actor.name, level: actor.level }
      : { kind: "user" };
  return c.json(body);
});
