import type { SignupMode } from "./config.js";

export type OidcConfig = {
  issuer: string;
  clientId: string;
  clientSecret: string;
  // Shown on the sign-in button.
  name: string;
  // "open": whoever the provider lets in gets an account.
  signups: SignupMode;
};
