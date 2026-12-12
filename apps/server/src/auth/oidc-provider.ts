import { oidcProviderId } from "@hako/schemas";
import { type GenericOAuthConfig, genericOAuth } from "better-auth/plugins";
import type { OidcConfig } from "../models/oidc-config.js";

function oidcProvider(oidc: OidcConfig): GenericOAuthConfig {
  return {
    providerId: oidcProviderId,
    name: oidc.name,
    discoveryUrl: `${oidc.issuer.replace(/\/+$/, "")}/.well-known/openid-configuration`,
    requireIdTokenVerification: true,
    clientId: oidc.clientId,
    clientSecret: oidc.clientSecret,
    scopes: ["openid", "profile", "email"],
    disableSignUp: oidc.signups !== "open",
    // Signing out of Hako must not sign the person out of their other apps.
    disableProviderLogout: true,
    mapProfileToUser: (profile) => ({
      name: profile.name || profile.email || "",
      // Without a mail server, Better Auth only changes the email of unverified users.
      emailVerified: false,
    }),
  };
}

export function oidcPlugin(oidc: OidcConfig | undefined) {
  const config = oidc ? [oidcProvider(oidc)] : [];
  return {
    ...genericOAuth({ config }),
    // The plugin's own init waits for the provider without a limit; a pending one waits for its first sign-in.
    init: () => ({
      context: { genericOAuthPendingDiscovery: new Map(config.map((c) => [c.providerId, c])) },
    }),
  };
}
