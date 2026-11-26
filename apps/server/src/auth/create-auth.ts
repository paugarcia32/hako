import { apiKey } from "@better-auth/api-key";
import { authSchema } from "@hako/db";
import { maxPasswordLength, minPasswordLength } from "@hako/schemas";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import type { AuthDeps } from "../models/auth-deps.js";
import { requirePasswordForEmailChange } from "./require-password-for-email-change.js";

export const authBasePath = "/api/auth";
export const clientIpHeader = "x-hako-client-ip";
export const apiKeyPrefix = "hako_";

export function createAuth({ config, db, log, secret, setup, smartViews }: AuthDeps) {
  const authLog = log.child({ component: "better-auth" });
  return betterAuth({
    appName: "Hako",
    baseURL: config.baseUrl,
    basePath: authBasePath,
    secret,
    database: drizzleAdapter(db, { provider: "sqlite", schema: authSchema }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength,
      maxPasswordLength,
      autoSignIn: true,
    },
    // No mail server: the setup account is never verified, so the email changes right away.
    user: { changeEmail: { enabled: true, updateEmailWithoutVerification: true } },
    hooks: { before: requirePasswordForEmailChange },
    databaseHooks: {
      user: {
        create: {
          async before() {
            if (!setup.needsSetup()) {
              throw new APIError("FORBIDDEN", {
                code: "SIGN_UP_CLOSED",
                message: "Hako already has its user; sign-up is closed.",
              });
            }
          },
          // Only the first account gets here: "before" rejects every later sign-up.
          async after() {
            smartViews.seedDefaults({ kind: "system" });
          },
        },
      },
    },
    rateLimit: { enabled: true, storage: "database" },
    advanced: {
      ipAddress: { ipAddressHeaders: [clientIpHeader] },
      useSecureCookies: config.baseUrl.startsWith("https://"),
    },
    telemetry: { enabled: false },
    logger: {
      level: "debug",
      log(level, message, ...args: unknown[]) {
        const err = args.find((arg) => arg instanceof Error);
        authLog[level](err ? { err } : {}, message);
      },
    },
    plugins: [
      apiKey({
        defaultPrefix: apiKeyPrefix,
        requireName: true,
        rateLimit: { enabled: false },
        enableSessionForAPIKeys: false,
        enableMetadata: true,
      }),
    ],
  });
}
