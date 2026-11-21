import { ValidationError } from "@hako/core/errors";
import type { MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { AppEnv } from "../models/app-env.js";

// Room for the multipart envelope around the file.
const envelopeBytes = 64 * 1024;

// The limit comes from config (`HAKO_MAX_FILE_MB`), so the middleware is built per request.
export const uploadLimit: MiddlewareHandler<AppEnv> = (c, next) => {
  const maxBytes = c.var.container.config.maxFileBytes;
  return bodyLimit({
    maxSize: maxBytes + envelopeBytes,
    onError: () => {
      throw new ValidationError("file_too_large", "The file is larger than the limit", {
        maxBytes,
      });
    },
  })(c, next);
};
