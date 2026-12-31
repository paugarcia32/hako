import { existsSync, readFileSync } from "node:fs";
import { relative } from "node:path";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { requestId } from "hono/request-id";
import { authContext } from "./http/auth-context.js";
import { authHandler } from "./http/auth-handler.js";
import { onError, onNotFound } from "./http/errors.js";
import { operationHeaders } from "./http/operation-headers.js";
import { requestLogger } from "./http/request-logger.js";
import type { AppEnv, HakoApp } from "./models/app-env.js";
import type { AppOptions } from "./models/app-options.js";
import type { Container } from "./models/container.js";
import { account } from "./routes/account.js";
import { admin } from "./routes/admin.js";
import { agents } from "./routes/agents.js";
import { apiKeys } from "./routes/api-keys.js";
import { assets } from "./routes/assets.js";
import { exports } from "./routes/exports.js";
import { feedEntries } from "./routes/feed-entries.js";
import { feeds } from "./routes/feeds.js";
import { files } from "./routes/files.js";
import { health } from "./routes/health.js";
import { imports } from "./routes/imports.js";
import { invites } from "./routes/invites.js";
import { items } from "./routes/items.js";
import { jobs } from "./routes/jobs.js";
import { mcp } from "./routes/mcp.js";
import { me } from "./routes/me.js";
import { operations } from "./routes/operations.js";
import { projects } from "./routes/projects.js";
import { settings } from "./routes/settings.js";
import { setup } from "./routes/setup.js";
import { smartViews } from "./routes/smart-views.js";
import { tags } from "./routes/tags.js";
import { trash } from "./routes/trash.js";

export function createApp(container: Container, options: AppOptions = {}): HakoApp {
  const app = new Hono<AppEnv>();

  app.use(requestId());
  app.use(requestLogger(container.log));
  app.use(async (c, next) => {
    c.set("container", container);
    await next();
  });

  app.on(["GET", "POST"], "/api/auth/*", authHandler);
  app.use("/api/*", authContext);
  app.use("/api/*", operationHeaders);

  app.route("/api/health", health);
  app.route("/api/setup", setup);
  app.route("/api/me", me);
  app.route("/api/account", account);
  app.route("/api/api-keys", apiKeys);
  app.route("/api/items", items);
  app.route("/api/files", files);
  app.route("/api/assets", assets);
  app.route("/api/projects", projects);
  app.route("/api/tags", tags);
  app.route("/api/smart-views", smartViews);
  app.route("/api/trash", trash);
  app.route("/api/agents", agents);
  app.route("/api/operations", operations);
  app.route("/api/settings", settings);
  app.route("/api/feeds", feeds);
  app.route("/api/feed-entries", feedEntries);
  app.route("/api/jobs", jobs);
  app.route("/api/imports", imports);
  app.route("/api/exports", exports);
  app.route("/api/admin", admin);
  app.route("/api/invites", invites);
  app.route("/mcp", mcp);

  app.onError(onError);
  app.notFound(onNotFound);

  if (options.webDir) mountWeb(app, options.webDir);

  return app;
}

// MCP clients look for OAuth under /.well-known: the web's HTML there would confuse them.
const serverPaths = ["/api", "/mcp", "/.well-known"];

function isServerPath(path: string) {
  return serverPaths.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function mountWeb(app: HakoApp, webDir: string) {
  const indexPath = `${webDir}/index.html`;
  if (!existsSync(indexPath)) throw new Error(`Web build not found at ${indexPath}`);
  const indexHtml = readFileSync(indexPath, "utf8");

  // serveStatic resolves `root` against the working directory, not as an absolute path.
  const root = relative(process.cwd(), webDir) || ".";
  app.use("*", async (c, next) => {
    if (isServerPath(c.req.path)) return next();
    return serveStatic({ root })(c, next);
  });
  app.get("*", async (c, next) => {
    if (isServerPath(c.req.path)) return next();
    return c.html(indexHtml);
  });
}
