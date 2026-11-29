import type { Actor } from "@hako/core/auth";
import type { HttpBindings } from "@hono/node-server";
import type { Hono } from "hono";
import type { RequestIdVariables } from "hono/request-id";
import type { Logger } from "pino";
import type { Caller } from "./caller.js";
import type { Container } from "./container.js";
import type { LibraryServices } from "./library-services.js";

export type AppEnv = {
  Bindings: Partial<HttpBindings>;
  Variables: RequestIdVariables & {
    log: Logger;
    container: Container;
    actor: Actor | undefined;
    caller: Caller | undefined;
    // The caller's own library, once auth has resolved who is calling.
    services: LibraryServices | undefined;
  };
};

export type HakoApp = Hono<AppEnv>;
