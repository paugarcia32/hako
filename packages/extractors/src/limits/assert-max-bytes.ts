import { ValidationError } from "@hako/errors";

// Uploads: checked once the bytes are in memory. The limit is public so the UI can say it.
export function assertMaxBytes(bytes: number, maxBytes: number, code = "file_too_large"): void {
  if (bytes > maxBytes) {
    throw new ValidationError(
      code,
      "The file is larger than the limit",
      { maxBytes, bytes },
      { publicFields: ["maxBytes", "bytes"] },
    );
  }
}
