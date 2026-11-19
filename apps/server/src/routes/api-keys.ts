import { type ApiKeyListResponse, CreateApiKeyInput, UpdateApiKeyInput } from "@hako/schemas";
import { Hono } from "hono";
import { parseJson } from "../http/parse-json.js";
import { requireSession } from "../http/require-session.js";
import type { AppEnv } from "../models/app-env.js";

export const apiKeys = new Hono<AppEnv>()
  .use(requireSession)
  .get("/", async (c) => {
    const body: ApiKeyListResponse = {
      apiKeys: await c.var.container.apiKeys.list(c.req.raw.headers),
    };
    return c.json(body);
  })
  .post("/", async (c) => {
    const input = await parseJson(c, CreateApiKeyInput);
    const created = await c.var.container.apiKeys.create(c.req.raw.headers, input);
    c.var.log.info({ apiKeyId: created.id, accessLevel: created.level }, "api key created");
    return c.json(created, 201);
  })
  .patch("/:id", async (c) => {
    const id = c.req.param("id");
    const input = await parseJson(c, UpdateApiKeyInput);
    const updated = await c.var.container.apiKeys.update(c.req.raw.headers, id, input);
    c.var.log.info({ apiKeyId: id, canDelete: updated.canDelete }, "api key updated");
    return c.json(updated);
  })
  .delete("/:id", async (c) => {
    const id = c.req.param("id");
    await c.var.container.apiKeys.revoke(c.req.raw.headers, id);
    c.var.log.info({ apiKeyId: id }, "api key revoked");
    return c.body(null, 204);
  });
