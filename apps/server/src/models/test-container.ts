import type { FetchFeed, FetchJson, FetchPage } from "@hako/extractors";
import { z } from "zod";
import type { HakoApp } from "./app-env.js";
import type { Container } from "./container.js";

export const LogLine = z.looseObject({ level: z.number(), msg: z.string() });
export type LogLine = z.infer<typeof LogLine>;

export type TestContainerOptions = {
  captureLogs?: boolean;
  fetchPage?: FetchPage;
  fetchJson?: FetchJson;
  fetchFeed?: FetchFeed;
};

export type TestContainer = {
  container: Container;
  logs: LogLine[];
  app: HakoApp;
};
