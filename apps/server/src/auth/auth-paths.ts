import { APIError, createAuthMiddleware } from "better-auth/api";
import { requireCurrentPassword } from "./require-current-password.js";

// The Better Auth endpoints the web, the mobile app and the SDK call. The others (the admin plugin's,
// unlink-account, list-sessions…) skip Hako's own rules, so HTTP can't reach them; Hako calls what it
// needs through `auth.api`, which carries no request.
export const httpAuthPaths: ReadonlySet<string> = new Set([
  "/ok",
  "/error",
  "/get-session",
  "/sign-up/email",
  "/sign-in/email",
  "/sign-in/social",
  "/callback/:id",
  "/link-social",
  "/sign-out",
  "/change-password",
  "/change-email",
  "/expo-authorization-proxy",
]);

export const beforeAuthEndpoint = createAuthMiddleware(async (ctx) => {
  if (ctx.request && !httpAuthPaths.has(ctx.path)) {
    throw new APIError("NOT_FOUND", { code: "NOT_FOUND", message: "Not found" });
  }
  // Only the redirect binds the ID token to a sign-in: a leaked one must not open a session.
  if (ctx.request && ctx.body?.idToken) {
    throw new APIError("BAD_REQUEST", {
      code: "ID_TOKEN_NOT_SUPPORTED",
      message: "Sign in through the provider's page",
    });
  }
  await requireCurrentPassword(ctx);
});
