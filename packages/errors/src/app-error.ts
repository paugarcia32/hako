import type { AppErrorOptions } from "./models/app-error-options.js";

export class AppError extends Error {
  readonly retryable: boolean;

  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
    options?: AppErrorOptions,
  ) {
    super(message, options);
    this.name = new.target.name;
    this.retryable = options?.retryable ?? false;
  }
}

export class ValidationError extends AppError {}
export class UnauthorizedError extends AppError {}
export class ForbiddenError extends AppError {}
export class NotFoundError extends AppError {}
export class ConflictError extends AppError {}

// A dependency failing is often temporary, so retrying is the default.
export class ExternalError extends AppError {
  constructor(code: string, message: string, details?: unknown, options?: AppErrorOptions) {
    super(code, message, details, { ...options, retryable: options?.retryable ?? true });
  }
}
