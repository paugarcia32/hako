import type { ItemService } from "@hako/core/items";
import type { ProjectService } from "@hako/core/projects";
import type { SetupService } from "@hako/core/setup";
import type { TagService } from "@hako/core/tags";
import type { Db } from "@hako/db";
import type { Logger } from "pino";
import type { ApiKeyManager } from "./api-key-manager.js";
import type { Auth } from "./auth.js";
import type { Config } from "./config.js";

export type Container = {
  config: Config;
  log: Logger;
  db: Db;
  auth: Auth;
  apiKeys: ApiKeyManager;
  services: {
    setup: SetupService;
    items: ItemService;
    projects: ProjectService;
    tags: TagService;
  };
  version: string;
  close(): void;
};

export type ContainerDeps = {
  config: Config;
  log: Logger;
  db?: Db;
};
