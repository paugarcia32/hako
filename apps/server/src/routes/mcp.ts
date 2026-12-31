import { createMcpHandler } from "@modelcontextprotocol/server";
import { Hono } from "hono";
import { apiKeyContext } from "../http/auth-context.js";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { sameOrigin } from "../http/same-origin.js";
import { createMcpServer } from "../mcp/create-mcp-server.js";
import type { AppEnv } from "../models/app-env.js";

export const mcp = new Hono<AppEnv>().all("/", sameOrigin, apiKeyContext, (c) => {
  const { log, container } = c.var;
  const call = { actor: currentActor(c), services: currentServices(c), log };
  const handler = createMcpHandler(() => createMcpServer(call, container.version), {
    // No list of tools ever changes, so there is nothing to subscribe to.
    maxSubscriptions: 0,
    logger: log,
    onerror: (err) => log.warn({ err }, "MCP request failed"),
  });
  return handler.fetch(c.req.raw);
});
