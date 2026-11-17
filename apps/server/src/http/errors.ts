import {
  AppError,
  ConflictError,
  ExternalError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@hako/core/errors";
import type { Context, ErrorHandler, NotFoundHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { AppEnv } from "../models/app-env.js";
import type { ErrorBody } from "../models/error-body.js";

export function statusFor(err: AppError): ContentfulStatusCode {
  if (err instanceof ValidationError) return 400;
  if (err instanceof UnauthorizedError) return 401;
  if (err instanceof ForbiddenError) return 403;
  if (err instanceof NotFoundError) return 404;
  if (err instanceof ConflictError) return 409;
  if (err instanceof ExternalError) return 502;
  return 400;
}

function errorBody(c: Context<AppEnv>, code: string, message: string, details?: unknown) {
  const body: ErrorBody = { error: { code, message, requestId: c.var.requestId } };
  if (details !== undefined) body.error.details = details;
  return body;
}

export const onError: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof AppError) {
    const status = statusFor(err);
    const fields = { code: err.code, status, details: err.details };
    // Expected errors are logged without a stack; a failing dependency (5xx) deserves a warning.
    if (status >= 500) c.var.log.warn(fields, "request failed");
    else c.var.log.info(fields, "request rejected");
    return c.json(errorBody(c, err.code, err.message, err.details), status);
  }

  c.var.log.error({ err }, "unhandled error");
  return c.json(errorBody(c, "internal_error", "Something went wrong"), 500);
};

export const onNotFound: NotFoundHandler<AppEnv> = (c) =>
  c.json(errorBody(c, "route_not_found", `No route for ${c.req.method} ${c.req.path}`), 404);
