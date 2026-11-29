import type { SetupService } from "@hako/core/setup";
import type { InviteService, UserAdminService } from "@hako/core/users";
import type { Db } from "@hako/db";
import type { FetchApi, FetchFeed, FetchImage, FetchJson, FetchPage } from "@hako/extractors";
import type { JobRunner } from "@hako/jobs";
import type { Logger } from "pino";
import type { ApiKeyManager } from "./api-key-manager.js";
import type { Auth } from "./auth.js";
import type { Config } from "./config.js";
import type { LibraryServices } from "./library-services.js";
import type { SessionManager } from "./session-manager.js";

export type Container = {
  config: Config;
  log: Logger;
  db: Db;
  auth: Auth;
  apiKeys: ApiKeyManager;
  sessions: SessionManager;
  jobs: JobRunner;
  setup: SetupService;
  users: UserAdminService;
  invites: InviteService;
  servicesFor(userId: string): LibraryServices;
  version: string;
  start(): void;
  close(): Promise<void>;
};

export type ContainerDeps = {
  config: Config;
  log: Logger;
  db?: Db;
  fetchPage?: FetchPage;
  fetchJson?: FetchJson;
  fetchApi?: FetchApi;
  fetchFeed?: FetchFeed;
  fetchImage?: FetchImage;
};
