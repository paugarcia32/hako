import { apiKey } from "@better-auth/api-key";
import { authSchema } from "@hako/db";
import { adminRole, maxPasswordLength, minPasswordLength, userRole } from "@hako/schemas";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { admin } from "better-auth/plugins";
import type { AuthDeps } from "../models/auth-deps.js";
import { beforeAuthEndpoint } from "./auth-paths.js";

export const authBasePath = "/api/auth";
export const clientIpHeader = "x-hako-client-ip";
export const apiKeyPrefix = "hako_";

export function createAuth({ config, db, log, secret, setup, onUserCreated }: AuthDeps) {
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
    hooks: { before: beforeAuthEndpoint },
    databaseHooks: {
      user: {
        create: {
          // The first account administers the instance; later ones need sign-up to be open.
          async before(created) {
            if (setup.needsSetup()) return { data: { ...created, role: adminRole } };
            if (config.signups !== "open") {
              throw new APIError("FORBIDDEN", {
                code: "SIGN_UP_CLOSED",
                message: "Sign-up is closed. Ask an admin of this Hako for an invite.",
              });
            }
            return { data: { ...created, role: userRole } };
          },
          async after(created) {
            onUserCreated(created.id);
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
      admin({ defaultRole: userRole, adminRoles: [adminRole] }),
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
