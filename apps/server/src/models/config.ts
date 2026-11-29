export const logLevels = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;
export type LogLevel = (typeof logLevels)[number];

export const runtimeEnvs = ["development", "production", "test"] as const;
export type RuntimeEnv = (typeof runtimeEnvs)[number];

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
};
