import type { Handler } from "hono";
import { clientIpHeader } from "../auth/create-auth.js";
import type { AppEnv } from "../models/app-env.js";
import { clientIp } from "./client-ip.js";

const loggedEvents = [
  { suffix: "/sign-in/email", ok: "login succeeded", failed: "login failed" },
  { suffix: "/sign-up/email", ok: "account created", failed: "sign-up rejected" },
  { suffix: "/sign-out", ok: "logged out", failed: "logout failed" },
  { suffix: "/change-password", ok: "password changed", failed: "password change failed" },
  { suffix: "/change-email", ok: "email changed", failed: "email change failed" },
];

export const authHandler: Handler<AppEnv> = async (c) => {
  // Rate limiting keys on this header, so it must come from the socket, never from the client.
  const headers = new Headers(c.req.raw.headers);
  headers.delete(clientIpHeader);
  const ip = clientIp(c);
  if (ip) headers.set(clientIpHeader, ip);

  const res = await c.var.container.auth.handler(new Request(c.req.raw, { headers }));

  const event = loggedEvents.find((e) => c.req.path.endsWith(e.suffix));
  if (event && c.req.method === "POST") {
    if (res.ok) c.var.log.info(event.ok);
    else c.var.log.info({ status: res.status }, event.failed);
  }
  return res;
};
