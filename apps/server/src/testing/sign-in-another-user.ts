import { authSchema } from "@hako/db";
import type { TestCredentials } from "../models/test-auth.js";
import type { TestContainer } from "../models/test-container.js";
import { signInOwner } from "./auth-helpers.js";

// Sign-up closes after the first account, so the rows a sign-up would write go in directly.
export async function signInAnotherUser(
  { container, app }: TestContainer,
  credentials: TestCredentials,
) {
  const { password } = await container.auth.$context;
  const userId = `user-${credentials.email}`;
  const now = new Date();
  container.db
    .insert(authSchema.user)
    .values({ id: userId, name: credentials.email, email: credentials.email })
    .run();
  container.db
    .insert(authSchema.account)
    .values({
      id: `account-${userId}`,
      accountId: userId,
      providerId: "credential",
      userId,
      password: await password.hash(credentials.password),
      createdAt: now,
      updatedAt: now,
    })
    .run();
  return { userId, ...(await signInOwner(app, {}, credentials)) };
}
