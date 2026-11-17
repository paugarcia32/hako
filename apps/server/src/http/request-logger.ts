import { createMiddleware } from "hono/factory";
import type { Logger } from "pino";
import type { AppEnv } from "../models/app-env.js";

export function requestLogger(root: Logger) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const start = performance.now();
    const log = root.child({ requestId: c.var.requestId });
    c.set("log", log);

    await next();

    const status = c.res.status;
    const fields = {
      method: c.req.method,
      path: c.req.path,
      status,
      durationMs: Math.round(performance.now() - start),
      // TODO(auth): replace with the real actor kind once auth exists.
      actor: "anonymous",
    };
    if (status >= 500) log.error(fields, "request completed");
    else log.info(fields, "request completed");
  });
}
