import { credentialProvider } from "@hako/db";
import {
  oidcProviderId,
  type SessionListResponse,
  type SignInMethodsResponse,
} from "@hako/schemas";
import { Hono } from "hono";
import { requireSession } from "../http/require-session.js";
import type { AppEnv } from "../models/app-env.js";

export const account = new Hono<AppEnv>()
  .use(requireSession)
  .get("/sessions", async (c) => {
    const body: SessionListResponse = {
      sessions: await c.var.container.sessions.list(c.req.raw.headers),
    };
    return c.json(body);
  })
  .get("/sign-in-methods", async (c) => {
    const accounts = await c.var.container.auth.api.listUserAccounts({
      headers: c.req.raw.headers,
    });
    const body: SignInMethodsResponse = {
      password: accounts.some(({ providerId }) => providerId === credentialProvider),
      oidc: accounts.some(({ providerId }) => providerId === oidcProviderId),
    };
    return c.json(body);
  })
  .post("/sessions/revoke-others", async (c) => {
    const count = await c.var.container.sessions.revokeOthers(c.req.raw.headers);
    c.var.log.info({ count }, "other sessions revoked");
    return c.body(null, 204);
  })
  .delete("/sessions/:id", async (c) => {
    const id = c.req.param("id");
    await c.var.container.sessions.revoke(c.req.raw.headers, id);
    c.var.log.info({ sessionId: id }, "session revoked");
    return c.body(null, 204);
  });
