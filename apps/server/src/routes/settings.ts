import { UpdateAppSettings } from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { requireLevel } from "../http/require-level.js";
import { requireSession } from "../http/require-session.js";
import type { AppEnv } from "../models/app-env.js";
import { toAppSettings, toSettingsUpdate } from "../presenters/app-settings.js";

export const settings = new Hono<AppEnv>()
  .get("/", requireLevel("read"), (c) =>
    c.json(toAppSettings(c.var.container.services.settings.get())),
  )
  .patch("/", requireSession, async (c) => {
    const input = await parseJson(c, UpdateAppSettings);
    const values = c.var.container.services.settings.update(
      currentActor(c),
      toSettingsUpdate(input),
    );
    return c.json(toAppSettings(values));
  });
