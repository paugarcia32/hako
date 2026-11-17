import { type DestinationStream, type Logger, pino } from "pino";
import type { Config } from "./models/config.js";

// Safety net only: code must never pass secrets to the logger in the first place.
export const redactPaths = [
  "password",
  "*.password",
  "passwordHash",
  "*.passwordHash",
  "token",
  "*.token",
  "apiKey",
  "*.apiKey",
  "secret",
  "*.secret",
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
  "headers.authorization",
  "headers.cookie",
];

export function createLogger(
  config: Pick<Config, "logLevel" | "env">,
  destination?: DestinationStream,
): Logger {
  const options = {
    level: config.logLevel,
    redact: { paths: redactPaths, censor: "[redacted]" },
    base: undefined,
  };

  if (destination) return pino(options, destination);
  if (config.env === "development") {
    return pino({ ...options, transport: { target: "pino-pretty" } });
  }
  return pino(options);
}
