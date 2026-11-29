import { AcceptInviteInput, type InviteCheckResponse } from "@hako/schemas";
import { Hono } from "hono";
import { parseJson } from "../http/parse-json.js";
import type { AppEnv } from "../models/app-env.js";

// Public: the token in the path is the credential.
export const invites = new Hono<AppEnv>()
  .get("/:token", (c) => {
    const invite = c.var.container.invites.check(c.req.param("token"));
    const body: InviteCheckResponse = { status: invite.status, role: invite.role };
    return c.json(body);
  })
  .post("/:token/accept", async (c) => {
    const input = await parseJson(c, AcceptInviteInput);
    const created = await c.var.container.invites.accept(c.req.param("token"), input);
    c.var.log.info({ createdUserId: created.id, role: created.role }, "invite accepted");
    return c.json({ email: created.email }, 201);
  });
