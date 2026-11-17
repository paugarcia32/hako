import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { ConfigError, loadConfig } from "./config.js";
import { createContainer } from "./container.js";
import { createLogger } from "./logger.js";
import type { Config } from "./models/config.js";
import type { Container } from "./models/container.js";

let config: Config;
try {
  config = loadConfig();
} catch (err) {
  // No logger exists yet, so stderr is the only way to report it.
  if (err instanceof ConfigError) process.stderr.write(`${err.message}\n`);
  else throw err;
  process.exit(1);
}

const log = createLogger(config);

process.on("unhandledRejection", (reason) => {
  log.fatal({ err: reason }, "unhandled rejection");
  process.exit(1);
});
process.on("uncaughtException", (err) => {
  log.fatal({ err }, "uncaught exception");
  process.exit(1);
});

let container: Container;
try {
  container = createContainer({ config, log });
} catch (err) {
  log.fatal({ err, dbPath: config.dbPath }, "could not open the database");
  process.exit(1);
}

const webDir =
  config.env === "production"
    ? fileURLToPath(new URL("../../web/dist", import.meta.url))
    : undefined;
const app = createApp(container, { webDir });

const server = serve({ fetch: app.fetch, port: config.port }, (info) => {
  container.start();
  log.info({ port: info.port, version: container.version, env: config.env }, "server started");
});

function shutdown(signal: NodeJS.Signals) {
  log.info({ signal }, "shutting down");
  server.close(() => {
    container.close().then(
      () => process.exit(0),
      (err: unknown) => {
        log.fatal({ err }, "shutdown failed");
        process.exit(1);
      },
    );
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
