import { ExternalError } from "@hako/errors";

// One image or page took too long: it is skipped, the file is not failed.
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
