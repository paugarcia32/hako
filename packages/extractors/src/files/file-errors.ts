import { ExternalError, ValidationError } from "@hako/errors";

export function fileUnreadable(cause: unknown): ValidationError {
  return new ValidationError("file_unreadable", "This file could not be read", {}, { cause });
}

export function pdfTimeout(timeoutMs: number): ValidationError {
  return new ValidationError(
    "pdf_timeout",
    "Reading the PDF took too long",
    { timeoutMs },
    { publicFields: ["timeoutMs"] },
  );
}

export function pdfPageTimeout(page: number): ExternalError {
  return new ExternalError(
    "pdf_page_timeout",
    "Drawing the page took too long",
    { page },
    {
      retryable: false,
    },
  );
}
