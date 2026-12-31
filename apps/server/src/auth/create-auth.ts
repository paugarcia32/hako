import { apiKey } from "@better-auth/api-key";
import { expo } from "@better-auth/expo";
import { authSchema } from "@hako/db";
import {
  adminRole,
  maxPasswordLength,
  minPasswordLength,
  mobileAppOrigin,
  oidcProviderId,
  userRole,
} from "@hako/schemas";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { admin } from "better-auth/plugins";
import type { AuthDeps } from "../models/auth-deps.js";
import { beforeAuthEndpoint } from "./auth-paths.js";
import { oidcPlugin } from "./oidc-provider.js";

export const authBasePath = "/api/auth";
export const clientIpHeader = "x-hako-client-ip";
export const apiKeyPrefix = "hako_";

// Hako never calls the provider's API, so a copy of the database must not carry its tokens.
const noProviderTokens = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

export function createAuth({ config, db, log, secret, setup, onUserCreated }: AuthDeps) {
  const authLog = log.child({ component: "better-auth" });
  return betterAuth({
    appName: "Hako",
    baseURL: config.baseUrl,
    basePath: authBasePath,
    secret,
    // The mobile app sends it as `expo-origin`, and single sign-on hands it the session there.
    trustedOrigins: [mobileAppOrigin],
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
    account: {
      accountLinking: {
        // A matching email is no proof of identity: only a signed-in user links their account.
        disableImplicitLinking: true,
        allowDifferentEmails: true,
        trustedProviders: [oidcProviderId],
      },
    },
    onAPIError: { errorURL: config.baseUrl },
    hooks: { before: beforeAuthEndpoint },
    databaseHooks: {
      user: {
        create: {
          // The first account administers the instance; later ones need sign-up to be open.
          async before(created, ctx) {
            // Single sign-on: the provider's `disableSignUp` has already been checked.
            if (ctx?.path === "/callback/:id") {
              if (!setup.needsSetup()) return { data: { ...created, role: userRole } };
              throw new APIError("FORBIDDEN", {
                code: "SETUP_REQUIRED",
                message: "Create the first account of this Hako with a password.",
              });
            }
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
      account: {
        create: { before: async (created) => ({ data: { ...created, ...noProviderTokens } }) },
        update: { before: async (changes) => ({ data: { ...changes, ...noProviderTokens } }) },
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      // It checks the password, so it gets the limit Better Auth gives /change-email.
      customRules: { "/link-social": { window: 10, max: 3 } },
    },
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
      oidcPlugin(config.oidc),
      expo(),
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
