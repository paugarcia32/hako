import { createTestDb } from "@hako/db/testing";
import type { FetchApi, FetchFeed, FetchImage, FetchJson, FetchPage } from "@hako/extractors";
import { onTestFinished } from "vitest";
import { createApp } from "../app.js";
import { createContainer } from "../container.js";
import { createLogger } from "../logger.js";
import type { Config } from "../models/config.js";
import {
  LogLine,
  type TestContainer,
  type TestContainerOptions,
} from "../models/test-container.js";
import { testBaseUrl } from "./auth-helpers.js";

const noNetwork: FetchPage = async (url) => {
  throw new Error(`Tests do not use the network (tried to fetch ${url})`);
};

const noJsonNetwork: FetchJson = async (url) => {
  throw new Error(`Tests do not use the network (tried to fetch ${url})`);
};

const noApiNetwork: FetchApi = async (input) => {
  throw new Error(`Tests do not use the network (tried to fetch ${String(input)})`);
};

const noFeedNetwork: FetchFeed = async (url) => {
  throw new Error(`Tests do not use the network (tried to fetch ${url})`);
};

const noImageNetwork: FetchImage = async (url) => {
  throw new Error(`Tests do not use the network (tried to fetch ${url})`);
};

export function createTestContainer(options: TestContainerOptions = {}): TestContainer {
  const { db, path } = createTestDb();
  const config: Config = {
    dataDir: path.replace(/[\\/]hako\.db$/, ""),
    dbPath: path,
    dbCacheMb: 64,
    port: 0,
    logLevel: options.captureLogs ? "trace" : "silent",
    env: "test",
    baseUrl: testBaseUrl,
    authSecret: "test-secret-that-is-long-enough-for-better-auth",
    jobConcurrency: 1,
    fetchAllowPrivate: false,
    maxFileBytes: 50 * 1024 * 1024,
    ocrLangs: ["eng"],
    ocrMaxPages: 5,
    signups: options.signups ?? "closed",
    oidc: options.oidc,
    trustedProxies: options.trustedProxies ?? [],
  };

  const logs: LogLine[] = [];
  const destination = { write: (line: string) => logs.push(LogLine.parse(JSON.parse(line))) };
  const log = createLogger(config, destination);

  const container = createContainer({
    config,
    log,
    db,
    fetchPage: options.fetchPage ?? noNetwork,
    fetchJson: options.fetchJson ?? noJsonNetwork,
    fetchApi: options.fetchApi ?? noApiNetwork,
    fetchFeed: options.fetchFeed ?? noFeedNetwork,
    fetchImage: options.fetchImage ?? noImageNetwork,
  });
  onTestFinished(() => container.close());

  return { container, logs, app: createApp(container) };
}
