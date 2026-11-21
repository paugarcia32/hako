import { ChangeEmailInput } from "@hako/schemas";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";

const CurrentPassword = ChangeEmailInput.pick({ currentPassword: true });

function invalidPassword() {
  return new APIError("BAD_REQUEST", { code: "INVALID_PASSWORD", message: "Invalid password" });
}

// Better Auth changes an unverified email without asking for the password; Hako always asks.
export const requirePasswordForEmailChange = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/change-email") return;
  const body = CurrentPassword.safeParse(ctx.body);
  if (!body.success) throw invalidPassword();

  const session = await getSessionFromCtx(ctx);
  if (!session) {
    throw new APIError("UNAUTHORIZED", { code: "UNAUTHORIZED", message: "Unauthorized" });
  }
  const account = await ctx.context.internalAdapter.findCredentialAccount(session.user.id);
  if (!account?.password) throw invalidPassword();
  const valid = await ctx.context.password.verify({
    hash: account.password,
    password: body.data.currentPassword,
  });
  if (!valid) throw invalidPassword();
});
