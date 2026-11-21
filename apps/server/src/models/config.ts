export const logLevels = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;
export type LogLevel = (typeof logLevels)[number];

export const runtimeEnvs = ["development", "production", "test"] as const;
export type RuntimeEnv = (typeof runtimeEnvs)[number];

export type Config = {
  dataDir: string;
  dbPath: string;
  port: number;
  logLevel: LogLevel;
  env: RuntimeEnv;
  baseUrl: string;
  authSecret?: string | undefined;
  jobConcurrency: number;
  fetchAllowPrivate: boolean;
  // Uploads (files and images) over this are refused.
  maxFileBytes: number;
  // Languages for OCR, as Tesseract codes (`eng`, `spa`).
  ocrLangs: string[];
  // Scanned pages read per file; the rest keep only their text layer.
  ocrMaxPages: number;
};
