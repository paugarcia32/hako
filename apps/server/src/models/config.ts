import type { OidcConfig } from "./oidc-config.js";

export const logLevels = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;
export type LogLevel = (typeof logLevels)[number];

export const runtimeEnvs = ["development", "production", "test"] as const;
export type RuntimeEnv = (typeof runtimeEnvs)[number];

// "closed": after the first account, people join through an admin or an invite.
export const signupModes = ["closed", "open"] as const;
export type SignupMode = (typeof signupModes)[number];

export type Config = {
  dataDir: string;
  dbPath: string;
  dbCacheMb: number;
  port: number;
  logLevel: LogLevel;
  env: RuntimeEnv;
  baseUrl: string;
  authSecret?: string | undefined;
  jobConcurrency: number;
  fetchAllowPrivate: boolean;
  maxFileBytes: number;
  ocrLangs: string[];
  ocrMaxPages: number;
  signups: SignupMode;
  oidc?: OidcConfig | undefined;
  // Proxies whose X-Forwarded-For names the client: addresses and CIDR ranges.
  trustedProxies: string[];
};
