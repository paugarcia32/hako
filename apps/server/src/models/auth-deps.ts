import type { SetupService } from "@hako/core/setup";
import type { SmartViewService } from "@hako/core/smart-views";
import type { Db } from "@hako/db";
import type { Logger } from "pino";
import type { Config } from "./config.js";

export type AuthDeps = {
  config: Pick<Config, "baseUrl" | "env">;
  db: Db;
  log: Logger;
  secret: string;
  setup: SetupService;
  smartViews: Pick<SmartViewService, "seedDefaults">;
};
