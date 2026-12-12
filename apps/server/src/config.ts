import { isIP } from "node:net";
import { resolve } from "node:path";
import { defaultCacheMb } from "@hako/db";
import { z } from "zod";
import { type Config, logLevels, runtimeEnvs, signupModes } from "./models/config.js";
import type { OidcConfig } from "./models/oidc-config.js";

const ProxyList = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean),
  )
  .refine(
    (entries) =>
      entries.every((entry) => {
        const [address = "", prefix] = entry.split("/");
        const version = isIP(address);
        if (version === 0) return false;
        if (prefix === undefined) return true;
        const bits = Number(prefix);
        return Number.isInteger(bits) && bits >= 0 && bits <= (version === 4 ? 32 : 128);
      }),
    "Use IP addresses or CIDR ranges separated by commas, e.g. 172.16.0.0/12,10.0.0.1",
  );

const requiredOidcKeys = [
  "HAKO_OIDC_ISSUER",
  "HAKO_OIDC_CLIENT_ID",
  "HAKO_OIDC_CLIENT_SECRET",
] as const;

const EnvSchema = z.object({
  HAKO_DATA_DIR: z.string().min(1).default("/data"),
  HAKO_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HAKO_LOG_LEVEL: z.enum(logLevels).default("info"),
  HAKO_BASE_URL: z.url({ protocol: /^https?$/ }).optional(),
  HAKO_AUTH_SECRET: z.string().min(32).optional(),
  HAKO_JOB_CONCURRENCY: z.coerce.number().int().min(1).max(16).default(2),
  HAKO_FETCH_ALLOW_PRIVATE: z.stringbool().default(false),
  HAKO_MAX_FILE_MB: z.coerce.number().positive().max(500).default(50),
  HAKO_OCR_LANGS: z
    .string()
    .regex(/^[a-z]{3}(\+[a-z]{3})*$/, "Use Tesseract codes joined by +, e.g. eng+spa")
    .default("eng+spa"),
  HAKO_OCR_MAX_PAGES: z.coerce.number().int().min(0).max(500).default(50),
  HAKO_DB_CACHE_MB: z.coerce.number().int().min(16).max(16_384).default(defaultCacheMb),
  HAKO_SIGNUPS: z.enum(signupModes).default("closed"),
  HAKO_OIDC_ISSUER: z.url({ protocol: /^https?$/ }).optional(),
  HAKO_OIDC_CLIENT_ID: z.string().min(1).optional(),
  HAKO_OIDC_CLIENT_SECRET: z.string().min(1).optional(),
  HAKO_OIDC_NAME: z.string().trim().min(1).max(40).default("single sign-on"),
  HAKO_OIDC_SIGNUPS: z.enum(signupModes).default("closed"),
  HAKO_TRUSTED_PROXIES: ProxyList.default([]),
  NODE_ENV: z.enum(runtimeEnvs).default("development"),
});

export class ConfigError extends Error {
  constructor(readonly issues: string[]) {
    super(`Invalid configuration:\n  ${issues.join("\n  ")}`);
    this.name = "ConfigError";
  }
}

function oidcFrom(env: z.infer<typeof EnvSchema>): OidcConfig | undefined {
  const missing = requiredOidcKeys.filter((key) => !env[key]);
  if (missing.length === requiredOidcKeys.length) return undefined;
  const {
    HAKO_OIDC_ISSUER: issuer,
    HAKO_OIDC_CLIENT_ID: clientId,
    HAKO_OIDC_CLIENT_SECRET: clientSecret,
  } = env;
  if (!issuer || !clientId || !clientSecret) {
    throw new ConfigError(
      missing.map((key) => `${key}: Required when another HAKO_OIDC_* variable is set`),
    );
  }
  return {
    issuer,
    clientId,
    clientSecret,
    name: env.HAKO_OIDC_NAME,
    signups: env.HAKO_OIDC_SIGNUPS,
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    throw new ConfigError(
      parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    );
  }

  const dataDir = resolve(parsed.data.HAKO_DATA_DIR);
  return {
    dataDir,
    dbPath: resolve(dataDir, "hako.db"),
    dbCacheMb: parsed.data.HAKO_DB_CACHE_MB,
    port: parsed.data.HAKO_PORT,
    logLevel: parsed.data.HAKO_LOG_LEVEL,
    env: parsed.data.NODE_ENV,
    baseUrl: parsed.data.HAKO_BASE_URL ?? `http://localhost:${parsed.data.HAKO_PORT}`,
    authSecret: parsed.data.HAKO_AUTH_SECRET,
    jobConcurrency: parsed.data.HAKO_JOB_CONCURRENCY,
    fetchAllowPrivate: parsed.data.HAKO_FETCH_ALLOW_PRIVATE,
    maxFileBytes: Math.round(parsed.data.HAKO_MAX_FILE_MB * 1024 * 1024),
    ocrLangs: parsed.data.HAKO_OCR_LANGS.split("+"),
    ocrMaxPages: parsed.data.HAKO_OCR_MAX_PAGES,
    signups: parsed.data.HAKO_SIGNUPS,
    oidc: oidcFrom(parsed.data),
    trustedProxies: parsed.data.HAKO_TRUSTED_PROXIES,
  };
}
