import type { FetchApi, FetchFeed, FetchImage, FetchJson, FetchPage } from "@hako/extractors";
import { z } from "zod";
import type { HakoApp } from "./app-env.js";
import type { SignupMode } from "./config.js";
import type { Container } from "./container.js";
import type { OidcConfig } from "./oidc-config.js";

export const LogLine = z.looseObject({ level: z.number(), msg: z.string() });
export type LogLine = z.infer<typeof LogLine>;

export type TestContainerOptions = {
  captureLogs?: boolean;
  fetchPage?: FetchPage;
  fetchJson?: FetchJson;
  fetchApi?: FetchApi;
  fetchFeed?: FetchFeed;
  fetchImage?: FetchImage;
  signups?: SignupMode;
  oidc?: OidcConfig;
  trustedProxies?: string[];
};

export type TestContainer = {
  container: Container;
  logs: LogLine[];
  app: HakoApp;
};
