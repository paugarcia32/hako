import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./config.js";

describe("loadConfig", () => {
  it("uses the defaults when nothing is set", () => {
    expect(loadConfig({})).toEqual({
      dataDir: resolve("/data"),
      dbPath: resolve("/data", "hako.db"),
      port: 3000,
      logLevel: "info",
      env: "development",
    });
  });

  it("reads HAKO_* variables", () => {
    const config = loadConfig({
      HAKO_DATA_DIR: "/srv/hako",
      HAKO_PORT: "8080",
      HAKO_LOG_LEVEL: "debug",
    });

    expect(config).toMatchObject({ port: 8080, logLevel: "debug", dataDir: resolve("/srv/hako") });
  });

  it("fails fast on invalid values", () => {
    expect(() => loadConfig({ HAKO_PORT: "nope", HAKO_LOG_LEVEL: "loud" })).toThrow(ConfigError);
  });
});
