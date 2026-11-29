import {
  type AdminUserListResponse,
  type CreatedInvite,
  CreateInviteInput,
  CreateUserInput,
  type InviteListResponse,
  ResetUserPasswordInput,
  UpdateUserInput,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentCaller } from "../http/current-caller.js";
import { parseJson } from "../http/parse-json.js";
import { requireAdmin } from "../http/require-admin.js";
import type { AppEnv } from "../models/app-env.js";
import { toAdminUser } from "../presenters/admin-user.js";
import { toInvite } from "../presenters/invite.js";

export const admin = new Hono<AppEnv>()
  .use(requireAdmin)
  .get("/users", (c) => {
    const body: AdminUserListResponse = {
      users: c.var.container.users.list().map(toAdminUser),
    };
    return c.json(body);
  })
  .post("/users", async (c) => {
    const input = await parseJson(c, CreateUserInput);
    const created = await c.var.container.users.create(input);
    c.var.log.info({ createdUserId: created.id, role: created.role }, "user created");
    return c.json(toAdminUser(c.var.container.users.details(created.id)), 201);
  })
  .patch("/users/:id", async (c) => {
    const id = c.req.param("id");
    const { role, banned } = await parseJson(c, UpdateUserInput);
    const { users } = c.var.container;
    if (role !== undefined) users.setRole(id, role);
    if (banned !== undefined) users.setBanned(id, banned);
    c.var.log.info({ targetUserId: id, role, banned }, "user updated");
    return c.json(toAdminUser(users.details(id)));
  })
  .post("/users/:id/password", async (c) => {
    const id = c.req.param("id");
    const { password } = await parseJson(c, ResetUserPasswordInput);
    await c.var.container.users.resetPassword(id, password);
    c.var.log.info({ targetUserId: id }, "user password reset");
    return c.body(null, 204);
  })
  .delete("/users/:id", (c) => {
    const id = c.req.param("id");
    c.var.container.users.delete(id);
    c.var.log.info({ targetUserId: id }, "user deleted");
    return c.body(null, 202);
  })
  .get("/invites", (c) => {
    const body: InviteListResponse = { invites: c.var.container.invites.list().map(toInvite) };
    return c.json(body);
  })
  .post("/invites", async (c) => {
    const { role } = await parseJson(c, CreateInviteInput);
    const caller = currentCaller(c);
    const { invite, token } = c.var.container.invites.create(caller.userId, role);
    c.var.log.info({ inviteId: invite.id, role }, "invite created");
    const body: CreatedInvite = { invite: toInvite(invite), token };
    return c.json(body, 201);
  })
  .delete("/invites/:id", (c) => {
    const id = c.req.param("id");
    c.var.container.invites.revoke(id);
    c.var.log.info({ inviteId: id }, "invite revoked");
    return c.body(null, 204);
  });
