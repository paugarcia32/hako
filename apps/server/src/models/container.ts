import type { Db } from "@hako/db";
import type { Logger } from "pino";
import type { Config } from "./config.js";

export type Container = {
  config: Config;
  log: Logger;
  db: Db;
  version: string;
  close(): void;
};

export type ContainerDeps = {
  config: Config;
  log: Logger;
  db?: Db;
};
