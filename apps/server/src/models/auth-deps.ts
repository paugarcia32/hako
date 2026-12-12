import type { SetupService } from "@hako/core/setup";
import type { Db } from "@hako/db";
import type { Logger } from "pino";
import type { Config } from "./config.js";

export type AuthDeps = {
  config: Pick<Config, "baseUrl" | "env" | "oidc" | "signups">;
  db: Db;
  log: Logger;
  secret: string;
  setup: SetupService;
  // Runs once the user's row exists, outside the sign-up's own writes.
  onUserCreated(userId: string): void;
};
