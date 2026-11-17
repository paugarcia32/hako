import { ValidationError } from "@hako/core/errors";
import type { Context } from "hono";
import type { z } from "zod";

export async function parseJson<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
  const body: unknown = await c.req.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("invalid_input", "Invalid input", parsed.error.issues);
  }
  return parsed.data;
}
