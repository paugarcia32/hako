import type { MeResponse } from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import type { AppEnv } from "../models/app-env.js";

export const me = new Hono<AppEnv>().get("/", (c) => {
  const actor = currentActor(c);
  const body: MeResponse =
    actor.kind === "user"
      ? { kind: "user" }
      : { kind: "apiKey", name: actor.name, level: actor.level };
  return c.json(body);
});
