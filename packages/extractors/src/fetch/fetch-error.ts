import { ExternalError } from "@hako/errors";

const retryableCodes = new Set([
  "fetch_timeout",
  "fetch_network",
  "fetch_dns",
  "fetch_http_5xx",
  "fetch_rate_limited",
]);

const publicFields = ["httpStatus", "host", "timeoutMs"] as const;

export function hostOf(url: string | URL): string | undefined {
  try {
    return new URL(url).hostname || undefined;
  } catch {
    // Not a URL (the input was rejected before parsing): there is no host to report.
    return undefined;
  }
}

export function fetchError(
  code: string,
  message: string,
  details?: Record<string, string | number | undefined>,
  cause?: unknown,
): ExternalError {
  const defined = Object.fromEntries(
    Object.entries(details ?? {}).filter(([, value]) => value !== undefined),
  );
  return new ExternalError(code, message, defined, {
    retryable: retryableCodes.has(code),
    publicFields,
    ...(cause !== undefined && { cause }),
  });
}
