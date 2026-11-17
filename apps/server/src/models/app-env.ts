import type { Actor } from "@hako/core/auth";
import type { HttpBindings } from "@hono/node-server";
import type { Hono } from "hono";
import type { RequestIdVariables } from "hono/request-id";
import type { Logger } from "pino";
import type { Container } from "./container.js";

export type AppEnv = {
  // Absent under `app.request()` in tests, where there is no Node socket.
  Bindings: Partial<HttpBindings>;
  Variables: RequestIdVariables & {
    log: Logger;
    container: Container;
    actor: Actor | undefined;
  };
};

export type HakoApp = Hono<AppEnv>;
