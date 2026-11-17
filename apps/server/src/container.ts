import { readFileSync } from "node:fs";
import { closeDb, openDb, runMigrations } from "@hako/db";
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

  return {
    config,
    log,
    db,
    version,
    close() {
      if (db.$client.open) closeDb(db);
    },
  };
}
