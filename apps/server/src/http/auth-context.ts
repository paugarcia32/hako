import { UnauthorizedError } from "@hako/core/errors";
import { adminRole, userRole } from "@hako/schemas";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { grantFrom } from "../auth/api-key-permissions.js";
import type { AppEnv } from "../models/app-env.js";
import type { Caller } from "../models/caller.js";
import type { Container } from "../models/container.js";

export const publicApiPaths = new Set(["/api/health", "/api/setup/status"]);
// An invite link opens before its holder has an account.
const publicInvitePrefix = "/api/invites/";

const bearerPattern = /^Bearer\s+(\S+)$/i;

async function callerFromApiKey(container: Container, key: string): Promise<Caller> {
  const result = await container.auth.api.verifyApiKey({ body: { key } });
  const grant = result.key ? grantFrom(result.key.permissions) : undefined;
  if (!result.valid || !result.key || !grant) {
    throw new UnauthorizedError("invalid_api_key", "The API key is invalid or revoked");
  }
  if (container.users.isBanned(result.key.referenceId)) {
    throw new UnauthorizedError("account_disabled", "The account of this API key is disabled");
  }
  return {
    userId: result.key.referenceId,
    actor: { kind: "apiKey", id: result.key.id, name: result.key.name ?? "", ...grant },
  };
}

async function callerFromSession(
  container: Container,
  headers: Headers,
): Promise<Caller | undefined> {
  const session = await container.auth.api.getSession({ headers });
  if (!session) return undefined;
  const role = session.user.role === adminRole ? adminRole : userRole;
  return { userId: session.user.id, actor: { kind: "user" }, role };
}

function bearerFrom(c: Context<AppEnv>): string | undefined {
  return c.req.header("Authorization")?.match(bearerPattern)?.[1];
}

function setCaller(c: Context<AppEnv>, caller: Caller) {
  c.set("actor", caller.actor);
  c.set("caller", caller);
  c.set("services", c.var.container.servicesFor(caller.userId));
  c.set("log", c.var.log.child({ userId: caller.userId }));
}

export const authContext = createMiddleware<AppEnv>(async (c, next) => {
  if (publicApiPaths.has(c.req.path) || c.req.path.startsWith(publicInvitePrefix)) return next();

  const bearer = bearerFrom(c);
  const caller = bearer
    ? await callerFromApiKey(c.var.container, bearer)
    : await callerFromSession(c.var.container, c.req.raw.headers);

  if (!caller) throw new UnauthorizedError("unauthenticated", "Sign in or send an API key");
  setCaller(c, caller);
  await next();
});

// Never the web session: an agent must not act as the user, nor a page use their cookie.
export const apiKeyContext = createMiddleware<AppEnv>(async (c, next) => {
  const bearer = bearerFrom(c);
  if (!bearer) throw new UnauthorizedError("unauthenticated", "Send an API key");
  setCaller(c, await callerFromApiKey(c.var.container, bearer));
  await next();
});
