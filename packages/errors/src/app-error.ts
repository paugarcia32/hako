import type { AppErrorOptions } from "./models/app-error-options.js";
import type { PublicDetails } from "./models/public-details.js";

export class AppError extends Error {
  readonly retryable: boolean;
  readonly publicFields: readonly string[];

  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
    options?: AppErrorOptions,
  ) {
    super(message, options);
    this.name = new.target.name;
    this.retryable = options?.retryable ?? false;
    this.publicFields = options?.publicFields ?? [];
  }

  publicDetails(): PublicDetails | undefined {
    const { details } = this;
    if (typeof details !== "object" || details === null) return undefined;
    const picked: PublicDetails = {};
    for (const [key, value] of Object.entries(details)) {
      const isPrimitive =
        typeof value === "string" || typeof value === "number" || typeof value === "boolean";
      if (isPrimitive && this.publicFields.includes(key)) picked[key] = value;
    }
    return Object.keys(picked).length > 0 ? picked : undefined;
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
