import { ValidationError } from "@hako/core/errors";
import type { Context } from "hono";
import type { z } from "zod";

export function parseQuery<T extends z.ZodType>(c: Context, schema: T): z.infer<T> {
  const parsed = schema.safeParse(c.req.query());
  if (!parsed.success) {
    throw new ValidationError("invalid_query", "Invalid query parameters", parsed.error.issues);
  }
  return parsed.data;
}
