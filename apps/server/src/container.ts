import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createItemService } from "@hako/core/items";
import { createProjectService } from "@hako/core/projects";
import { createSetupService } from "@hako/core/setup";
import { createTagService } from "@hako/core/tags";
import { closeDb, createStore, createUsersRepository, openDb, runMigrations } from "@hako/db";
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
  const runtime = { store: createStore(db), now: () => new Date(), newId: () => randomUUID() };

  return {
    config,
    log,
    db,
    auth,
    apiKeys: createApiKeyManager(auth),
    services: {
      setup,
      items: createItemService(runtime),
      projects: createProjectService(runtime),
      tags: createTagService(runtime),
    },
    version,
    close() {
      if (db.$client.open) closeDb(db);
    },
  };
}
