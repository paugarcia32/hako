import { ExternalError } from "@hako/errors";

const retryableCodes = new Set([
  "fetch_timeout",
  "fetch_network",
  "fetch_http_5xx",
  "fetch_rate_limited",
]);

export function fetchError(
  code: string,
  message: string,
  details?: Record<string, string | number>,
  cause?: unknown,
): ExternalError {
  return new ExternalError(code, message, details, {
    retryable: retryableCodes.has(code),
    ...(cause !== undefined && { cause }),
  });
}
