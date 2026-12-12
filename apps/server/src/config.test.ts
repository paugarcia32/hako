import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./config.js";

describe("loadConfig", () => {
  it("uses the defaults when nothing is set", () => {
    expect(loadConfig({})).toEqual({
      dataDir: resolve("/data"),
      dbPath: resolve("/data", "hako.db"),
      dbCacheMb: 256,
      port: 3000,
      logLevel: "info",
      env: "development",
      baseUrl: "http://localhost:3000",
      authSecret: undefined,
      jobConcurrency: 2,
      fetchAllowPrivate: false,
      maxFileBytes: 50 * 1024 * 1024,
      ocrLangs: ["eng", "spa"],
      ocrMaxPages: 50,
      signups: "closed",
      trustedProxies: [],
    });
  });

  it("reads HAKO_* variables", () => {
    const config = loadConfig({
      HAKO_DATA_DIR: "/srv/hako",
      HAKO_PORT: "8080",
      HAKO_LOG_LEVEL: "debug",
      HAKO_BASE_URL: "https://hako.example.com",
      HAKO_AUTH_SECRET: "x".repeat(32),
      HAKO_JOB_CONCURRENCY: "4",
      HAKO_FETCH_ALLOW_PRIVATE: "true",
      HAKO_MAX_FILE_MB: "2",
      HAKO_OCR_LANGS: "eng",
      HAKO_OCR_MAX_PAGES: "3",
      HAKO_DB_CACHE_MB: "128",
    });

    expect(config).toMatchObject({
      port: 8080,
      logLevel: "debug",
      dataDir: resolve("/srv/hako"),
      baseUrl: "https://hako.example.com",
      authSecret: "x".repeat(32),
      jobConcurrency: 4,
      fetchAllowPrivate: true,
      maxFileBytes: 2 * 1024 * 1024,
      ocrLangs: ["eng"],
      ocrMaxPages: 3,
      dbCacheMb: 128,
    });
  });

  it("defaults the base URL to localhost on the configured port", () => {
    expect(loadConfig({ HAKO_PORT: "8080" }).baseUrl).toBe("http://localhost:8080");
  });

  it("reads the sign-up mode and the trusted proxies", () => {
    const config = loadConfig({
      HAKO_SIGNUPS: "open",
      HAKO_TRUSTED_PROXIES: " 172.16.0.0/12, 10.0.0.5 ,fd00::/8",
    });

    expect(config.signups).toBe("open");
    expect(config.trustedProxies).toEqual(["172.16.0.0/12", "10.0.0.5", "fd00::/8"]);
  });

  it("reads the OpenID Connect provider", () => {
    const required = {
      HAKO_OIDC_ISSUER: "https://id.example.com",
      HAKO_OIDC_CLIENT_ID: "hako",
      HAKO_OIDC_CLIENT_SECRET: "secret",
    };

    expect(loadConfig(required).oidc).toEqual({
      issuer: "https://id.example.com",
      clientId: "hako",
      clientSecret: "secret",
      name: "single sign-on",
      signups: "closed",
    });
    expect(
      loadConfig({ ...required, HAKO_OIDC_NAME: "Pocket ID", HAKO_OIDC_SIGNUPS: "open" }).oidc,
    ).toMatchObject({ name: "Pocket ID", signups: "open" });
  });

  it("names the OpenID Connect variables that are missing", () => {
    expect(() => loadConfig({ HAKO_OIDC_ISSUER: "https://id.example.com" })).toThrow(
      /HAKO_OIDC_CLIENT_ID[\s\S]*HAKO_OIDC_CLIENT_SECRET/,
    );
  });

  it("fails fast on invalid values", () => {
    expect(() => loadConfig({ HAKO_PORT: "nope", HAKO_LOG_LEVEL: "loud" })).toThrow(ConfigError);
  });

  it.each([
    ["HAKO_BASE_URL", "not a url"],
    ["HAKO_BASE_URL", "ftp://hako.example.com"],
    ["HAKO_AUTH_SECRET", "too-short"],
    ["HAKO_JOB_CONCURRENCY", "0"],
    ["HAKO_FETCH_ALLOW_PRIVATE", "maybe"],
    ["HAKO_SIGNUPS", "invite-only"],
    ["HAKO_OIDC_ISSUER", "id.example.com"],
    ["HAKO_OIDC_SIGNUPS", "maybe"],
    ["HAKO_TRUSTED_PROXIES", "proxy.local"],
    ["HAKO_TRUSTED_PROXIES", "10.0.0.0/33"],
  ])("rejects an invalid %s", (key, value) => {
    expect(() => loadConfig({ [key]: value })).toThrow(ConfigError);
  });
});
