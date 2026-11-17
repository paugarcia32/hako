import { readFileSync } from "node:fs";
import { createSetupService } from "@hako/core/setup";
import { closeDb, createUsersRepository, openDb, runMigrations } from "@hako/db";
import { createApiKeyManager } from "./auth/api-key-manager.js";
import { resolveAuthSecret } from "./auth/auth-secret.js";
import { createAuth } from "./auth/create-auth.js";
import type { Container, ContainerDeps } from "./models/container.js";
import { PackageJson } from "./models/package-json.js";

const { version } = PackageJson.parse(
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")),
);

export function createContainer(deps: ContainerDeps): Container {
  const { config, log } = deps;

  const db = deps.db ?? openDb(config.dbPath);
  runMigrations(db);
  log.debug({ dbPath: config.dbPath }, "database ready");

  const setup = createSetupService({ users: createUsersRepository(db) });
  const auth = createAuth({ config, db, log, secret: resolveAuthSecret(config), setup });

  return {
    config,
    log,
    db,
    auth,
    apiKeys: createApiKeyManager(auth),
    services: { setup },
    version,
    close() {
      if (db.$client.open) closeDb(db);
    },
  };
}
