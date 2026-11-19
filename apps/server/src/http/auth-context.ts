import type { Actor } from "@hako/core/auth";
import { UnauthorizedError } from "@hako/core/errors";
import { createMiddleware } from "hono/factory";
import { grantFrom } from "../auth/api-key-permissions.js";
import type { AppEnv } from "../models/app-env.js";
import type { Container } from "../models/container.js";

export const publicApiPaths = new Set(["/api/health", "/api/setup/status"]);

const bearerPattern = /^Bearer\s+(\S+)$/i;

async function actorFromApiKey(container: Container, key: string): Promise<Actor> {
  const result = await container.auth.api.verifyApiKey({ body: { key } });
  const grant = result.key ? grantFrom(result.key.permissions) : undefined;
  if (!result.valid || !result.key || !grant) {
    throw new UnauthorizedError("invalid_api_key", "The API key is invalid or revoked");
  }
  return { kind: "apiKey", id: result.key.id, name: result.key.name ?? "", ...grant };
}

async function actorFromSession(
  container: Container,
  headers: Headers,
): Promise<Actor | undefined> {
  const session = await container.auth.api.getSession({ headers });
  return session ? { kind: "user" } : undefined;
}

export const authContext = createMiddleware<AppEnv>(async (c, next) => {
  if (publicApiPaths.has(c.req.path)) return next();

  const bearer = c.req.header("Authorization")?.match(bearerPattern)?.[1];
  const actor = bearer
    ? await actorFromApiKey(c.var.container, bearer)
    : await actorFromSession(c.var.container, c.req.raw.headers);

  if (!actor) throw new UnauthorizedError("unauthenticated", "Sign in or send an API key");
  c.set("actor", actor);
  await next();
});
