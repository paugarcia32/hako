import { minPasswordLength } from "@hako/schemas";
import { Button } from "@hako/ui";
import { useState } from "react";
import { CenteredCard } from "../components/layout/centered-card.js";
import { CredentialsForm } from "../components/settings/credentials-form.js";
import { OidcSignInButton } from "../components/settings/oidc-sign-in-button.js";
import { hako } from "../lib/hako-client.js";
import type { CredentialsFormValues } from "../models/credentials-form-values.js";
import type { LoginPageProps } from "../models/login-page-props.js";

export function LoginPage({ signupOpen, oidcName, onDone }: LoginPageProps) {
  const [signingUp, setSigningUp] = useState(false);

  async function signIn(values: CredentialsFormValues) {
    await hako.auth.signIn(values);
    onDone();
  }

  async function signUp(values: CredentialsFormValues) {
    await hako.auth.signUp(values);
    onDone();
  }

  const switchLink = signupOpen && (
    <p className="mt-4 text-center text-secondary text-sm">
      {signingUp ? "Already have an account?" : "New here?"}{" "}
      <Button variant="link" size="sm" onClick={() => setSigningUp(!signingUp)}>
        {signingUp ? "Sign in" : "Create an account"}
      </Button>
    </p>
  );

  return signingUp ? (
    <CenteredCard title="Hako" subtitle="Create an account with your own private library.">
      <CredentialsForm
        key="sign-up"
        submitLabel="Create account"
        passwordAutoComplete="new-password"
        minPasswordLength={minPasswordLength}
        onSubmit={signUp}
      />
      {switchLink}
    </CenteredCard>
  ) : (
    <CenteredCard title="Hako" subtitle="Sign in to continue.">
      {oidcName && <OidcSignInButton name={oidcName} />}
      <CredentialsForm
        key="sign-in"
        submitLabel="Sign in"
        passwordAutoComplete="current-password"
        onSubmit={signIn}
      />
      {switchLink}
    </CenteredCard>
  );
}
