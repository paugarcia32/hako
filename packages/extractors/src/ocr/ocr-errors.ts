import { ExternalError } from "@hako/errors";

export function ocrTimeout(timeoutMs: number): ExternalError {
  return new ExternalError(
    "ocr_timeout",
    "Reading the text took too long",
    { timeoutMs },
    {
      retryable: false,
    },
  );
}
