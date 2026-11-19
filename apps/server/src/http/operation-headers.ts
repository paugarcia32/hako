import { trackOperations } from "@hako/core/operations";
import { operationIdHeader, operationLabelHeader } from "@hako/schemas";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../models/app-env.js";

// Every mutating route answers with the operation it created, without changing its body.
export const operationHeaders = createMiddleware<AppEnv>(async (c, next) => {
  const { result, operations } = trackOperations(() => next());
  await result;
  const last = operations.at(-1);
  if (!last) return;
  c.res.headers.set(operationIdHeader, last.id);
  c.res.headers.set(operationLabelHeader, encodeURIComponent(last.label));
});
