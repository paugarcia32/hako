import { APIError, createAuthMiddleware } from "better-auth/api";
import { requirePasswordForEmailChange } from "./require-password-for-email-change.js";

// The Better Auth endpoints the web and the SDK call. The others (the admin plugin's, account
// linking, list-sessions…) skip Hako's own rules, so HTTP can't reach them; Hako calls what it
// needs through `auth.api`, which carries no request.
export const httpAuthPaths: ReadonlySet<string> = new Set([
  "/ok",
  "/error",
  "/get-session",
  "/sign-up/email",
  "/sign-in/email",
  "/sign-out",
  "/change-password",
  "/change-email",
]);

export const beforeAuthEndpoint = createAuthMiddleware(async (ctx) => {
  if (ctx.request && !httpAuthPaths.has(ctx.path)) {
    throw new APIError("NOT_FOUND", { code: "NOT_FOUND", message: "Not found" });
  }
  await requirePasswordForEmailChange(ctx);
});
