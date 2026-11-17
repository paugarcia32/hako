import type { Hono } from "hono";
import type { RequestIdVariables } from "hono/request-id";
import type { Logger } from "pino";
import type { Container } from "./container.js";

export type AppEnv = {
  Variables: RequestIdVariables & {
    log: Logger;
    container: Container;
  };
};

export type HakoApp = Hono<AppEnv>;
