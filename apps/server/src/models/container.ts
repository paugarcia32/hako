import type { ItemService } from "@hako/core/items";
import type { ProjectService } from "@hako/core/projects";
import type { SetupService } from "@hako/core/setup";
import type { SmartViewService } from "@hako/core/smart-views";
import type { TagService } from "@hako/core/tags";
import type { Db } from "@hako/db";
import type { FetchPage } from "@hako/extractors";
import type { JobRunner } from "@hako/jobs";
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
  jobs: JobRunner;
  services: {
    setup: SetupService;
    items: ItemService;
    projects: ProjectService;
    tags: TagService;
    smartViews: SmartViewService;
  };
  version: string;
  // Recovers interrupted jobs and starts the job runner.
  start(): void;
  close(): Promise<void>;
};

export type ContainerDeps = {
  config: Config;
  log: Logger;
  db?: Db;
  fetchPage?: FetchPage;
};
